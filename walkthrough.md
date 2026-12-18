# Security Summary

During the full-stack audit of the NOORE BEAUTY e-commerce application, the following security issues were identified and resolved in source code:

1. **Untrusted Host / Protocol Reflection & XML Encoding (`/server.ts`)**:
   - `getBaseUrl(req)` previously accepted raw `Host` and `X-Forwarded-Proto` request headers when `APP_URL` was unset, allowing arbitrary origin injection in `/robots.txt` and `/sitemap.xml`.
   - Fixed by restricting `X-Forwarded-Proto` strictly to `http` or `https`, validating the `Host` header against `/^[a-zA-Z0-9.-]+(:\d{1,5})?$/` (defaulting safely to `localhost:3000`), and XML-escaping `<loc>` values via `escapeXml()`.

2. **Assistant API Input Bounds, State Sanitization & Error Leakage (`/server.ts`, `/server/assistant.ts`)**:
   - `POST /api/assistant/chat` accepted unbounded message lengths, unvalidated `history` turns, arbitrary client-supplied `appState` strings/numbers injected directly into model instructions, and returned raw internal `err.message` strings on 5xx failures.
   - Fixed by rejecting blank or oversized messages (`> 2000` characters) with HTTP `400`, clamping `history` to the last 12 valid `user`/`model` turns (`<= 2000` chars each), stripping control/markdown characters and bounding arrays/numbers in `sanitizeAppState()` and `sanitizePromptValue()`, validating finite non-negative filter bounds in `searchCatalogTool`, capping WhatsApp support prefill length to 500 characters, and returning generic public error responses on server failures.

3. **Unsafe Image Upload Handling & Client Input/Storage Validation (`/src/pages/ProductDetailPage.tsx`, `/src/context/StoreContext.tsx`, `/src/utils/whatsappOrder.ts`, `/src/pages/CheckoutPage.tsx`)**:
   - The product review photo uploader accepted any `image/*` file (including SVG documents) with no file size limit, risking executable SVG data URLs or `localStorage` quota exhaustion. Restricted allowed MIME types to `image/jpeg`, `image/png`, `image/webp`, and `image/gif` with a 2 MB maximum size limit and `FileReader.onerror` handling.
   - Hardened `localStorage` hydration in `StoreContext` for reviews, promo codes, loyalty state, cart quantities (`1–99`), and recent order history so malformed stored JSON cannot corrupt application state.
   - Bounded WhatsApp checkout phone numbers (`7–15` digits) and added `maxLength` bounds on review, checkout, and chat inputs.

## PoC Verification

All checks below were executed against the compiled production Express server (`NODE_ENV=production node server.ts` with `APP_URL` unset for header fallback verification):

- **Host Header & Protocol Injection (`/robots.txt` & `/sitemap.xml`)**:
  - Request with `Host: evil.com"><script>` and `X-Forwarded-Proto: javascript:`:
  - `/robots.txt` returned HTTP `200` with `Sitemap: http://localhost:3000/sitemap.xml` (`evil.com` and `javascript:` rejected).
  - `/sitemap.xml` returned HTTP `200` with `<loc>http://localhost:3000/</loc>` and all 56 product routes cleanly XML-encoded (`evil.com` rejected).

- **Assistant API Boundary & Sanitization (`POST /api/assistant/chat`)**:
  - `{ "message": "   " }` -> HTTP `400`.
  - `{ "message": "<2005 chars>" }` -> HTTP `400`.
  - Spoofed payload with `history: [{ role: "system", ... }]`, markdown/newline control characters in `appState.couponCode` / `appState.currentPath` / `appState.cart[0].productName`, and `subtotal: 1e15` -> HTTP `200` with zero stack-trace or environment secret leakage.

- **Health Check (`GET /api/health`)**:
  - Returned HTTP `200` (`{"ok":true}`).
