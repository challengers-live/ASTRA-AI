# ASTRA AI Cloud Edition (₹0 starter)

यह starter project Cloudflare Workers AI पर चलता है। Laptop केवल website/app खोलता है; model inference Cloudflare के cloud पर होता है।

## क्या मिलता है
- General chat, coding mode और structured research mode
- FLUX.2 Klein image generation
- Cloudflare D1 में chat history sync (same access key + same thread/browser profile)
- Installable Android PWA और responsive website
- No Ollama / no local model download

## जरूरी सच्चाई
- ₹0 हमेशा/अनलिमिटेड की गारंटी नहीं है। Workers AI की free allocation वर्तमान docs के अनुसार 10,000 Neurons/day है; quota खत्म होने पर requests fail हो सकती हैं। Free tier और model availability बदल सकती है।
- Cloudflare Free Workers limits भी लागू हैं।
- Research mode इस starter में live web search नहीं करता; यह structured research drafting है। Live citations के लिए अलग search provider/API जोड़ना होगा।
- Android version अभी PWA है, Play Store APK नहीं। Android Chrome में Install app / Add to Home screen करें।
- Access key व्यक्तिगत उपयोग के लिए है। इसे किसी के साथ share न करें। यह simple single-owner protection है, multi-user authentication system नहीं।

## 1. Accounts
1. GitHub account बनाएं: https://github.com/
2. Cloudflare account बनाएं: https://dash.cloudflare.com/
3. Cloudflare dashboard में Workers & Pages खोलें और Workers AI enable/available रखें।
4. Account ID/secret browser app में कभी paste न करें।

## 2. GitHub पर project डालें
1. इस ZIP को extract करें।
2. GitHub पर `astra-ai-cloud` नाम का नया repository बनाएं।
3. इस folder की files repository में upload करें (root में `wrangler.jsonc`, `src/`, `public/` दिखने चाहिए)।

## 3. Cloudflare D1 database
Cloudflare dashboard → Storage & databases → D1 SQL Database → Create database.
- Database name: `astra-ai-db`
- Database बनने के बाद उसका database ID copy करें।
- `wrangler.jsonc` में `REPLACE_WITH_YOUR_D1_DATABASE_ID` को उस ID से बदलें।
- D1 database के Console में `schema.sql` का पूरा SQL run करें।

## 4. Workers AI binding
`wrangler.jsonc` में `AI` binding पहले से जोड़ी है। Cloudflare Workers AI docs में binding setup देखें:
https://developers.cloudflare.com/workers-ai/get-started/workers-wrangler/

## 5. Access key secret
एक लंबा random password बनाएं (कम से कम 32 characters). इसे GitHub files में न लिखें।
Cloudflare dashboard → Workers & Pages → astra-ai-cloud → Settings → Variables and Secrets → Add → Secret:
- Name: `ASTRA_ACCESS_KEY`
- Value: अपना random secret
Save करें।

CLI alternative (computer पर Node.js हो तो):
```bash
npm install
npx wrangler login
npx wrangler secret put ASTRA_ACCESS_KEY
# prompt आने पर secret paste करें
npx wrangler deploy
```

## 6. Deploy
सब कुछ GitHub में push करें। अपने project folder में:
```bash
npm install
npx wrangler login
npx wrangler deploy
```
या Cloudflare dashboard में Workers & Pages → Create → Connect to Git चुनें और GitHub repo connect करें। Build/deploy settings project के अनुसार configure करें।

Deploy के बाद URL ऐसा होगा:
`https://astra-ai-cloud.<your-subdomain>.workers.dev`

## 7. First login
1. Deployment URL खोलें।
2. Settings dialog में वही `ASTRA_ACCESS_KEY` डालें।
3. Connect successful होना चाहिए।
4. General / Coding / Research tabs test करें।
5. Image Studio खोलकर prompt दें।

## 8. Android पर install
1. Android Chrome में deployed URL खोलें।
2. Chrome menu (⋮) → Install app या Add to Home screen।
3. ASTRA AI icon home screen पर आ जाएगा।
4. Laptop बंद होने पर भी cloud backend available रहेगा, जब तक provider service/quota available है।

## Model IDs
- Chat: `@cf/zai-org/glm-4.7-flash`
- Image: `@cf/black-forest-labs/flux-2-klein-4b`

Official model references:
- https://developers.cloudflare.com/workers-ai/models/glm-4.7-flash/
- https://developers.cloudflare.com/workers-ai/models/flux-2-klein-4b/
- https://developers.cloudflare.com/workers-ai/platform/pricing/
- https://developers.cloudflare.com/workers/platform/limits/

## Troubleshooting
- `Access denied`: access key mismatch; Cloudflare secret and browser key must match.
- `D1_ERROR` / no such table: run `schema.sql` in D1 Console.
- `database_id` error: replace placeholder in `wrangler.jsonc`.
- AI model error: check Workers AI enabled, model access, daily neuron quota, and current model availability.
- Image output error: image model quota/availability may be exhausted.
- App loads but chat does not: inspect Worker logs in Cloudflare dashboard.

## Security notes
- Do not commit your access key or Cloudflare API token.
- This simple shared-key gate is meant for one-person private use. Do not publish the URL as an open public chatbot.
- Anyone who knows the key can use your free quota and read/write the same thread if they know its ID.
- Add proper user authentication before sharing with other people.
