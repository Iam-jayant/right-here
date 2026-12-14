# Failure modes

These are expected from the design. Nothing here is tested yet; update each row once it is.

| Case | Planned handling | Still weak | With more time |
| --- | --- | --- | --- |
| Question no note covers | "Not covered" and Call Mum | Model may pick a loosely related note | Second check of relevance; measured test set |
| Model picks the wrong note | Show the note's title and full words so the caretaker can judge | A real quote can still be irrelevant | Same as above |
| Model invents words | Quote checker rejects them | None known for on-screen advice | |
| Emergency described in unusual words | Keyword rules, then the model's emergency flag; button always visible | Either can miss it | Clinician-reviewed phrases |
| False emergency ("he is not having a seizure") | Show the protocol anyway | Unnecessary alarm | Better negation handling |
| Speech heard wrongly | Show the heard text; Mum confirms before saving | A rushed caretaker may not read it | Ask again when confidence is low |
| Heavy noise, or speech that is not English | Text box always available | Only English is supported | Add and test languages |
| Silence or very long recording | Reject with a clear message; limit length | | |
| Two notes disagree | Show both, newest first | Conflict may go unnoticed | Warn Mum when saving |
| Outdated note | Every answer shows its date | Old advice still appears | Ask Mum to review old notes |
| Corrected text differs from the audio | Mark the note as edited; text is the answer | Voice clip says something older | Ask her to record again |
| Asking for a medicine dose | Only her confirmed protocol | Protocol could be wrong | Require a doctor's plan |
| Trying to trick the model | It can only return note IDs and quotes | Could surface an unrelated note | |
| Caretaker tries to edit | PIN needed | A shared PIN (guessing is limited to five tries) | Real accounts |
| No internet or server down | Saved guide on the phone: emergency steps, situation buttons, Call Mum | No new answers; no voice playback | Offline note search |
| Speech service down | Type instead | No voice | A second provider |
| Every model down or out of quota | Labelled word search; situation buttons and Call Mum | May miss or pick loosely | Paid tier |
| Someone else learns the family code | Code needed to read anything | They can read the whole guide | Accounts, access that expires |
| Double tap on save or ask | Disable while sending; ignore repeats | | |
| Guide nearly empty | Guided start; "not covered" and Call Mum | Mum may skip it | Remind her before she goes out |
| Sound upsets the child | Nothing plays by itself | A tap still plays aloud | Ask Mum whether to hide audio |
| Child hurt and no protocol set | Call Mum and the emergency number | | Require a protocol at setup |
