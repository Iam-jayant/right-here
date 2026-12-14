# Right Here

A parent's own advice about their child, for whoever is looking after the child right now. Mum speaks short notes; a sitter or grandparent asks and gets her words back, then reports what happened. **The AI picks out words. It never writes advice.** All data is made up.

## Run it (Node 24+)

```bash
npm install
npm run server   # terminal 1
npm run web      # terminal 2, or: npm run app, then scan with Expo Go on the same Wi-Fi
```

Family code `maya-home`, Mum's PIN `2468`. For real voice and matching, copy `.env.example` to `.env` and add `DEEPGRAM_API_KEY` and `GEMINI_API_KEY`; without them you type, and notes are matched by shared words. `npm test` runs the tests, `npm run hostile` asks 21 hard questions, `npm run seed` resets the sample data.

## User flow

```mermaid
flowchart LR
  N[Mum records a note] --> S[(Guide)]
  Q[Sitter taps, types or talks] --> E{Emergency or dose?}
  E -- yes --> P[Mum's steps, or Call Mum]
  E -- no --> F{In a note?}
  F -- yes --> A[Her exact words and voice]
  F -- no --> G[Call Mum, and Mum is asked] --> N
  A --> R[Sitter reports back] --> M[Mum reads it] --> N
```

## Architecture

```mermaid
flowchart LR
  App[Expo app: saved guide, emergency rules] -->|HTTP, family code| API[Node + Hono]
  API --> DB[(SQLite, audio)]
  API --> DG[Deepgram speech to text]
  API --> Rules[Emergency and dose rules] --> LLM[Gemini picks notes] --> Check[Quote checker]
  LLM -.->|unavailable| Words[Word search, labelled] -.-> Check
```

The model returns note IDs and quotes; code rejects any quote that is not in that note, and the screen text comes from the stored note.

## Development process

I researched what parents and caretakers struggle with, wrote an idea brief and a technical design, then built with Claude Code, riskiest parts first: voice, then matching, then the screens. Then I attacked it with awkward inputs. That found the emergency rules missing "seizures" and "isn't breathing", and a tablet computer treated as medicine; both are fixed and tested.

## Where it breaks

| Case | What happens now | What I would do |
| --- | --- | --- |
| Right words, wrong note | Full note shown, with Call Mum | A second relevance check, measured |
| Unusual emergency wording | Can be missed; Emergency tab is one tap away | Wording reviewed by a clinician |
| "Not having a seizure" | Steps shown anyway, on purpose | Handle negation |
| Speech heard wrongly | Words shown to check before saving | Highlight uncertain words |
| Models slow or out of quota | Backup model (about 10 s), then labelled word search | Paid tier |
| No server | Saved notes, emergency steps and calls work | Offline search |
| Family code shared | That person sees every note | Per-person access that expires |
| Mum does not open the app | The report waits unread | Notifications |
| Free Gemini tier | Google may use what is sent | Paid tier before real data |

## Left out

Accounts, encryption at rest, several children, other languages, automatic calls and live conversation. Not yet tested: a real phone (recording, playback, calling, VoiceOver, large text) and real parents.
