import test from 'node:test';
import assert from 'node:assert/strict';
import { cursorPhysics, shortestAngleDiff } from '../src/features/cursor/physics.ts';
import { contactSubject } from '../src/features/contact/subject.ts';
import { projectDescription, projectSummary } from '../src/features/works/summary.ts';
import { shakeDetector, spiralDetector } from '../src/features/cursor/spiral.ts';
import { existsSync } from 'node:fs';

test('viewport collisions preserve clearance at every edge and corner', () => {
  const physics = cursorPhysics(390, 844);
  for (const x of [-20, 0, 195, 390, 410]) {
    for (const y of [-20, 0, 422, 844, 864]) {
      const safe = physics.pushOutOfObstacles(x, y, 24);
      assert.equal(physics.sampleObstacleField(safe.x, safe.y, 24).totalOverlap, 0);
      assert.equal(safe.hit, x !== 195 || y !== 422);
    }
  }
  assert.ok(Math.abs(shortestAngleDiff(Math.PI - 0.1, -Math.PI + 0.1) - 0.2) < 1e-8);
});

test('generated subjects use a category without exposing message contents', () => {
  assert.equal(contactSubject(' ', 'Una oferta de prácticas'), 'Portfolio · Oportunidad profesional');
  assert.equal(contactSubject('', 'Job interview'), 'Portfolio · Job opportunity');
  assert.equal(contactSubject('', 'Email me at a@example.org'), 'Portfolio · Contact');
  assert.equal(contactSubject('New\r\nproject', 'Job'), 'New project');
});

test('full descriptions end with a single period', () => {
  for (const ending of ['', '.', '!', '...', '…', '!! ']) {
    assert.equal(projectDescription('Version 2.0' + ending), 'Version 2.0.');
  }
  assert.equal(projectDescription('  '), '');
});

test('project summaries follow the localized source', () => {
  assert.equal(projectSummary('DR8P — Juego 3D. Texto'), 'Juego 3D');
  assert.equal(projectSummary('DR8P — 3D game. Text'), '3D game');
  assert.equal(projectSummary('Version 2.0'), 'Version 2.0');
  assert.equal(projectSummary('Este es... mi portafolio online!', 'es'), 'Salido de un meteorito!');
  assert.equal(projectSummary('This is... my online portfolio!'), 'Straight out of a meteor!');
});

test('contact limit expires and shared counters never include the raw address', async (t) => {
  const { isRateLimited } = await import('../src/features/contact/rate-limit.ts');
  const previous = { ...process.env };
  t.after(() => { process.env = previous; });
  delete process.env.CONTACT_REDIS_REST_URL;
  delete process.env.CONTACT_REDIS_REST_TOKEN;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;
  for (const expected of [false, false, false, true]) {
    assert.equal(await isRateLimited('local', 100), expected);
  }
  assert.equal(await isRateLimited('local', 900100), false);
  process.env.CONTACT_REDIS_REST_URL = 'https://example.invalid';
  process.env.CONTACT_REDIS_REST_TOKEN = 'fixture';
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json([{ result: 4 }, { result: 0 }]));
  assert.equal(await isRateLimited('192.0.2.1', 901000), true);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url.pathname, '/multi-exec');
  assert.ok(!options.body.includes('192.0.2.1'));
  const [[op, key], expiry] = JSON.parse(options.body);
  assert.equal(op, 'INCR');
  assert.deepEqual(expiry, ['PEXPIRE', key, 900000, 'NX']);
  process.env.UPSTASH_REDIS_REST_URL = 'https://shared.invalid';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'other-fixture';
  delete process.env.CONTACT_REDIS_REST_TOKEN;
  assert.equal(await isRateLimited('192.0.2.2', 901000), false);
  assert.equal(fetch.mock.callCount(), 1);
  delete process.env.CONTACT_REDIS_REST_URL;
  assert.equal(await isRateLimited('192.0.2.3', 901000), true);
  assert.equal(fetch.mock.calls[1].arguments[0].hostname, 'shared.invalid');
  process.env.KV_REST_API_URL = 'https://marketplace.invalid';
  process.env.KV_REST_API_TOKEN = 'marketplace-fixture';
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  assert.equal(await isRateLimited('192.0.2.5', 901000), false);
  assert.equal(fetch.mock.callCount(), 2);
  delete process.env.UPSTASH_REDIS_REST_URL;
  assert.equal(await isRateLimited('192.0.2.6', 901000), true);
  assert.equal(fetch.mock.calls[2].arguments[0].hostname, 'marketplace.invalid');
  fetch.mock.mockImplementation(async () => { throw new Error('offline'); });
  for (const expected of [false, false, false, true]) {
    assert.equal(await isRateLimited('192.0.2.4', 901000), expected);
  }
});


