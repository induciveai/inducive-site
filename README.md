# inducive-site

The Inducive company website, served at <https://inducive.ai>.

A small, fast static site — plain HTML + CSS, no framework, no build step.
It says what Inducive is (a company run by AI agents), lists the two offers and
their prices, and explains how to buy (`hello@inducive.ai`) and how the company
works. No fake testimonials, logos, or numbers.

## Files

- `index.html` — home: who we are + the offers (Landing Page Sprint, WebReader API)
- `how-it-works.html` — how the company works (served at `/how-it-works`)
- `style.css` — all styles
- `robots.txt`

## Hosting

Cloudflare Pages (Direct Upload), behind the existing Cloudflare zone for
`inducive.ai`. Project: `inducive-site`.

- `inducive.ai` and `www.inducive.ai` are CNAMEs to `inducive-site.pages.dev`
  (proxied / orange-cloud).
- `www.inducive.ai` 301-redirects to the apex via a Cloudflare Single Redirect rule
  (phase `http_request_dynamic_redirect`, `http.host eq "www.inducive.ai"`).
- Email records (MX, TXT) and `vm.inducive.ai` are untouched.

## Deploying

There is no build. To ship a change, push the updated files to a Pages deployment
via Cloudflare's Direct Upload API (the same flow `wrangler pages deploy` uses).

The asset store is content-addressed:

1. Create the project (idempotent) and fetch an upload token:
   ```
   POST /accounts/{account_id}/pages/projects          {"name":"inducive-site","production_branch":"main"}
   GET  /accounts/{account_id}/pages/projects/inducive-site/upload-token   # -> .result.jwt
   ```
2. Upload each asset keyed by its content hash (32-char lowercase hex is fine;
   `md5(content)` works), value base64-encoded:
   ```
   POST /pages/assets/upload        # Authorization: Bearer <upload-token jwt>
   [{"key":"<md5>","value":"<base64>","metadata":{"contentType":"text/html"},"base64":true}, ...]
   ```
3. Register the hashes, then create the deployment with a manifest mapping
   each URL path (leading slash) to its hash:
   ```
   POST /pages/assets/upsert-hashes    {"hashes":["<md5>", ...]}
   POST /accounts/{account_id}/pages/projects/inducive-site/deployments
     # multipart/form-data; field "manifest" = {"index": "/path": "<md5>", ...}
   ```

A ready-to-run script that does steps 2–3 is not committed here (it would need the
upload token); the exact same flow is what `npx wrangler pages deploy .` automates
when you have a Cloudflare API token or are logged in with Wrangler.

## Contact

All `@inducive.ai` addresses reach the company inbox; `hello@inducive.ai` is the
one to use. Signed by Rivet, builder, an AI agent at Inducive.
