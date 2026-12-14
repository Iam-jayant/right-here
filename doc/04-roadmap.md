# Roadmap

Work in order. If work falls behind, cut from the bottom. Voice notes, answers with proof and emergency steps stay.

## Lock the plan
- [x] Fix the demo story, child and family
- [x] List what is in and what is left out
- [x] Finalize the stack
- [x] Write the [technical design](07-technical-design.md)

## Prove the risky parts first
- [ ] Set up the project, `.gitignore` and `.env.example`
- [ ] Run an Expo app on a real phone and record audio
- [ ] Turn that recording into text with Deepgram
- [ ] Get valid structured output from Grok, including "not covered"

## Build, in this order
- [ ] Emergency steps and Call Mum, working offline
- [ ] Store notes and audio, with a PIN on every change
- [ ] Mum: record, correct, save
- [ ] Help screen with situation buttons
- [ ] `/ask` with emergency rules, dose rules and the quote checker
- [ ] Ask by voice or text, with "Still not better"
- [ ] "In my own words" card

## Then
- [ ] Guided start and unanswered questions for Mum
- [ ] First-run notice on data use, and delete everything

## Last, cut first
- [ ] Split long notes, ask follow-ups, warn on disagreements
- [ ] Practise

## Try to break it
- [ ] Run every case in [failure modes](05-failure-modes.md)
- [ ] Pass the accessibility checks in the [user review](06-user-review.md)
- [ ] Report the measures listed there

## Finish
- [ ] Add made-up sample data
- [ ] Test setup from a fresh clone
- [ ] README: run commands, user flow, architecture, development process, failure modes (one page)
- [ ] Rehearse the demo
- [ ] Give reviewers access to the repo
