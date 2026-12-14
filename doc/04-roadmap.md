# Roadmap

Work in order. If work falls behind, the child's section is cut first. Voice notes, answers with proof and emergency steps stay.

## Lock the plan
- [x] Fix the demo story, child and family
- [x] List what is in and what is left out
- [x] Finalize the stack

## Prove the risky parts first
- [ ] Set up the project, `.gitignore` and `.env.example`
- [ ] Run an Expo app on a real phone and record audio
- [ ] Turn that recording into text with Deepgram
- [ ] Get valid structured output from Grok, including "not covered"

## Build the backend
- [ ] Store notes, audio and emergency protocols
- [ ] Emergency and dose rules
- [ ] `/ask` with the quote checker
- [ ] PIN check on every change

## Build the app
- [ ] Caretaker: ask by voice or text, see and hear the answer
- [ ] Caretaker: emergency button and Call Mum, working offline
- [ ] Mum: record, correct, save
- [ ] Mum: edit or delete notes, set emergency protocols
- [ ] Child: "In my own words"

## Try to break it
- [ ] Run every case in [failure modes](05-failure-modes.md)
- [ ] Screen reader, large text and one-hand use

## Finish
- [ ] Add made-up sample data
- [ ] Test setup from a fresh clone
- [ ] README: run commands, user flow, architecture, development process, failure modes (one page)
- [ ] Rehearse the demo
- [ ] Give reviewers access to the repo
