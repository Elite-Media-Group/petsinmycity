import { createHmac } from 'node:crypto';

const domain = 'petsinmycity.com';
const endpoint = 'https://app.emgloop.com/api/intakes/owned-media-leads';
const reply = (status, data) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export default async function leadIntake(request) {
  if (request.method !== 'POST') return reply(405, { accepted: false });
  const origin = request.headers.get('origin');
  const siteOrigin = new URL(request.url).origin;
  if (origin !== siteOrigin || !['https://' + domain, 'https://www.' + domain].includes(origin)) {
    return reply(403, { accepted: false });
  }
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return reply(415, { accepted: false });
  }
  const secret = process.env.LOOP_PETS_LEAD_SECRET;
  if (!secret) return reply(503, { accepted: false });

  const body = await request.text();
  if (Buffer.byteLength(body) > 4096) return reply(413, { accepted: false });
  const stamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac('sha256', secret).update(domain + '.' + stamp + '.' + body).digest('hex');
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Loop-Lead-Site': domain,
        'X-Loop-Lead-Timestamp': stamp, 'X-Loop-Lead-Signature': signature },
      body, redirect: 'error', signal: AbortSignal.timeout(10000),
    });
    if (response.ok && (await response.json()).accepted === true) return reply(200, { accepted: true });
    return reply([400, 409].includes(response.status) ? response.status : 503, { accepted: false });
  } catch {
    return reply(503, { accepted: false });
  }
}
