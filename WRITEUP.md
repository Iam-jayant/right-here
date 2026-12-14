# Right Here: build write-up

## Idea brief
A child's care lives in one parent's head. Right Here lets that parent's own advice reach whoever is looking after the child. The parent records short notes; a sitter or grandparent taps, types or asks and gets the parent's exact words; then reports back. **The AI picks out words. It never writes advice.** All data is made up.

## Process
1. **Research:** studies, parent forums and existing tools. Appeal and school-plan tools already exist, so I dropped those ideas.
2. **Ideation:** several ideas, narrowed to one workflow: the moment the parent is not there.
3. **Design:** idea brief, stack decision, technical design.
4. **Build (Claude Code), riskiest parts first:** backend and rules, then the app, then real speech and models.
5. **Attack and fix:** awkward inputs, hostile questions, an accessibility review, a try on an iPhone.

**Timing, from git:** empty repository to a working app tested with real models in 1 h 17 min; the last change came 3 h 36 min after the first commit. Research and ideation before the first commit are not counted.

## User flow
Parent records a note -> sitter taps, types or talks -> emergency or dose? show the parent's steps or call -> in a note? show exact words : say "not told" and ask the parent -> sitter reports back -> parent reads it.

## Architecture
Expo app (saved guide, emergency rules) -> Node + Hono -> SQLite and audio; Deepgram; rules -> Gemini picks notes -> quote checker (word search if models are down).

## Built
Expo app, Node + Hono backend, SQLite, Deepgram speech to text, Gemini to pick notes (with a backup model and a labelled word search). Code rejects any quote that is not in the note. Emergency steps work offline.

## Accessibility
Screen reader labels and announcements, text contrast of at least 4.5 to 1, large targets, scalable text, both orientations, hold or tap to record, nothing plays by itself. Built toward WCAG 2.1 AA. VoiceOver and very large text still need a full pass, so compliance is not claimed.

## Testing and evals
| Check | Result |
| --- | --- |
| Automated tests | 84 of 84 pass |
| Hard questions, real model | 21 of 21 on 15 Dec, slowest 11.5 s; some rules were tuned on these questions |
| Probing with awkward input | Found missed emergencies and wrong dose refusals; fixed and tested |
| By hand | Browser at iPhone size, and on an iPhone |

## Known limits
- A reworded question can get "not told" even when a note fits: "She keeps throwing her plate" did.
- Unusual emergency wording can be missed; the Emergency tab is one tap away.
- Anyone with the family code sees every note.
- Free Gemini tier: made-up data only.
