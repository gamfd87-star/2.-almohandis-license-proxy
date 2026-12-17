# المهندس فون - License API Proxy

This project deploys a Netlify Function that proxies the Android app's public license endpoints to the existing Cloudflare Worker.

## Deploy
1. Connect this GitHub repository to the existing Netlify site.
2. Build settings: publish directory `public`; functions directory `netlify/functions`; no build command is required.
3. Deploy the site.
4. Test `https://YOUR-SITE.netlify.app/license-api/health`.

## Allowed upstream routes
- `GET /health`
- `POST /api/v1/license/check`
- `POST /api/v1/license/trial/start`
- `POST /api/v1/license/activate`

Admin routes are intentionally blocked. No admin API key is stored or forwarded by this proxy.
