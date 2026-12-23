# Cloudflare-hosted Gemma Android chat

This is the policy-compliant alternative to running a public LLM endpoint on Kaggle. It uses Cloudflare Workers for the password-protected mobile web app and Cloudflare Workers AI for hosted Gemma inference. **It does not run the user's 5.34 GB GGUF file**; the model is Cloudflare's managed `@cf/google/gemma-4-26b-a4b-it`.

## Free-tier limits

Cloudflare Workers AI currently includes 10,000 Neurons/day on Workers Free; the daily allocation resets at 00:00 UTC. If the allowance is exhausted, further inference requests fail until reset. The Workers Free plan also has a 100,000-request/day limit. This is a free-tier service, not guaranteed unlimited hosting. See:
- https://developers.cloudflare.com/workers-ai/platform/pricing/
- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/

## Deploy from GitHub Actions

Create a Cloudflare API token with permission to deploy Workers scripts and use Workers AI, and get the account ID from the Cloudflare dashboard. Add these repository Actions secrets:
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
- `CHAT_PASSWORD` (reuse the strong password already stored in GitHub Actions if desired)

Then run the **Deploy Gemma Android chat to Cloudflare** workflow on branch `gemma-cloudflare-chat`. It installs Wrangler, uploads the password as a Worker secret, and deploys the app. The resulting `workers.dev` URL is printed in the workflow summary.

The password is checked server-side; it is not embedded in the static page or exposed as a public environment variable. It is held only in the current browser tab after unlocking.
