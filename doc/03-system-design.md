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
  G -- no --> I{Covered by a note?}
  I -- yes --> J[Show her words, date and voice]
  I -- no --> K[Mum has not told me this: Call Mum]
  K --> L[Question returns to Mum to record]
```

## Architecture

```mermaid
flowchart LR
  subgraph Phone[Expo app]
    UI[Screens]
    Cache[Offline copy of emergency steps and Mum's number]
  end
  subgraph Server[Node backend]
    API[HTTP API]
    Rules[Emergency and dose rules]
    Check[Quote checker]
    DB[(SQLite)]
    Files[(Audio files)]
  end
  STT[Deepgram]
  LLM[Grok]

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

## Data

| Table | Fields |
| --- | --- |
| `child` | name, mum's phone, emergency number, PIN hash |
| `note` | id, text, title, transcript as heard, audio file, created, updated, deleted, edited flag, author (mum or child) |
| `emergency_protocol` | id, trigger words, ordered steps, confirmed at |
| `question_log` | question, outcome, note ids shown, time |

The question log lets Mum see what was asked and add what was missing.

## API

| Route | Who | Purpose |
| --- | --- | --- |
| `POST /transcribe` | both | Audio to text |
| `POST /ask` | caretaker | Question to answer |
| `GET /emergency` | caretaker | Protocols and phone numbers |
| `GET /notes` | both | List notes |
| `POST /notes`, `PATCH /notes/:id`, `DELETE /notes/:id` | Mum | Manage notes |
| `PUT /emergency/:id` | Mum | Manage protocols |
| `GET /questions` | Mum | What was asked |

## Answering a question

1. Code checks the question for emergency words. A match shows the protocol at once, with no model call.
2. Code checks for medicine or dose words. These only ever show Mum's confirmed protocol or **Call Mum**.
3. The model receives the question and all current notes, and returns:

```json
{ "status": "answered | not_covered | emergency",
  "matches": [{ "noteId": "n_12", "quote": "exact words from the note" }],
  "conflict": false }
```

4. Code rejects any unknown note ID or any quote not found in that note.
5. If nothing valid is left, the answer is "not covered".
6. If two notes disagree, both are shown, newest first, with a warning.

If the model or network fails, the app says so and still offers the emergency button, Call Mum and the full note list.

## Accessibility

- Every control has a screen reader label; answers are announced.
- Text follows the phone's size setting, and layouts scroll instead of cutting off.
- Main actions sit at the bottom, within one thumb's reach, with large touch targets.
- Voice is never the only way to do something.
- Meaning never depends on colour alone.

## Privacy

- Only made-up data is used.
- Keys live in a `.env` file that is never committed.
- Before real use it would need accounts, encryption, consent and data deletion.
