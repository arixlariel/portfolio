const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 3;
const ipHits = new Map<string, number[]>();

interface ContactPayload {
  email?: unknown;
  subject?: unknown;
  message?: unknown;
  company?: unknown;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getAllowedOrigins(): Set<string> {
  const allowed = new Set<string>([
    'https://arixlariel.vercel.app',
    'http://localhost:4321',
    'http://127.0.0.1:4321',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  const envOrigins = [
    process.env.SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '',
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
  ];
  for (const candidate of envOrigins) {
    if (!candidate) continue;
    try {
      allowed.add(new URL(candidate).origin);
    } catch {
      // Ignore malformed env origin
    }
  }
  return allowed;
}

function buildCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('origin') || '';
  const allowed = getAllowedOrigins();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  };
  if (origin && allowed.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  return headers;
}

function isRateLimited(ip: string, now: number): boolean {
  if (ipHits.size > 200) {
    for (const [key, timestamps] of ipHits) {
      const valid = timestamps.filter((ts) => now - ts < RATE_WINDOW_MS);
      if (valid.length === 0) ipHits.delete(key);
      else ipHits.set(key, valid);
    }
  }
  const recent = (ipHits.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQUESTS) {
    ipHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return false;
}

export async function OPTIONS(request: Request): Promise<Response> {
  return new Response(null, { status: 204, headers: buildCorsHeaders(request) });
}

export async function POST(request: Request): Promise<Response> {
  const headers = buildCorsHeaders(request);
  const origin = request.headers.get('origin') || '';
  if (origin && !getAllowedOrigins().has(origin)) {
    return new Response(JSON.stringify({ ok: false, error: 'forbidden_origin' }), { status: 403, headers });
  }

  const contentLength = Number(request.headers.get('content-length') || '0');
  if (Number.isFinite(contentLength) && contentLength > 16384) {
    return new Response(JSON.stringify({ ok: false, error: 'payload_too_large' }), { status: 413, headers });
  }

  const realIp = request.headers.get('x-real-ip') || request.headers.get('x-vercel-forwarded-for') || '';
  const forwarded = request.headers.get('x-forwarded-for') || '';
  const clientIp = realIp.split(',')[0]?.trim() || forwarded.split(',')[0]?.trim() || 'unknown';
  if (isRateLimited(clientIp, Date.now())) {
    return new Response(JSON.stringify({ ok: false, error: 'rate_limited' }), { status: 429, headers });
  }

  let body: ContactPayload;
  try {
    const rawText = await request.text();
    if (rawText.length > 16384) {
      return new Response(JSON.stringify({ ok: false, error: 'payload_too_large' }), { status: 413, headers });
    }
    body = JSON.parse(rawText) as ContactPayload;
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'invalid_json' }), { status: 400, headers });
  }

  // Honeypot trap: silently accept bot submissions without invoking Resend
  const trap = typeof body.company === 'string' ? body.company.trim() : '';
  if (trap.length > 0) {
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
  }

  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const subject = typeof body.subject === 'string' ? body.subject.replace(/[\r\n]+/g, ' ').trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    return new Response(JSON.stringify({ ok: false, error: 'invalid_email' }), { status: 400, headers });
  }
  if (!subject || subject.length < 2 || subject.length > 140) {
    return new Response(JSON.stringify({ ok: false, error: 'invalid_subject' }), { status: 400, headers });
  }
  if (!message || message.length < 5 || message.length > 4000) {
    return new Response(JSON.stringify({ ok: false, error: 'invalid_message' }), { status: 400, headers });
  }

  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) {
    return new Response(JSON.stringify({ ok: false, error: 'not_configured' }), { status: 503, headers });
  }

  const fromAddress = (process.env.RESEND_FROM || 'Portfolio <onboarding@resend.dev>').trim();
  const toAddress = (process.env.CONTACT_TO || 'arielbustilloleon@gmail.com').trim();
  const safeEmail = escapeHtml(email);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message).replace(/\n/g, '<br />');

  try {
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [toAddress],
        reply_to: email,
        subject,
        text: `De: ${email}\nAsunto: ${subject}\n\n${message}`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #111114; line-height: 1.6; max-width: 600px;">
            <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #64748b; margin: 0 0 12px;">Nuevo mensaje desde Portfolio</p>
            <h2 style="margin: 0 0 16px; font-size: 20px;">${safeSubject}</h2>
            <p style="margin: 0 0 18px; font-size: 14px;"><strong>Responder a:</strong> <a href="mailto:${safeEmail}">${safeEmail}</a></p>
            <div style="padding: 16px; border: 1px solid #e2e8f0; border-radius: 10px; background: #f8fafc; font-size: 15px;">${safeMessage}</div>
          </div>
        `,
      }),
    });

    if (!resendRes.ok) {
      return new Response(JSON.stringify({ ok: false, error: 'upstream_error' }), { status: 502, headers });
    }

    return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'network_error' }), { status: 502, headers });
  }
}
