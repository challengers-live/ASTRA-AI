# ASTRA AI — ChatGPT-inspired redesign

This update replaces the previous dashboard-style interface with a responsive conversational workspace inspired by common modern AI chat patterns. ASTRA branding is retained.

## Included
- Responsive sidebar, new chat, local conversation list and chat search
- Chat layout, message rendering, copy and regenerate controls
- Existing `/api/chat`, `/api/history`, `/api/health`, and `/api/image` endpoints retained
- Image Studio using the existing Cloudflare Workers AI endpoint
- Dark/light appearance setting
- Browser voice dictation where supported
- Small text/Markdown/CSV/JSON attachments are read locally and appended to the prompt (100 KB limit)

## Existing limitations (not silently represented as working)
- The Worker returns complete answers, not token-by-token streaming.
- The current backend still uses one shared `ASTRA_ACCESS_KEY`; it does not provide individual accounts or per-user private histories.
- PDF analysis, web search, projects, synced memory, and true multi-model selection are not implemented by the existing backend.
- Voice dictation depends on browser support and microphone permission.

## Run
1. Keep your existing Cloudflare Worker, D1 database, and secrets.
2. Replace the contents of the project with this ZIP, or copy the changed `public/index.html`, `public/style.css`, `public/app.js`, and this README into your repository.
3. Run `npm install` then `npm run dev`.
4. In Settings, enter your existing `ASTRA_ACCESS_KEY`.
5. Deploy with `npm run deploy` after testing.

Do not publish your access key in source code or commit it to Git.
