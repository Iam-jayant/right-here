# ADR-001: Stack for Right Here

**Status:** Accepted
**Date:** 2026-12-15
**Deciders:** Project owner

## Context

A caretaker asks a question while a child is distressed and must get the mother's own advice, fast and without invention. See the [idea brief](01-Right-Here-Idea-brief.md).

Forces:
- The app runs on a phone and takes voice or text.
- A wrong answer is worse than no answer.
- A new person must get it running in a few commands.
- All data is made up.
- Gemini and Grok API keys are available.
- Model quotas are small, so running out must not stop the app.

## Decision

| Layer | Choice |
| --- | --- |
| App | Expo (React Native) with TypeScript; also runs on web |
| Audio | `expo-audio` to record and play, `expo-speech` to read aloud |
| Speech to text | Deepgram Nova-3, pre-recorded |
| Language model | Gemini, called only from the backend, JSON schema output, with a fallback chain |
| Backend | Node 24, TypeScript, Hono |
| Database | SQLite through Node's built-in `node:sqlite` |
| Audio files | Local disk on the backend |
| Validation | Zod on every request and every model reply |
| Tests | Vitest, plus a script of hostile questions |

The speech and model providers each sit behind one small interface, so either can be swapped.

## The key rule

**The model selects. It never writes advice.** It returns note IDs and exact quotes. Code checks that each quote really is in that note. The screen shows only the mother's words. If the check fails, the answer is "not covered".

This also means no vector database. One child's notes are small enough to send whole, so a search step cannot silently miss a note. Revisit this past a few hundred notes.

## Options considered

### Speech to text

| Option | Free allowance | Verdict |
| --- | --- | --- |
| [Deepgram](https://deepgram.com/pricing) | $200 credit, no expiry, no card | **Chosen** |
| [ElevenLabs](https://elevenlabs.io/pricing/api) | 4.5 hours batch, 2.5 hours realtime | Good backup, less headroom |
| [Grok speech to text](https://docs.x.ai/developers/pricing) | No free tier counted; $0.10 per hour | Cheap fallback on an existing key |
| Wispr Flow | Reported as not taking new API partners (third-party report) | Rejected |

At $0.0043 per minute, $200 covers far more audio than this project needs.

### Language model

Changed during the build: Grok was chosen first, but the paid balance was low.

| Option | For | Against |
| --- | --- | --- |
| Gemini | Existing key; free allowance | On a free-tier key [content is used to improve Google's products](https://ai.google.dev/gemini-api/docs/pricing), so made-up data only |
| Grok | Paid terms | Low balance |

**Fallback:** `gemini-3.5-flash-lite` (15 a minute, 500 a day on this key), then `gemini-3.6-flash` and `gemini-3.8-flash` (5 a minute, 20 a day), then a word search on our server, labelled on screen. A failed model is rested for a minute. When the word search finds nothing it says it could not check, never that Mum did not say it.

### Voice style

| Option | For | Against |
| --- | --- | --- |
| Record, then transcribe | Transcript can be checked and corrected; simple on weak networks | Not a live conversation |
| Realtime voice agent | Feels natural | Speaks generated words, which breaks the key rule; harder to test |

**Chosen:** record, then transcribe.

### Database

| Option | For | Against |
| --- | --- | --- |
| SQLite | No account or server to set up | One backend instance only |
| Hosted Postgres | Scales, managed backups | Extra account and keys before anything runs |

**Chosen:** SQLite. Moving to Postgres later is a contained change.

## Consequences

- Easier: setup, testing, and explaining why an answer appeared.
- Harder: answers can sound less smooth, because they are quotes.
- Revisit: hosting, real accounts, encryption and Postgres before any real family uses it.
- The backend runs on a laptop for now. The phone reaches it over the same Wi-Fi.

## Still to verify

1. [ ] Expo SDK 58 is the latest release, but store support in Expo Go is not confirmed. Test on a real phone first; fall back to SDK 57 or a development build.
2. [ ] Each Gemini model returns valid JSON for our schema.
3. [ ] Deepgram handles noisy and mixed-language speech well enough.
4. [ ] Audio recorded on web and on the phone are both accepted.