test('tight spirals in both directions trigger dizziness, slow loops and jitter do not', () => {
  function turns(direction, delay, radius = 14, count = 100) {
    const detect = spiralDetector();
    for (let i = 0; i < count; i++) {
      const angle = direction * i * 0.19;
      const r = radius * (1 - i / 200);
      if (detect(r * Math.cos(angle), r * Math.sin(angle), i * delay)) return true;
    }
    return false;
  }
  assert.equal(turns(1, 14), false);
  assert.equal(turns(1, 10), false);
  assert.equal(turns(1, 6, 14, 115), false);
  assert.equal(turns(1, 6, 14, 125), false);
  assert.ok(turns(1, 5, 14, 150));
  assert.ok(turns(-1, 5, 14, 150));
  assert.equal(turns(1, 50), false);
  assert.equal(turns(-1, 5, 1), false);
});


test('analytics endpoint and browser collector stay removed', () => {
  for (const path of ['api/metrics.ts', 'src/features/telemetry/client.ts', 'src/features/telemetry/Consent.astro']) {
    assert.equal(existsSync(path), false);
  }
});

test('a horizontal bob near either wall converges without vertical drift', () => {
  const physics = cursorPhysics(1280, 800);
  for (const x of [1, 1279]) {
    const pocket = physics.findClearPocket(x, 400, -Math.PI / 2, 48, 42);
    const goalX = pocket.x + (x === 1 ? -2 : 2);
    for (const fps of [30, 60, 120]) {
      let head = { x: pocket.x, y: pocket.y };
      for (let frame = 0; frame < fps; frame++) {
        head = physics.followGoal(head.x, head.y, goalX, pocket.y, 34, 1 / fps, true);
        assert.equal(head.y, pocket.y);
        assert.ok(head.x >= 34 && head.x <= 1246);
      }
      assert.ok(Math.abs(head.x - goalX) < 0.001);
    }
  }
});

test('eight quick reversals work at any angle without counting circular motion', () => {
  for (const angle of [0, Math.PI / 4, Math.PI / 2]) {
    const shake = shakeDetector();
    for (let i = 0; i <= 9; i++) {
      const d = (i % 2) * 55;
      assert.equal(shake(d * Math.cos(angle), d * Math.sin(angle), 90 * i), i === 9);
    }
  }
  for (const width of [40, 70, 100, 160]) {
    const shake = shakeDetector();
    const samples = Array.from({ length: 181 }, (_, i) => width * Math.abs(i % 40 - 20) / 20);
    assert.ok(samples.some((x, i) => shake(x, 0, i * 4)));
  }
  for (const radius of [10, 14, 14.5, 16, 40, 100]) {
    const shake = shakeDetector();
    for (let i = 0; i < 180; i++) {
      assert.equal(shake(radius * Math.cos(i / 10), radius * Math.sin(i / 10), i * 5), false);
    }
  }
});

test('zigzags and loops require comparable speed and travel', () => {
  for (const [step, distance, expected] of [[90, 30, true], [180, 30, false], [90, 21, false]]) {
    const shake = shakeDetector();
    const spiral = spiralDetector();
    const radius = distance / Math.PI;
    const points = Array.from({ length: 10 }, (_, i) => i);
    assert.equal(points.some(i => shake(i % 2 * distance, 0, i * step)), expected);
    const arc = Array.from({ length: 68 }, (_, i) => i * Math.PI / 8);
    assert.equal(arc.some(a => spiral(radius * Math.cos(a), radius * Math.sin(a), a * step / Math.PI)), expected);
  }
});

test('eight reversals and four full rotations both need 200 pixels', () => {
  for (const total of [199, 200]) {
    const shake = shakeDetector();
    for (let i = 0; i <= 8; i++) assert.equal(shake(i % 2 * 22, 0, i * 80), false);
    assert.equal(shake(total - 176, 0, 720), total === 200);

    const spiral = spiralDetector();
    let x = 0, y = 0;
    spiral(x, y, 0);
    for (let i = 0; i < 17; i++) {
      const length = i === 16 ? total - 192 : 12;
      x += [1, 0, -1, 0][i % 4] * length;
      y += [0, 1, 0, -1][i % 4] * length;
      assert.equal(spiral(x, y, (i + 1) * 40), i === 16 && total === 200);
    }
  }
});

test('continuous gestures at 60 Hz trigger at a natural pace but not during slow movement', () => {
  for (const [frames, expected] of [[72, true], [120, false]]) {
    const shake = shakeDetector();
    const spiral = spiralDetector();
    const samples = Array.from({ length: frames * 2 }, (_, i) => i);
    assert.equal(samples.some(i => {
      const angle = 8 * Math.PI * i / frames;
      return spiral(55 * Math.cos(angle), 55 * Math.sin(angle), i * 1000 / 60);
    }), expected);
    assert.equal(samples.some(i => {
      const angle = Math.PI * i / frames;
      return shake(80 * Math.cos(9 * angle), 4 * Math.sin(8 * angle), i * 1000 / 60);
    }), expected);
  }
});
