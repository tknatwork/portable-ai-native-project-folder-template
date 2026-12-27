# Project memory
All of it is in my-project/history/.
- sessions/: one note per chat, DATE-TIME-PERSON-CODE.md. Only that chat adds to it. The newest notes are here.
- older/: older notes. The script moves them here, unchanged, when sessions/ gets full.
- pieces/: one page per piece. The script builds it from every note of that piece: next step, what was decided, dropped, learned and made, and where the newest notes are. Read this page instead of many notes. Never edit it. A long piece keeps its newest points here, and the earlier ones on pages named like it with "-earlier-1" at the end.
- lessons.md: only what helps a different piece. The lead keeps it.

## The Project notes block
Put it at the very end of a reply, with nothing after it. Use only the lines you need, one thing per line. Start with "Project notes" on its own line. The heading and the labels stay in English. The words after them can be in any language.

**Project notes**
- Piece: 02-poster
- Goal: one poster for cafe windows
- Done: second layout, title moved to the top
- Decided: green background, because red looked like a sale (the person said so)
- Suggested: a smaller version for tables (your idea, not decided)
- Idea: maybe a second poster in winter (the person's idea, not decided)
- Dropped: photo of the bottle, too dark in print
- Learned: the printer needs files by Friday
- Next: Asha checks the colours
- Not known: the final size
- Keep file: my-project/files/inbox/label.ai | 02-poster | the approved label from Illustrator
- Keep file: https://example.com/board | 02-poster | the team's design board
- Leave out: my-project/files/inbox/menu.pdf | belongs to another project

A line with another label is kept as a plain note. "Decided" is only what a person decided, so say who. Write the name, not he or she. Did you decide something yourself, or not do what the person wanted? Use "Suggested", and say what they wanted. Example: "Suggested: keep the line about firing. Ben asked to drop it". Goal replaces what was there. Next and Not known belong to the piece named above them, and replace only that piece's. A step is done, or a question answered? Write "Next: nothing" or "Not known: nothing" for that piece. The others are added with the date and time. A reply about two pieces? Write "Piece" twice, each with its own lines below it. To correct or shorten this session's notes, write all of them again under "Project notes, rewritten". You cannot change another session's record. Write what is wrong with it in your own.
"Keep file" moves a file or a whole folder out of my-project/files/inbox/, or copies one from a piece. Its new place is in my-project/files/INDEX.md.
The script may refuse a file or take out a private word. The next message then tells you. Until then, do not promise that a file was kept.
Something confidential stays out of the folder? Write no line that names it.
The person has checked the notes? Write a new block only for something new. It opens the notes again, and the person must check once more.
Nothing worth keeping? Leave the block out.

## The folder tidies itself
The script does this when a chat starts, between messages and at "wind up". It moves things, and it never deletes.
- Many notes: when sessions/ holds more than 12 notes, or they get long, the older ones move to older/. Their points stay on the piece pages.
- Loose files: a file or folder that was saved outside the places named in my-project/README.md moves to my-project/files/inbox/. Ask the person what it is, then file it with "Keep file".
- Old versions: when a file has more than two filed versions, the older ones move to my-project/files/older-versions/. INDEX.md says which one is the latest.
- Long pages: a page that the script builds stays under about 12,000 characters. It keeps the newest part and names the page with the rest, like INDEX-earlier-1.md.
The person types "tidy up" and no "[project notes]" line came with it: run `node .template/helper.cjs tidy`, and say what it prints.

## Winding up a session
The person types "wind up", or says that they stop for now. A chat can be closed or lost, so everything must be in the folder first.
1. Save what is half done in its piece's output/, and call it a draft. An update still says "Status: draft"? Show it in two lines and ask for a yes.
2. This person keeps SUMMARY.md? Correct Status, Open, Next and "Last refreshed" in it.
3. End with a Project notes block. Next and Not known matter most, for each piece that is still open: the next chat, or the next person, starts there. So Next is about the project, never about the notes or the handover.
4. The script shows the closing lines. No script? Run `save CODE` with the block, then `save CODE end`, and show all that it prints.
5. In a Git repository the last notes are written after your reply. In a cloud session the script then asks you to commit and push, and gives you the closing lines to show. Elsewhere, commit once more when the person asks.

## Taking the project to another computer or AI app
The person types "pack my project". The script makes one zip of the whole folder next to it, with the hidden parts. No "[project notes]" line came with it: run `node .template/helper.cjs pack`, and show what it prints. Only the person can ask for it.
In a cloud session, a zip or a copy next to the folder may not be kept. The script says so: help the person to save it where it stays.

## Someone else continues
The person types "hand over to NAME". They read their notes once and type "notes checked", because the notes go along. The script then makes a full copy next to this folder. Its name ends with -copy-1-NAME, -copy-2-NAME and so on: the number says through how many hands the project has gone, so the copy with the highest number is the current one. COPIED-FROM.md in it says which copy it is, the way so far, where to start, and for someone who worked here before, what others did since. This folder stays as it is, as history, and PASSED-ON.md in it says where the work went. Something still stops it? The script names it, and how to solve it. Do that with the person, then they type "notes checked" again.
Work often goes back and forth. Each trip is a new copy with the next number. Nothing is copied back into an older folder.
In a Git repository no second folder is made, here and below: the script marks this folder as the next copy, Git keeps the earlier states, and you commit and push.
Only one team needs only its part? That is a part, not a copy: .template/OWNER.md.

## Someone worked here before and did not sign off
After a "wind up" nothing is asked. It means "I stop for now": the script says where that person stopped, and makes the new person's numbered copy. Say it, and work only in the copy. A folder can also be passed on while the last session is still open. The script then says so first: who worked last, on which piece, the next step in the notes, and which files changed after the last note.
- Say it as it is printed, in the person's language. Suggest asking that person first, and offer the ready message.
- Change no file and write no notes block until the person has typed one of these lines: "go on, ask later", "close as done" or "close as not finished". It is their choice. Each makes their own numbered copy, and the folder they got stays as it was.
- "go on, ask later" touches nothing of the earlier person. Later, in the copy, the person can still type "close as done" or "close as not finished", when they know more.
- A closed note says who closed it, when, and as what. It is never marked as checked by the person who wrote it. Never write that the earlier person confirmed something.
- The same name on another computer is the same person. Nothing is asked then.
No "[project notes]" line came with the message: `who` or `save new` prints the same. After the person has typed one of the lines, run `node .template/helper.cjs takeover later "PERSON"`, `takeover done "PERSON"` or `takeover unfinished "PERSON"`, and do what it prints.
No script at all: look at the newest notes in my-project/history/sessions/ yourself. Is one by another person, with a Status that starts with open, ended or shown? Say the same things, and let the person decide. Write their decision in your own notes, never in the other person's note.

## Taking a note out
The person may take out any words in their own record before a handoff. To take out a whole note, delete everything below its Status line and keep the file, so the next person sees that something was left out. Never delete the file. The check names records that are gone.

## When the app does not run the script by itself
You may still be able to run it. Try it in the terminal: `node .template/helper.cjs check`. Does it answer? Then always use the first way.
"node" is not found, or the script says that Node is too old? Do "Node" in .template/TEMPLATE.md once, then use the third way. No terminal, as in a browser chat? Say nothing about Node.
Only the person can type "I agree", "notes checked", "notes off", "notes on", "pack my project", "hand over to NAME", "go on, ask later", "close as done" or "close as not finished". Never act as if they did.
- `who` says "This is the blank template"? Nothing is saved in it. Right after the yes, run `node .template/helper.cjs copy "PROJECT NAME" "PERSON" "APP"` and do what it prints. No project name yet? Ask for one.
- The command answers: right after the person typed "I agree", or in a later chat after `who` said that they have agreed, and before you change any file, run `node .template/helper.cjs save new "PERSON" "APP"` with an empty input. It records the yes and prints a code for this chat. From then on pipe each block into `save CODE`: one chat, one record. The code is not in the folder, so no other session can change your record. Lost it? Use `save new` again.
  The person types "review notes": run `save CODE review`. They type "hand over to NAME": run `save CODE handover "NAME"`. Do what it prints. The person types "notes checked": run `save CODE checked`, and show what it prints. The record then says that you reported it, so the next person can ask. Never run it for any other reason.
  The person types "notes off", "notes on" or "notes off for good": run `save CODE off`, `save CODE on` or `save CODE off good`. While they are off, save nothing. The person says "no thanks" to the terms: save nothing at all.
- It does not answer, but you can write files: keep one file in my-project/history/sessions/ named DATE-TIME-PERSON.md. Top lines: Person, Started, App, Status, Piece. Add each block under its date and time. Take the time from the computer (the date command), and never guess it. No clock? Ask the person. Change only that file. The person writes the Status line after reading it.
- You cannot write files either: ask the person to copy each block into that file.

## For a chat that has not read these rules
"Write notes for a colleague who cannot see this chat, with these headings: Goal, Done, Decided by me, Suggested by AI and not decided, Tried and dropped with the reason, Next step, Not known. Use only what is in this chat. Write 'not known' instead of guessing. Leave out passwords, personal data, prices from suppliers, other projects and remarks about people."
If the chat is gone, write what you remember by hand. Do not ask an AI to guess.

## Questions about an old session
Look at the piece's page, and at its "-earlier" pages if it has them. Still no answer? Ask in an update. The person whose session it was adds to their notes. If that is not enough, they save a page in my-project/history/extracts/ with only the part that answers the question, and approve every line. The full chat stays on their computer.
