// Counts a click on a WhatsApp button for the ScentBazaarManage dashboard.
// The key below is the public one. The database lets it add a click, never read one.
const SAVE_URL = 'https://fzitpscgqfcejqmgtmso.supabase.co/rest/v1/rpc/record_whatsapp_click';
const PUBLIC_KEY = 'sb_publishable_dTv63zbtaMknIyp-180gjw_p6znVf0R';
const PLACES = ['header', 'page', 'footer', 'floating', 'form'];

const reply = status => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

function deviceOf(userAgent) {
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(userAgent)) return 'tablet';
  return /Mobi|iPhone|iPod/i.test(userAgent) ? 'phone' : 'computer';
}

export async function onRequestPost({ request }) {
  const { origin, hostname } = new URL(request.url);
  if (request.headers.get('Origin') !== origin) return reply(403);
  // Clicks on preview copies of the website are not visitors.
  if (hostname !== 'scentbazaar.co') return reply(204);
  const raw = await request.text();
  if (raw.length > 2000) return reply(413);
  let input;
  try { input = JSON.parse(raw); } catch { return reply(400); }
  const page = String(input?.page ?? '');
  if (!/^\/[\w\-./%]{0,199}$/.test(page) || !PLACES.includes(input.place)) return reply(400);
  const country = request.cf?.country ?? '';

  try {
    const response = await fetch(SAVE_URL, {
      method: 'POST',
      headers: { apikey: PUBLIC_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        page,
        button: String(input.button ?? '').trim().slice(0, 100),
        place: input.place,
        device: deviceOf(request.headers.get('User-Agent') ?? ''),
        country: /^[A-Z][A-Z0-9]$/.test(country) ? country : '',
      }),
    });
    if (response.ok) return reply(204);
    console.error('WhatsApp click not saved:', response.status, await response.text());
  } catch (error) {
    console.error('WhatsApp click not saved:', error.message);
  }
  return reply(502);
}
