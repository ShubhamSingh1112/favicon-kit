# Favicon Kit

A browser-based favicon generator with a Netlify-hosted Favicon Finder API.

## Icon studio

Create an icon from an uploaded logo, custom text, or sticker images. Choose a
solid, image, or multi-stop gradient background; adjust the typeface, logo size,
and sticker placement; then preview the generated favicon and app-icon sizes
before downloading the complete kit. Templates provide quick starting palettes.
Image composition and export happen in the browser, so source images stay on
your device.

## Favicon Finder API

After deploying the project to Netlify, request an icon with:

```html
<img src="https://YOUR-SITE.netlify.app/icon?domain=github.com&size=128" alt="GitHub" width="128" height="128">
```

`domain` accepts a hostname or an HTTP(S) URL. `size` is optional and accepts an integer from 16 to 512; it controls the generated avatar dimensions, not the size of icons fetched from other sites.

The function checks declared favicon and Apple touch icon links, then `/favicon.ico`, then Open Graph images. If no usable image is found, it returns an SVG avatar with a domain-derived color. It checks DNS addresses and every redirect, only connects to public IP addresses on ports 80 or 443, and bounds response sizes, redirects, and request time.

Quota-controlled image responses are not shared-cacheable: authorization runs before every lookup. Repeated searches for the same normalized domain by the same account/IP in a UTC day are deduplicated, including preview-size changes. The API returns discovered images in their original format and dimensions; it does not yet resize or convert them.

## Accounts and daily quotas

Email/password accounts use Supabase Auth. Netlify Functions enforce the daily
quotas through an atomic Supabase Postgres function:

| User | Searches per UTC day | Creations per UTC day |
|---|---:|---:|
| Anonymous IP | 5 distinct domains | 1 |
| Free account | 15 distinct domains | 3 |

Quota responses do not disclose the remaining count or whether the limit was
IP- or account-based. Anonymous users are prompted to sign up when they reach
their limit. Paid tiers are not currently active.

### Supabase setup

1. Create a Supabase project and enable the Email provider in **Authentication →
   Providers**. Keep email confirmation enabled.
2. Apply `supabase/migrations/20261101000000_favicon_daily_quotas.sql` in the
   Supabase SQL Editor (or with your linked Supabase CLI project).
3. Add your local settings to `.env` using `.env.example` as a template. The
   `PUBLIC_` URL and publishable/anon key are browser-visible; never use the
   service-role key for a `PUBLIC_` variable.
4. Configure the same variables in Netlify's site environment settings:
   `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_URL`,
   `SUPABASE_SERVICE_ROLE_KEY`, and `ANONYMOUS_IP_HMAC_SECRET`. The public
   variables must be present at build time; keep the service-role key and HMAC
   secret server-only.
5. In **Authentication → URL Configuration**, add the deployed origin and your
   local development origin to the allowed redirect URLs.
6. Run locally with `npx netlify-cli dev` so `/icon` and `/quota` execute as
   Netlify Functions. `npm run dev` starts Astro alone and cannot enforce quota.
7. Schedule `select public.purge_favicon_quota_history(35);` daily in Supabase
   (for example with `pg_cron`) to remove old usage and searched-domain records.

The Netlify Functions require `context.ip`; if trusted client IP information or
quota configuration is unavailable, they fail closed instead of granting
unmetered use. Never paste the service-role key or HMAC secret into source
control, frontend code, or chat.

Creation remains local in the browser to preserve the privacy model. The
server-gated UI counts a valid generation attempt, but cannot stop a determined
user from bypassing the frontend; strict creation enforcement would require
moving generation or result issuance server-side.

### Deploy and run locally

The included `netlify.toml` configures the Astro build and the `/icon` function route. Deploy the repository to Netlify to publish the static site and API together. `npm run dev` starts Astro only; to run the function locally, install the Netlify CLI and use `npx netlify-cli dev`.

Run API unit tests with Node.js 22.6 or newer:

```sh
npm run test:api
```

Search and creation quotas are per-day product limits, not a general request-rate
limiter. Add separate abuse/rate controls if the public endpoint experiences
high-volume traffic.
