import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';

async function loadContactHandler() {
  const { outputFiles } = await esbuild.build({
    entryPoints: ['api/contact.ts'], bundle: true, write: false, format: 'esm', platform: 'node',
  });
  const code = outputFiles[0].text;
  const tmpPath = path.join('/tmp', `contact-test-${Date.now()}-${Math.random().toString(16).slice(2)}.mjs`);
  fs.writeFileSync(tmpPath, code);
  try {
    return await import(pathToFileURL(tmpPath).href);
  } finally {
    fs.rmSync(tmpPath, { force: true });
  }
}

test('api/contact.ts blocks spoofed X-Forwarded-Host CORS bypass', async () => {
  const mod = await loadContactHandler();
  const req = new Request('https://arixlariel.vercel.app/api/contact', {
    method: 'POST',
    headers: {
      Origin: 'https://evil.example',
      Host: 'evil.example',
      'X-Forwarded-Host': 'evil.example',
      'X-Forwarded-Proto': 'https',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: 'a@b.com', subject: 'Hi', message: 'Hello world' }),
  });
  const res = await mod.POST(req);
  assert.equal(res.status, 403);
  assert.equal(res.headers.get('access-control-allow-origin'), null);
});

test('api/contact.ts rejects oversized payloads (>16KB) with 413', async () => {
  const mod = await loadContactHandler();
  const req = new Request('https://arixlariel.vercel.app/api/contact', {
    method: 'POST',
    headers: {
      Origin: 'https://arixlariel.vercel.app',
      'x-real-ip': '198.51.100.10',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: 'a@b.com', subject: 'Hi', message: 'A'.repeat(20000) }),
  });
  const res = await mod.POST(req);
  assert.equal(res.status, 413);
});

test('api/contact.ts escapes HTML in email body and rejects CRLF email injection', async () => {
  const mod = await loadContactHandler();
  const origFetch = globalThis.fetch;
  const origKey = process.env.RESEND_API_KEY;
  process.env.RESEND_API_KEY = 're_test_mock_key';
  let capturedHtml = '';
  globalThis.fetch = async (_url, init) => {
    capturedHtml = JSON.parse(String(init?.body || '{}')).html || '';
    return new Response(JSON.stringify({ id: 'mock_1' }), { status: 200 });
  };
  try {
    const crlfRes = await mod.POST(
      new Request('https://arixlariel.vercel.app/api/contact', {
        method: 'POST',
        headers: { Origin: 'https://arixlariel.vercel.app', 'x-real-ip': '198.51.100.11', 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'a@b.com\r\nBcc:x@y.com', subject: 'Test', message: 'Hello world' }),
      }),
    );
    assert.equal(crlfRes.status, 400);

    const xssRes = await mod.POST(
      new Request('https://arixlariel.vercel.app/api/contact', {
        method: 'POST',
        headers: { Origin: 'https://arixlariel.vercel.app', 'x-real-ip': '198.51.100.12', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'user@example.com',
          subject: '<script>alert(1)</script>',
          message: '"><img src=x onerror=alert(1)>',
        }),
      }),
    );
    assert.equal(xssRes.status, 200);
    assert.equal(capturedHtml.includes('<script>'), false);
    assert.equal(capturedHtml.includes('<img'), false);
  } finally {
    globalThis.fetch = origFetch;
    if (origKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = origKey;
  }
});

test('contact validates field boundaries before delivery', async t => {
  const { POST } = await loadContactHandler();
  t.mock.method(globalThis, 'fetch', async () => Response.json({ id: 'test' }));
  const cases = [
    ['subject', 'x'], ['subject', 'a'.repeat(81)], ['message', 'abcd'],
    ['message', 'a'.repeat(4001)], ['email', 'a'.repeat(249) + '@b.com'],
  ];
  for (const [i, [field, value]] of cases.entries()) {
    const response = await POST(new Request('https://arixlariel.vercel.app/api/contact', {
      method: 'POST',
      headers: { 'x-real-ip': '198.51.100.' + (20 + i) },
      body: JSON.stringify({ email: 'a@b.com', subject: '', message: 'Hello', [field]: value }),
    }));
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, 'invalid_' + field);
  }
});
