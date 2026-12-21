import type { APIRoute } from 'astro';
import { RESEND_API_KEY, CONTACT_TO, CONTACT_FROM } from 'astro:env/server';
import { routes, serviceIds, t, type Lang } from '../../data/site';

export const prerender = false;

const SERVICES = new Set<string>([...serviceIds, 'maintenance', 'other', '']);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clean = (v: FormDataEntryValue | null, max: number) =>
  typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim().slice(0, max) : '';

// In-memory rate limit (one Node process): 5 posts per visitor per 10 minutes, and 40 per hour
// for the whole site so rotating addresses cannot drain the email quota. Resets on restart.
const PER_VISITOR = 5, VISITOR_WINDOW = 10 * 60_000, SITE_LIMIT = 40, SITE_WINDOW = 60 * 60_000;
const hits = new Map<string, number[]>();
let siteHits: number[] = [];
function limited(visitor: string): boolean {
  const now = Date.now();
  siteHits = siteHits.filter((t) => now - t < SITE_WINDOW);
  const mine = (hits.get(visitor) ?? []).filter((t) => now - t < VISITOR_WINDOW);
  if (hits.size > 5000) hits.clear();
  if (mine.length >= PER_VISITOR || siteHits.length >= SITE_LIMIT) return true;
  mine.push(now);
  siteHits.push(now);
  hits.set(visitor, mine);
  return false;
}

export const POST: APIRoute = async ({ request, redirect, clientAddress }) => {
  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json');
  // Hostinger's proxy puts the visitor's address first in X-Forwarded-For.
  const visitor = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || clientAddress;
  if (limited(visitor)) {
    return wantsJson ? Response.json({ ok: false }, { status: 429 }) : redirect('/?form=error#contact', 303);
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return wantsJson ? Response.json({ ok: false }, { status: 400 }) : redirect('/?form=error#contact', 303);
  }

  const lang: Lang = form.get('lang') === 'en' ? 'en' : 'pl';
  const home = routes[lang].home;
  const fail = (status: number, errors?: Record<string, string>) =>
    wantsJson ? Response.json({ ok: false, errors }, { status }) : redirect(`${home}?form=error#contact`, 303);
  const done = () => (wantsJson ? Response.json({ ok: true }) : redirect(routes[lang].thanks, 303));

  // Spam traps: honeypot filled, or submitted faster than a person can type. Pretend success.
  const ts = Number(form.get('ts'));
  if (clean(form.get('website'), 200) || (ts && Date.now() - ts < 2500)) return done();

  const name = clean(form.get('name'), 100);
  const email = clean(form.get('email'), 200);
  const phone = clean(form.get('phone'), 30);
  const service = clean(form.get('service'), 40);
  const message = clean(form.get('message'), 4000);
  const id = clean(form.get('id'), 64) || crypto.randomUUID();

  const errors: Record<string, string> = {};
  if (name.length < 2) errors.name = 'invalid';
  if (!EMAIL.test(email) || /[\n<>]/.test(email)) errors.email = 'invalid';
  if (message.length < 10) errors.message = 'invalid';
  if (!SERVICES.has(service) || /[^\d\s+()-]/.test(phone)) errors.form = 'invalid';
  if (Object.keys(errors).length) return fail(422, errors);

  const serviceName =
    service && service in t.en.services.items
      ? t.en.services.items[service as keyof typeof t.en.services.items].name
      : service || '—';

  const text = [
    `New enquiry from perfind.pl (${lang.toUpperCase()})`,
    '',
    `Name:    ${name}`,
    `Email:   ${email}`,
    `Phone:   ${phone || '—'}`,
    `Package: ${serviceName}`,
    '',
    'Message:',
    message,
    '',
    `Reference: ${id}`,
  ].join('\n');

  if (!RESEND_API_KEY) {
    console.error('RESEND_API_KEY is not set; enquiry not sent', `ref ${id}`);
    return fail(503);
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        // Same id on a retry or double submit => Resend sends the email once.
        'Idempotency-Key': `enquiry-${id}`,
      },
      body: JSON.stringify({
        from: CONTACT_FROM,
        to: [CONTACT_TO],
        reply_to: `${name.replace(/[<>"\n]/g, '')} <${email}>`,
        subject: `Enquiry: ${serviceName} — ${name.replace(/\n/g, ' ')}`,
        text,
      }),
    });
    if (res.status === 429) return fail(429);
    if (!res.ok) {
      // Log the reference only, never the visitor's details.
      console.error('resend error', res.status, `ref ${id}`, (await res.text()).slice(0, 300));
      return fail(502);
    }
  } catch (err) {
    console.error('resend unreachable', `ref ${id}`, (err as Error).message);
    return fail(502);
  }
  return done();
};

export const ALL: APIRoute = () => new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
