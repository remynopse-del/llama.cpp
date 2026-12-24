# Scofox + Gemma Stories integration

## Product boundary

Gemma Stories has two distinct Scofox surfaces:

1. **Scofox System** — the in-world, text-only System identity inside a roleplay session. It receives the active solo/group scene, recent roleplay messages, and a separate user-editable long-term memory. Its local conversation and memory are stored under `gs_scofox_chat` and `gs_scofox_memory` in this browser profile.
2. **Scofox assistant** — the separate PROJECT-SYSTEM assistant PWA at `https://scofox-control-plane.remynopse.workers.dev/app/`. It owns its own Access identity, D1 conversations, reviewed-knowledge retrieval and evidence metadata. Gemma Stories opens it as a separate protected app.

The two surfaces share the Scofox identity, but they do not share fictional game state with real-world research records. The in-game System must not claim it searched the reviewed knowledge ledger or used the separate assistant unless that service actually returned evidence.

## Current implementation

- The in-game System uses Gemma Stories' existing `POST /api/chat` route. It does not need a new model provider or expose Scofox secrets.
- System chat is separate from character chat and character story memory.
- The System can summarize its own conversation into a separate editable local memory, only when the user taps **Summarize System chat**.
- Solo and group story context are supported.
- The separate assistant opens its existing PWA URL. It is not proxied through the public Gemma Worker.
- The preview Worker is `https://gemma-stories-preview.scottscofox.workers.dev`. Production `gemma-android-chat` is intentionally untouched.

## Scofox service prerequisites

The PROJECT-SYSTEM Cloudflare control-plane README currently documents these routes:

- `GET /health` — public liveness/D1 check.
- `GET /v1/mobile/me`, `/v1/mobile/sessions`, `/v1/mobile/sessions/:id` — Access-authenticated mobile identity and owner-scoped conversations.
- `POST /v1/mobile/chat` — Access-authenticated chat with reviewed-knowledge retrieval and a 30-request daily cap.

The PROJECT-SYSTEM README states that migration `0002_mobile_conversations.sql` and `0003_reviewed_knowledge.sql` must be applied to the existing D1 database before full mobile/reviewed-knowledge chat is ready. It also requires Cloudflare Access path applications for `/app*` and `/v1/mobile*`. The engineering status note dated 23 Dec 2026 records that these migrations and Access policies were not yet configured and that `/app` returned HTTP 401 because no Access identity was present.

Do not treat a 401 as a working sign-in flow. It means the route fails closed; Access must be configured by the account owner before the PWA can be used.

## Security requirements

- Never put `SYSTEM_API_TOKEN`, `SCOFOX_API_TOKEN`, Cloudflare API tokens, or any shared service credential in browser code, localStorage, a URL, a character card, or a chat prompt.
- Do not call `/v1/mobile/chat` from the public Gemma page without an Access-authenticated identity.
- Do not add a public Worker proxy to Scofox's privileged server-to-server API.
- Keep ordinary Gemma roleplay password-free; protect the separate Scofox service with Cloudflare Access.
- If a future same-origin bridge is required, it must authenticate the user independently (for example, a Cloudflare Access JWT validated server-side), use a narrowly scoped service credential, enforce per-user quotas, and expose only a dedicated read/chat capability—not the broad system token.
- Do not automatically apply D1 migrations, change Access policies, alter Worker secrets, merge to main, or deploy production as part of feature development.

## Owner-side Cloudflare setup

The step-by-step guide maintained with Scofox is [SCOFOX_ANDROID_ACCESS_SETUP.md](https://github.com/remynopse-del/PROJECT-SYSTEM/blob/main/docs/SCOFOX_ANDROID_ACCESS_SETUP.md). Follow it against the existing `scofox-system-db` database and `scofox-control-plane` Worker.

From the `PROJECT-SYSTEM/cloudflare` directory, first inspect pending migrations with:

```sh
npx wrangler d1 migrations list scofox-system-db --remote
```

Confirm the target database and expected pending migrations before running:

```sh
npx wrangler d1 migrations apply scofox-system-db --remote
```

The intended order is 0002 then 0003. Do not apply unrelated future migrations.

After migrations, use Cloudflare Zero Trust → Access controls → Applications to create two Self-hosted applications on `scofox-control-plane.remynopse.workers.dev`: one with path `/app*`, another with path `/v1/mobile*`. For each, use an Allow policy restricted to the email account you intend to use. The wildcard must include the parent path. Then test in a private browser session and verify `/v1/mobile/me` returns the signed-in identity.

## Release checklist

1. Apply PROJECT-SYSTEM migrations 0002 and 0003 to the intended D1 database, in order, after checking the current migration state.
2. Configure Access applications/policies for `/app*` and `/v1/mobile*`; restrict them to the owner's identity.
3. Verify `GET /app` redirects to or requires Access sign-in, `GET /v1/mobile/me` returns the authenticated identity after sign-in, and unauthenticated requests fail closed.
4. Sign in from Android and test session creation, message persistence, reviewed evidence display and owner isolation.
5. Only then mark the separate assistant integration as operational.
6. Review and merge Gemma PRs separately. Production deployment requires explicit release approval.

## Known limitations

- In-game Scofox local memory is browser/device-local. It does not sync to the separate Scofox D1 account.
- The in-game System uses the Gemma model, not the separate Scofox research chat model.
- The separate Scofox PWA's research-memory integration is only as current as its approved reviewed-knowledge projection.
- No real browser/device interaction test has yet been completed by this repository workflow; CI syntax and HTTP smoke tests are not a substitute for Android sign-in/playtesting.
