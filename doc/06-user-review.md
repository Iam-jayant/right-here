# Review from the user's side

A review of the design as Mum and as the caretaker. No real parent or caretaker has tried it yet, so these are reasoned judgments, not findings.

## What was missing

| Problem a real person would hit | Change |
| --- | --- |
| The app is empty on day one, and Mum does not know what to say | **Guided start:** a few spoken questions (What upsets her? What helps? What must never happen?) |
| A caretaker with a distressed child will not type or wait | **Situation buttons** from Mum's own notes. One tap, no AI, works offline |
| Sound can make a sensitive child worse | **Nothing plays on its own.** Text first; her voice only on tap |
| The advice does not work | **"Still not better"** shows her next note if there is one, and Call Mum |
| Mum cannot tell if the guide is good enough to leave | **Practise:** she asks as the caretaker would, before going out |
| Gaps stay gaps | **Unanswered questions come back to Mum** as things to record |

## The questions

### Are we using AI fully?
The first design only transcribed and picked notes. The plan adds help for Mum in building a better guide. Unanswered questions come early; the other three are built last and cut first:
- splits one long voice note into separate notes, each made of her exact words
- asks a follow-up when a note is vague ("You said calm her. How?")
- warns her when a new note disagrees with an old one
- turns unanswered questions into prompts

The limit stays: **AI may ask Mum questions and point to her words. It never gives the caretaker advice in its own words.** Using more AI than this would add risk, not value.

### Are there guardrails?
| Guardrail | What it stops | What it does not stop |
| --- | --- | --- |
| Quote checker | Invented advice | A real quote that does not fit the question |
| Emergency rules and button | Waiting on a model in a crisis | A crisis described in unusual words |
| Dose rule | Generated or guessed doses | A wrong dose that Mum typed herself |
| Mum confirms every note | Mishearing being saved | A quick confirm without reading |
| PIN | Caretaker changing advice | A shared PIN |

### Is it accessible?
On paper only. To count as done it must pass, on a real phone:
- [ ] A full task with TalkBack or VoiceOver
- [ ] Text at 200% with nothing cut off
- [ ] Every main action reachable with one thumb, targets at least 48 points
- [ ] Every task possible without speaking and without hearing
- [ ] No time limits, and no sound that starts by itself

### Is it easy, minimal and simple?
The earlier design had six screens. It now has three:

| Screen | Contents |
| --- | --- |
| **Help** (opens first) | Situation buttons, talk or type, Emergency, Call Mum, the child's "In my own words" card |
| **Add** (Mum) | Guided questions or a free note, then check and save |
| **Guide** (Mum) | Notes, emergency steps, unanswered questions, Practise |

The caretaker needs no account and no tutorial.

### Does the AI act responsibly, and how do we know?
We cannot promise everything is right. We can promise that advice on screen is Mum's own words. Whether those words fit the moment is judged by the caretaker, who sees the note's title, date and full text, with Call Mum beside it.

We measure it with a written set of hostile questions, and publish the results:

| Measure | Target |
| --- | --- |
| Words shown as hers that are not in a note | 0 |
| Emergency questions that miss the protocol | 0 in the test set |
| Uncovered questions answered anyway | Reported; aim for 0 |
| Wrong note chosen | Reported |
| Time to answer | Under 5 seconds on Wi-Fi |

### Can it be trusted?
Not for a real family yet. Before first use the app says plainly:
- recordings go to Deepgram and note text goes to Google
- it is not a medical device and does not call anyone by itself
- everything can be deleted with one action

Still needed for real use: accounts, encryption, access that ends when a visit ends, a check of both providers' data terms (including confirming that nothing is used for model training), and testing with parents.

## Tightened scope

**What makes it stand out:** the guide knows what it does not know, and every gap makes it better.

**Cut**
- A separate screen for the child (now a card)
- A second model provider
- Languages other than English
- Realtime voice conversation
- Polishing the web version; the phone comes first

**Build order:** emergency and Call Mum, then notes and situation buttons, then asking by voice, then guided start and unanswered questions. Practise and follow-up questions come last and are first to be cut.
