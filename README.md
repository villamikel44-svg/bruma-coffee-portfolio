# BRUMA COFFEE

A responsive concept website for BRUMA COFFEE, a fictional specialty coffee shop in Madrid. The landing page presents the brand, sample menu, venue details and a contact form backed by Supabase and protected with Cloudflare Turnstile.

**Live demo:** [bruma-coffee-iota.vercel.app](https://bruma-coffee-iota.vercel.app/)

> BRUMA COFFEE is a fictional portfolio project. Its address, opening hours, menu, social links and contact details are illustrative and do not represent a verified business. The demo may not have a live contact backend configured.

## Technology

- React 19, TypeScript and Vite
- Tailwind CSS 4 and custom CSS
- Supabase Database and Edge Functions
- Cloudflare Turnstile
- Vercel hosting
- Vitest and jsdom

## Features

- Responsive single-page layout with mobile navigation
- Interactive menu categories and venue information
- Contact form with client- and server-side validation
- Turnstile verification before server-side database insertion
- Accessible form feedback and bot honeypot field

## Architecture

The React client validates and submits contact details, a Turnstile token and a honeypot field to the `submit-contact` Edge Function. The function checks the request origin, enforces an 8 KB streamed body limit, validates the fields, verifies the Turnstile token with Cloudflare, then inserts the message using the server-only Supabase service role key.

The `contact_messages` table is protected by forced row-level security. Browser roles have no direct table or sequence permissions; only the Edge Function's service role can insert. The migration is in `supabase/migrations/` and is not run automatically by the app.

## Requirements and local setup

- Node.js 20.19+ or 22.12+
- npm
- A Supabase project and Cloudflare Turnstile widget for live form submissions

```bash
npm ci
cp .env.example .env.local
npm run dev
```

On Windows PowerShell, copy the example with:

```powershell
Copy-Item .env.example .env.local
```

The site can run without backend configuration, but the contact form will report that it is not connected. Do not commit `.env.local`.

## Environment configuration

The first three variables are public browser configuration and are bundled into the site. Use only a Supabase project URL, a publishable/legacy `anon` key and the Turnstile site key there.

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Public Supabase publishable key or legacy `anon` key |
| `VITE_TURNSTILE_SITE_KEY` | Public Turnstile widget key |
| `ALLOWED_ORIGINS` | Exact comma-separated browser origins accepted by the Edge Function, including local development and deployed site origins |
| `TURNSTILE_ALLOWED_HOSTNAMES` | Exact comma-separated hostnames accepted in successful Turnstile responses |

Set the first three in `.env.local` for Vite. Set `ALLOWED_ORIGINS` and `TURNSTILE_ALLOWED_HOSTNAMES` as Supabase Edge Function secrets/configuration values. Never prefix server secrets with `VITE_`.

The function also needs `TURNSTILE_SECRET_KEY`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in its server environment. Supabase provides the latter two in the Edge Function runtime. Never place the service role key or Turnstile secret in the client, `.env.example`, Vercel `VITE_` settings or Git.

## Supabase and Turnstile setup

1. Create a Supabase project and a Cloudflare Turnstile widget. Add the exact production and local hostnames to the widget.
2. Apply [`supabase/migrations/20261126000100_create_contact_messages.sql`](supabase/migrations/20261126000100_create_contact_messages.sql) to the intended project. Review it before applying; this repository does not change any database automatically.
3. Set `TURNSTILE_SECRET_KEY`, `ALLOWED_ORIGINS` and `TURNSTILE_ALLOWED_HOSTNAMES` as Edge Function secrets/configuration. Supabase supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` at runtime.
4. Add the public `VITE_` values to the Vercel project and deploy the frontend.
5. Deploy the Edge Function:

   ```bash
   supabase login
   supabase link --project-ref <your-project-ref>
   supabase functions deploy submit-contact
   ```

`verify_jwt = false` is set only for this public form endpoint. The function applies its own validation and Turnstile verification before using the privileged key. Keep the allowed origins and hostnames limited to domains you control.

## Security notes

- The request body is capped while reading the stream, even if `Content-Length` is absent or inaccurate.
- CORS and POST requests require an exact origin from `ALLOWED_ORIGINS`.
- Turnstile must return success for an allowed hostname and the `contact` action.
- Turnstile tokens are short-lived and single-use; failed verification is rejected.
- RLS is enabled and forced. Public browser roles cannot read or write contact messages directly.
- Do not use the demo with real customer data until privacy, retention, access and operational monitoring are in place.
- There is no reliable distributed per-IP limiter inside a stateless Edge Function without shared state. For a real deployment, configure request-rate limits at the hosting/API gateway or a Cloudflare proxy/WAF, monitor abuse and set project usage alerts. Do not rely on an in-memory counter across Edge Function instances.

## Tests and build

```bash
npm test
npm run build
```

The function request-boundary and Turnstile checks have focused unit tests in `supabase/functions/submit-contact/validation.test.ts`.

## Demo content and assets

The address, coordinates, menu, opening hours and social links are sample content. Photos are loaded from Unsplash and fonts from Google Fonts; review the providers' terms and attribution requirements before commercial reuse. The demo contact form does not send email or notifications.
