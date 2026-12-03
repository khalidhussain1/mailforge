# MailForge

A self-hosted email marketing & sales automation platform — segmentation, AI-assisted
personalization, drip/funnel automations, campaign sending, and behavior analytics —
built to run on free-tier infrastructure.

## Stack

- Next.js (App Router) + TypeScript, Tailwind CSS
- PostgreSQL via Prisma 7 (driver adapter: `@prisma/adapter-pg`)
- No Redis/queue service — a simple DB-polling worker (`scripts/worker.ts`) handles
  sending, confirmations, and automation timers. One less paid dependency.
- Email delivery: [Brevo](https://www.brevo.com) free tier (300 emails/day) via HTTP API,
  or logs to console locally if `BREVO_API_KEY` is unset.
- AI personalization: self-hosted [Ollama](https://ollama.com) by default (free), or any
  OpenAI-compatible API if you set `AI_API_KEY`/`AI_BASE_URL`.

## Setup

1. **Database.** Either:
   - Local: `brew install postgresql@16 && brew services start postgresql@16`, then
     `createdb mailforge`.
   - Or free hosted: create a free [Supabase](https://supabase.com) or
     [Neon](https://neon.tech) Postgres project and copy its connection string.
2. Copy `.env.example` to `.env` and fill in `DATABASE_URL` (and the rest — see comments
   in that file for what's required vs optional).
3. Install dependencies: `npm install`
4. Run migrations: `npm run db:migrate`
5. Start the app: `npm run dev`
6. In a second terminal, start the worker (handles sending/automations): `npm run worker`
7. Sign up at `http://localhost:3000/signup`.

Nothing here requires a paid service to run. Brevo and SMS (Twilio) have free
tiers/trials only — see "What's stubbed" below for what needs funding later.

## How it's organized

- `prisma/schema.prisma` — the full data model: contacts, tags, segments, templates,
  campaigns, automations (+ steps + runs), events, suppression list, channel integrations.
- `lib/segmentation/engine.ts` — evaluates a segment's rule tree (attributes, tags,
  behavior/event counts) against contacts. Used by campaign sending, automation triggers,
  and the segment preview UI.
- `lib/automation/engine.ts` — the funnel runner: enrolls contacts, walks them through
  steps (send email / wait / branch on a condition / tag / webhook / SMS-stub), and
  persists progress in `AutomationRun` so it survives restarts.
- `lib/personalization/generate.ts` — merge-tag interpolation always runs; an AI rewrite
  pass runs additionally when a template has `aiPromptHint` set and an AI backend is
  configured.
- `lib/email/` — provider abstraction (`provider.ts`), the actual send pipeline
  (`send.ts`, applies suppression + personalization + tracking instrumentation),
  open/click tracking (`tracking.ts`), and double opt-in confirmation (`confirm.ts`).
- `lib/compliance.ts` — suppression list, unsubscribe links, `List-Unsubscribe` header,
  and the HTML instrumentation (tracking pixel, click-wrapped links, unsubscribe footer)
  every outbound email goes through.
- `scripts/worker.ts` — the polling loop. Tune `WORKER_TICK_MS`, `CAMPAIGN_BATCH_SIZE`,
  `CONFIRMATION_BATCH_SIZE` in `.env` — keep these low while warming up a new sending
  domain (see "Deliverability" below).
- `app/api/events` — multi-channel ingestion: POST here (with the workspace's API key,
  shown on the dashboard) from your website, chat widget, or anywhere else a touchpoint
  happens, to feed behavior into segments and automation triggers.

## Deliverability — read this before sending to a real list

Getting into the inbox instead of spam is mostly about domain reputation and sending
behavior, not clever copywriting:

1. **Use a subdomain**, not your root domain, for sending (e.g. `mail.yourdomain.com`),
   so a reputation problem doesn't poison your main domain.
2. **Set up SPF, DKIM, and DMARC** on that subdomain — Brevo's dashboard walks you
   through the DNS records once you add your domain there.
3. **Warm up gradually.** The worker's batch sizes default to 20 per 15-second tick —
   deliberately conservative. Don't crank these up for a cold domain; ramp slowly over
   1-3 weeks.
4. **Respect double opt-in.** Contacts start `UNCONFIRMED` and can't be targeted by
   campaigns until they click the confirmation link — this is enforced in the data
   model, not just a suggestion.
5. **Unsubscribes are immediate and one-click** (RFC 8058) — `POST /api/unsubscribe/:token`
   and the suppression list are checked before every send, so you can't accidentally
   re-mail someone who opted out.

## What's stubbed / roadmap

Built as pluggable extension points rather than left unimplemented outright:

- **SMS** (`ChannelIntegration` with `type: SMS_TWILIO`, `StepType.SMS` in automations):
  the step runner logs what it *would* send. Wire up Twilio's API in
  `lib/automation/engine.ts`'s `SMS` case once you have a paid Twilio account.
- **Social/chat integrations**: `ChannelIntegration` with `type: WEBSITE_CHAT` /
  `SOCIAL_WEBHOOK` exist in the schema as configuration slots; `/api/events` is the
  generic ingestion point any of these can POST into today.
- **Visual drag-and-drop builders**: segments and automation steps are authored as JSON
  in this MVP's UI (functionally complete, just not drag-and-drop). The engines
  underneath don't care how the JSON was produced, so a visual builder can be added
  as a pure frontend change later.
- **Multi-tenant billing/plans**: the `Workspace`/`WorkspaceMember` model supports it
  structurally, but there's no billing integration — add Stripe when you have paying
  customers to charge.
