# ASTRA AI upgrade package

## Included changes
- Chat composer anchored at the bottom of the chat view; conversation scrolls independently.
- Voice/recording control uses a dark icon on a light button for visibility.
- Critical Thinking toggle adds careful verification instructions to the model prompt. It does not expose hidden reasoning.
- Video Studio UI is included, but actual generation is intentionally disabled until a video provider is configured server-side. `/api/video` returns HTTP 503 with an explicit explanation.
- Automate Your Device page supports browser-permitted notifications, vibration, fullscreen and speech synthesis. These are limited browser actions, not full Android device control.
- Android APK does not exist yet. Full Android automation needs a separately built APK, Android permissions and a native bridge; this ZIP does not claim to provide that.

## Files changed
- `public/index.html`
- `public/style.css`
- `public/app.js`
- `src/index.js`
- `README-UPGRADE-HI.md` (new)

## Deploy
1. Back up the current GitHub repository.
2. Replace the four changed files and add `README-UPGRADE-HI.md`.
3. Keep `wrangler.jsonc`, `package.json`, the D1 migration and existing logo unchanged.
4. Confirm migration `migrations/0002_public_access.sql` has been executed once in the existing D1 database.
5. Deploy the Worker using your normal Cloudflare workflow.
6. Test chat, history, critical thinking, image studio and browser automation on HTTPS.

## Provider and security notes
- Never put provider API keys in `public/`, browser JavaScript, HTML, or an APK. Configure them as Cloudflare Worker secrets when a provider is selected.
- Video generation requires a provider account, API access and may incur usage charges. No unlimited/free generation is promised.
- Browser automation is restricted by browser support and permissions. Do not grant broad accessibility/device permissions to untrusted apps.
