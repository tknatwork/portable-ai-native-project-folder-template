# Sending parts, merging and closing
Nothing in my-project/owner-only/ ever goes into a part. Put the owner's own material there too. If it must never reach an online AI, keep it outside this project altogether.
Give one trusted person a second full copy, without my-project/owner-only/.

Someone continues the whole project
Type "hand over to NAME". The script makes a full copy next to this folder, named like this folder with -copy-N-NAME at the end, with COPIED-FROM.md. N counts the hands the project has gone through. In a Git repository no second folder is made: the folder is marked as copy N, and you commit and push. Did two people get a copy of the same folder? Both copies have the same number. Bring their work together with the merge command, one copy after the other. It leaves out my-project/owner-only/held-back.md and names it. Does NAME become the owner? See "When the owner changes". This folder stays as it is, as history: the copy with the highest number is the current one. Work comes back as a new copy with the next number, not into this folder.

Make a part
1. Run `node .agents/helper.cjs part "NAME"`, with the name of the team or person. It makes an empty part next to this folder: AGENTS.md, README.md, the hidden template folders, an empty my-project/ and PART.md. It has no session notes, no files and nothing of the owner. Never copy the full project and delete.
2. Add my-project/PROJECT.md, my-project/SUMMARY.md and my-project/history/lessons.md. Every part gets the same SUMMARY.md, so all teams share one view.
3. Add only the pieces in my-project/work/ that this team needs, their pages in my-project/history/pieces/, the notes and updates they need, only the my-project/shared/ files those pieces name, and only the files those pieces use.
4. Fill in PART.md. Ask the owner three things: what this person may change, which program they use, and what must stay out. The other person reads "Left out" there and "Keep out" in PROJECT.md. So write them in neutral words, and never promise that nobody will notice. Is "Return by" later than "Out of date after" in SUMMARY.md? Plan a refresh before that date.
5. Search the part for anything under "Keep out". Read every line. Run `node .agents/helper.cjs check` in the part. It names possible keys and passwords. "Not known yet" is normal there, because the notes have not started yet. Check that no .git folder is in it. Delete nothing in .project-state/: it is only the memory of this computer, like that the owner agreed to the terms, and "pack my project" never puts it into a zip.
6. Fresh start check: open an AI tool that sees only the part, with its built-in memory off, and ask what to do first. Fix what it cannot answer.
7. Keep an exact copy of what was sent, outside this folder. Send the part with its hidden folders: look inside the zip. The easy way: tell the person, word for word, what the command of step 1 printed at the end. They open the part's own folder in the app and type there: pack my project, private, for NAME. In this folder the same line would send the whole project.

While a team works
- Something is held back from an update, like a deal with one customer? Write it in my-project/owner-only/held-back.md with the date and the person. The AI of the next owner reads it at the start.
- Ask the person for the name of their first note in my-project/history/sessions/. It proves that notes are being kept.
- A refreshed SUMMARY.md goes to every open part. Send any update that changes that team's work the same day.

Merge a part back
The person types "bring in the part from NAME" here, in the main folder. That is their yes to what NAME did in the pieces that PART.md allows. Never do it from the folder that came back: the notes about it would stay there.
1. A zip opens in a new folder beside the sent copy, with -back at the end of its name. Any other return: save it there yourself. Do not copy it over the full project. Run `node .agents/helper.cjs check` in the return. Is a record not checked, and did it not come as a zip that this person packed? Send it back. First put what it decided, dropped and learned in your Project notes, with the person's name and "not merged yet". Otherwise the project cannot know it.
   - Is it checked? Run `node .agents/helper.cjs merge FOLDER` here, with the folder that came back, or only the person's name. It copies the session notes and filed files that are not here yet, unchanged, and says what it left out and why. It replaces nothing. Must a note stay out, like one that names a held-back deal? Add `--without NAME`, keep that note in my-project/owner-only/, and name it in held-back.md. The command also lists the files that are new or different, for step 2.
   - You approve a piece whose part cannot be merged yet? Write "approved, not merged yet" and what must still change in SUMMARY.md. Copy nothing from the part.
2. Compare three versions of each file on that list: sent, returned, and full project now. Also look for files that were sent and did not come back.
   - New file: read it, then add it.
   - Only the team changed it: accept it if PART.md allows that change and an update mentions it. Otherwise ask: a change that no note or update mentions may come from a session nobody recorded.
   - Only the full project changed it: keep the full project's version.
   - Both changed it: stop. The owner chooses, and an update records why.
   - Missing from the return: never delete it here. A note may have moved to my-project/history/older/, so look for its name there. Otherwise ask.
   - A file listed in .agents/TEMPLATE.md changed: do not merge it. Pass the idea to the template keeper.
   - my-project/README.md, my-project/files/INDEX.md and my-project/history/pieces/: do not merge them. The merge command builds them again from the notes.
   - .project-state/: never merge it. Each copy has its own.
3. Read every update added here since the part was sent. Does the returned work rely on anything that has changed? A file can merge cleanly and still be out of date.
   An update of theirs still says draft? They sent it, so ask the owner for no yes to it. Say in one line what it changes here. It says "approved by NAME"? That is NAME's yes to their own work, not the owner's yes to a price or a promise.
4. Open every document, slide and sheet that came back, and look for speaker notes, comments and hidden sheets.
5. Write the result as an update. The lead refreshes SUMMARY.md, and every open part gets it.

Final handoff of a piece
1. Merge the last return as above. The merge command brings in every note from its history/ folders, and the piece's page is built again from all of them.
2. Move any lesson that helps a different piece to my-project/history/lessons.md.
3. Tell the team it has arrived. Only then do they delete their copy of the part.
The full project now holds every note that was passed on. Full AI chats are not part of it.

Archiving
The script does it. Older notes move to my-project/history/older/ and older file versions to my-project/files/older-versions/, and the pages in my-project/history/pieces/ keep the lasting points. Old updates stay in my-project/updates/. When SUMMARY.md covers one, list it there under "Covered updates".

When the owner changes
- Change the roles in PROJECT.md and write an update. The new owner gets the whole folder. The copy from "hand over to NAME" has everything except my-project/owner-only/held-back.md. Add that file by hand.
- Read my-project/owner-only/held-back.md together. It holds what no update says.

When the template changes
- This project keeps its version. Moving to a new one is the owner's choice, when no parts are out.
- A newer version with the same layout (2.6 or newer): replace only the files listed in .agents/TEMPLATE.md. Type "ready". Write an update.
- From version 2.5.3 or older, which had another layout: replace nothing by hand. Open a blank copy of the new template and run `node .agents/helper.cjs upgrade "OLD FOLDER"`. It builds a new folder next to the old one, and the old one stays as it is.
- A safety fix is the exception. Replace the file at once, and send it to every open part.
