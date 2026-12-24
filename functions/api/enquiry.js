// Saves a contact form enquiry to the ScentBazaarManage dashboard.
// The key below is the public one. The database lets it add an enquiry, never read one.
const SAVE_URL = 'https://fzitpscgqfcejqmgtmso.supabase.co/rest/v1/rpc/submit_website_enquiry';
const PUBLIC_KEY = 'sb_publishable_dTv63zbtaMknIyp-180gjw_p6znVf0R';
const LIMITS = { name: 200, email: 254, phone: 40, subject: 100, message: 5000 };

const reply = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function onRequestPost({ request }) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return reply(403, { saved: false });
  const raw = await request.text();
  if (raw.length > 20000) return reply(413, { saved: false });
  let input;
  try { input = JSON.parse(raw); } catch { return reply(400, { saved: false }); }
  if (!input || typeof input !== 'object') return reply(400, { saved: false });

  const enquiry = {};
  for (const [field, limit] of Object.entries(LIMITS)) {
    enquiry[field] = String(input[field] ?? '').trim().slice(0, limit);
  }
  if (!enquiry.name || !enquiry.email || !enquiry.message) return reply(400, { saved: false });

  try {
    const response = await fetch(SAVE_URL, {
      method: 'POST',
      headers: { apikey: PUBLIC_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(enquiry),
    });
    if (response.ok) return reply(200, { saved: true });
    console.error('Enquiry not saved:', response.status, await response.text());
  } catch (error) {
    console.error('Enquiry not saved:', error.message);
  }
  return reply(502, { saved: false });
}
