import { createHmac } from 'node:crypto';

const origins = new Set(['https://petsinmycity.com', 'https://www.petsinmycity.com']);
const endpoint = 'https://app.emgloop.com/api/intakes/pets-newsletter';
const reply = (status, accepted) => Response.json({ accepted }, { status, headers: { 'Cache-Control': 'no-store' } });

export default async function signup(request) {
  if (request.method !== 'POST') return reply(405, false);
  const origin = request.headers.get('origin');
  if (!origins.has(origin) || origin !== new URL(request.url).origin) return reply(403, false);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply(415, false);
  const secret = process.env.LOOP_PETS_NEWSLETTER_SIGNUP_SECRET;
  if (!secret) return reply(503, false);

  const body = await request.text();
  if (Buffer.byteLength(body) > 2048) return reply(413, false);
  const stamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac('sha256', secret).update(stamp + '.' + body).digest('hex');
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Loop-Signup-Timestamp': stamp, 'X-Loop-Signup-Signature': signature },
      body, redirect: 'error', signal: AbortSignal.timeout(10000),
    });
    if (response.ok && (await response.json()).accepted === true) return reply(200, true);
    return reply(response.status === 400 ? 400 : 503, false);
  } catch {
    return reply(503, false);
  }
}
