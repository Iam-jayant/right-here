# Right Here

A parent's own advice about their child, available to whoever is caring for the child right now. Mum speaks short notes; a babysitter or grandparent asks, and gets her words back. Afterwards they say what happened, and Mum reads it. **The AI picks out words. It never writes advice or fills gaps.** All data here is made up.

## Run it

Needs Node 24 or newer.

```bash
npm install
npm run server     # terminal 1
npm run web        # terminal 2, or: npm run app  and scan the QR code with Expo Go
```

On the first screen enter the family code `maya-home`. Mum mode PIN: `2468`.

For real voice and matching, copy `.env.example` to `.env` and add `DEEPGRAM_API_KEY` and `GEMINI_API_KEY`. Without them the app still runs: you type instead of speaking, and notes are matched by shared words. On a phone, use the same Wi-Fi and allow Node through the firewall.

`npm test` runs the tests and `npm run seed` restores the sample data. `npm run hostile` asks 21 hard questions (about two minutes with a key). On 15 December 2026 all 21 passed with Gemini, in one run, with some rules tuned on these same questions; the typical answer took under 2 s and the slowest almost 10 s.

## User flow

```mermaid
flowchart TD
  M[Mum: PIN] --> N[Speak or type a note] --> C[Check the words] --> S[(Guide)]
  Q[Caretaker taps a situation, types or talks] --> E{Emergency?}
  E -- yes --> P[Mum's steps, word for word]
  E -- no --> D{Medicine or dose?}
  D -- yes --> P2[Only her steps, or Call Mum]
  D -- no --> F{Covered by a note?}
  F -- yes --> A[Her words, date and voice]
  F -- no --> G[Not told: Call Mum] --> B[Question goes back to Mum] --> N
  A --> T[Caretaker says what happened] --> U[Mum reads it: when, how long, what was done] --> N
  S --> V[Gap check: basics no note covers] --> N
```

## Architecture

```mermaid
flowchart LR
  App[Expo app<br/>saved guide, emergency rules] -->|HTTP + family code| API[Node + Hono]
  API --> DB[(SQLite + audio files)]
  API -->|audio| DG[Deepgram]
  API --> R[Emergency and dose rules] --> L[Gemini Flash Lite models, tried in turn] --> K[Quote checker]
  L -.->|all unavailable| W[Word search, labelled] -.-> K
```

The quote checker rejects any quote that is not in the named note; the screen text is cut from the stored note. Reports work the same way: a picked time, duration or action is kept only if those words were said, and wording such as "about" is marked as not exact.

## How it was built

Research on parents and caretakers, then an idea brief, stack and system design, then building with Claude Code, riskiest parts first, with tests and a set of hostile questions.

## Where it breaks

| Case | Today | Next |
| --- | --- | --- |
| A real quote that does not fit the question | Note title and full text shown, with Call Mum | Second relevance check, measured |
| Emergency in unusual words | Patterns for plurals, "isn't" and "won't", a few Hindi and Spanish words; model flag; Emergency tab always one tap away. New wordings will still slip past | Wording reviewed by a clinician |
| "Tablet" or "syrup" meaning something else | Refused only when it is about giving or taking; "Can she take her tablet to bed" is still refused | Better intent check |
| Flood of requests or PIN guesses | 20 reports and 20 recordings a minute; PIN locks the guessing phone, and everyone after 30 | Accounts and limits per person |
| "He is not having a seizure" | Steps shown anyway, on purpose | Handle negation |
| Speech heard wrongly | Words shown to check before saving | Highlight uncertain words |
| A model is slow or busy | Next model after 6 s, so an answer can take about 10 s | Paid tier, ask two at once |
| All models down or out of quota | Word search, labelled; may miss or pick loosely | Paid tier |
| Server unreachable | Saved notes, emergency steps and calling work | Offline search |
| Report misunderstood | Full words and recording kept; unpicked parts say "Not said" | Ask a follow-up question |
| Mum does not open the guide | Report waits; nothing is sent | Notification |
| Gap check is a word match | It only suggests, and can miss | Let the model check coverage |
| Everyone with the family code sees the same guide | Reports need the PIN | Per-caretaker access that expires |
| Family code or PIN shared | Wrong PINs are limited | Accounts, access that expires |
| Free Gemini tier | Google may use what is sent; made-up data only | Paid tier before real use |

## Accessibility

Built toward WCAG 2.1 AA: screen reader labels and announcements, contrast of at least 4.5 to 1 for text, large targets, text that follows the phone's size, both orientations, and no sound that starts by itself. Checked in a browser; VoiceOver, TalkBack and large text on a real phone are still to be tested.

## Left out

Several children, languages other than English, live voice conversation, automatic calls, encryption at rest, user accounts, splitting long notes, follow-up questions to Mum and a practice mode. Not yet tested: recording, playback and calling on a real phone, screen readers, very large text, and real parents.
