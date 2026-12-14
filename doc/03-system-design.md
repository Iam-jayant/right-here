# System design

See [ADR-001](02-ADR-001-stack.md) for why each part was chosen.

## User flow

```mermaid
flowchart TD
  A[Mum unlocks Mum mode with PIN] --> B[Speak or type a note]
  B --> C[Check and correct the words]
  C --> D[Save note]
  A --> E[Type and confirm emergency steps]

  S[Caretaker taps a situation] --> J
  F[Caretaker speaks or types a question] --> G{Emergency words?}
  G -- yes --> H[Show Mum's emergency steps, word for word]
  G -- no --> M{Asks about a dose?}
  M -- yes --> N[Only confirmed protocols and Call Mum]
  M -- no --> I{Covered by a note?}
  I -- yes --> J[Show her words, date and voice]
  I -- no --> K[Mum has not told me this: Call Mum]
  K --> L[Question returns to Mum to record]
```

## Architecture

```mermaid
flowchart LR
  subgraph Phone[Expo app]
    UI[Screens]
    Cache[Saved copy of the guide for offline use]
  end
  subgraph Server[Node backend]
    API[HTTP API]
    Rules[Emergency and dose rules]
    Check[Quote checker]
    DB[(SQLite)]
    Files[(Audio files)]
  end
  STT[Deepgram]
  LLM[Gemini]

  UI --> API
  API --> STT
  API --> Rules
  API --> LLM
  LLM --> Check
  API --> DB
  API --> Files
  UI -.-> Cache
```

API keys stay on the server. The app never holds them.

## Screens

| Screen | Who | Contents |
| --- | --- | --- |
| Help (opens first) | Caretaker | Situation buttons, talk or type, Emergency, Call Mum, "In my own words" card |
| Add | Mum | Guided questions or a free note, then check and save |
| Guide | Mum | Notes, emergency steps, unanswered questions, Practise |

Add and Guide need the PIN. Audio never plays by itself. An answer offers "Still not better", which shows the next matching note if there is one, and Call Mum.

Data model, API and the answer pipeline are in the [technical design](07-technical-design.md).

## Accessibility

- Every control has a screen reader label; answers are announced.
- Text follows the phone's size setting, and layouts scroll instead of cutting off.
- Main actions sit at the bottom, within one thumb's reach, with large touch targets.
- Voice is never the only way to do something.
- Meaning never depends on colour alone.

## Privacy

- Only made-up data is used.
- Keys live in a `.env` file that is never committed.
- Mum can delete everything with one action.
- Before real use it would need accounts, encryption and consent.
