# Portable AI-native Project Folder Template, version 2.6
Feedback: https://tally.so/r/peVNzE
These files are the same in every project and every part. Nobody edits them inside a project. Send ideas to the template keeper.
- README.md
- AGENTS.md
- LICENSE-MIT (in a project: .agents/LICENSE-MIT)
- LICENSE-CC-BY-4.0 (in a project: .agents/LICENSE-CC-BY-4.0)
- .claude/CLAUDE.md
- .claude/settings.json
- .codex/hooks.json
- .gemini/settings.json
- .agents/TEMPLATE.md
- .agents/TERMS.md
- .agents/MANUAL.md
- .agents/LICENSE.md
- .agents/CONTEXT.md
- .agents/HOW-TO.md
- .agents/handoff-rules.md
- .agents/blank-piece/CONTEXT.md
- .agents/helper.cjs
- .agents/script.cjs
- .agents/share.cjs
- .agents/open.cjs
- .agents/apps/opencode/project-notes.js
- .agents/SHARING.md
- .agents/package.json
- .agents/files.txt
- .agents/earlier-files.txt
- .agents/OWNER.md (only in the full project)
- .agents/part/PART.md (only in the full project)
- .agents/setup/questionnaire.md (only in the full project)
- .agents/setup/kinds.md (only in the full project)

Everything in my-project/ belongs to the project. The script builds three things there, so do not edit them: my-project/README.md, my-project/files/INDEX.md with its "-earlier" pages, and my-project/history/pieces/. When a folder is passed on, it also writes COPIED-FROM.md in the copy and PASSED-ON.md in the folder that was copied.
The script keeps its own lists in .project-state/. They are different in every copy.

A folder whose name starts with "project-template" or "portable-ai-native-project-folder" is treated as the blank original, unless it is a Git repository or someone has agreed in it. To change the template itself, copy it, give the copy another name, type "No thanks", edit, and rebuild .agents/files.txt.

## Node
The script needs Node 18 or newer, and 24.7 or newer is recommended: Private zips and "make my key" need 24.7. Without Node the folder still works: the AI keeps the notes by the written rules.
For the AI, when "node" is not found, when the script says that Node is too old, or when the person asks you to install or update it:
- Say it once, in plain words: notes and tidying do not run by themselves, nothing is lost, and you keep the notes yourself until it is fixed. Already told in an earlier note? Do not repeat it.
- Give two choices. They do it themselves: nodejs.org, the version marked LTS, install it, then quit and reopen the AI app. Or you do it for them, if this is their own Mac or Windows computer and you can run commands on it.
- Do it only after a clear yes, and say first what will come. You download the installer of the newest LTS version from nodejs.org: nodejs.org/dist/index.json lists the versions, and the files are in nodejs.org/dist/vVERSION/, a .pkg for a Mac and an .msi for Windows. You compare its SHA-256 with the one in SHASUMS256.txt in the same place. Then you open it. The installer's own window appears: the person clicks through it and types the computer's password there if it asks, never in the chat. Their AI app may also ask them to allow the download and the opening. Those answers are theirs.
- Use nothing but nodejs.org, and install no other program for this. The numbers differ, something is blocked, or the person is not sure? Stop, and give the steps for doing it themselves.
- After the install they quit and reopen the AI app. Until then, keep the notes yourself.
- Until Node is there, "pack my project", "make my key", "hand over to NAME" and "tidy up" cannot run. Do not offer them. The person types one? Say that it needs Node. To take the project along themselves, their computer can zip the whole folder: right-click it. That zip is not for others, because my-project/owner-only/ is in it.
- On Linux, give the steps for their system and do not install. In a cloud session it is not their computer: say nothing. In a browser chat say nothing about Node.
- This way of installing is new in 2.4 and was not tried on every system. Does anything look different from what is said here? Stop, and give the steps.

## Changes
- 2.6: sharing goes in fewer steps. After "Done. Wrap it up!" you can pack the project with one number: 1 Public, 2 Invited, 3 Private. Or you close the chat. Public gives you one zip, or an open folder to share as it is. The next person unpacks the zip, opens the folder in an AI app and types "hello", for all three kinds: the project opens in a new folder, as their own copy. In a long chat nothing gets lost: about every 15 minutes, and once more at the end, the AI looks back and adds what is missing in the notes. After the app has shortened a chat, the AI gets its notes back. README.md says when the project, the notes and the look back start. The hidden folder .template/ has the name .agents/ now, so there is one home for all AI apps, and what only this computer needs to remember is next to it, in .project-state/. (The lines below use the new name.) Projects made with 2.4 and 2.5 go on as they are, and "upgrade" moves them over. The AI asks before it files something as approved: thanks or praise is no approval. The terms on the first screen are shorter, the AI shows them as a normal reply, and the new folder asks for nothing that you gave already. Two more apps save the notes by themselves: OpenCode, and GitHub Copilot in a terminal. (In 2.5.3 and before, Copilot refused every step of the AI in this folder.) Where the notes hold two decisions about the same thing, the pages say that the newer one counts.
- 2.5.3: repairs after a test on a Windows 11 computer. Hidden folders of other programs, like .remember or .gcc, can hold what was said in your chats. They stay out of every zip and copy for others now, and the list before your yes names them. To take one along, type it at the end of the line: with .gcc. On Windows, the AI's ordinary PowerShell commands are not refused any more, notes and template files are protected in more spellings, a file that another program holds costs no notes (they wait, and go in by themselves), and notes that Git saved with Windows line ends show on every page again. The list before a zip of the whole project says that pages with things from "Keep out" in PROJECT.md go in, and how to stop that.
- 2.5.2: README.md is short now and goes step by step. The longer text is in .agents/MANUAL.md, for reading without internet. Nothing works differently. .agents/earlier-files.txt holds the codes of the files of 2.5, so that a project made with 2.5 is still known as the template's own.
- 2.5: "Done. Wrap it up!" ends a chat, and "wind up" still works. Sharing in three kinds: "pack my project" asks who the zip is for: Public (anyone), Invited (asks for a name on your list, a reminder and not a lock) or Private (opens only on the computers of the people you choose, nobody types a password). Before each zip for others you see what goes in, and only your yes makes it. my-project/owner-only/ and your yes to the terms stay out of zips for others, and the list warns when a sentence from owner-only stands in another place. New words: "take out of my notes: WORDS" and "put in my notes: WORDS". Each zip has a first page for the person who opens it, and "send it back" returns a project or part to its sender. When a part for this person exists, the script asks which of the two should go out. An opened copy knows its person and its number, and anyone with an open copy can add or take off members. For Private each computer has its own key, in a folder in the home folder. The lock is new, and no security expert has checked it yet. The two licences lie in the blank template as full texts too, and move to .agents/ in a project.
- 2.4: made for a person who is new to AI tools. Everything of yours is in my-project/. The template's parts are hidden, and only README.md and AGENTS.md stay next to your folder. my-project/README.md shows your project so far and updates itself. The folder tidies itself: older notes, old file versions and loose files are moved and never deleted, and each piece keeps one page with what was decided, its own next step and its own open question. "pack my project" makes one zip for another computer or AI app. Start by renaming the folder and typing "hello". Updates are written only when several people work on a project. A part is made with a command. Old folders move over with the upgrade command. A copy for the next person carries a number in its name, copy 1, copy 2 and so on, and says the way the folder has gone. The folder that was copied says where the work went. A new person always works in a copy of their own, and hears first where the person before stopped. Did that person leave a chat open without "wind up"? Then the new person also chooses how to go on. Pages stay short: a page that the script builds keeps its newest part and names the page with the rest, and the script says when a page that people write gets too long. Node is checked at the start: a newer one is recommended in one line, and when it is missing your AI says so and offers to install it. In a cloud session, each session asks who is typing, the AI first looks whether the project was started on another branch, and it commits and pushes the notes after its reply. Files in my-project/owner-only/ are counted in notes, not named. The licence page names the work of others that this template builds on. A Git repository is the project as it is: it starts in place, and it is passed on in place, without a second folder, because Git keeps its earlier states.
- 2.3: "wind up" ends a session: files and notes are finished, and you see what is saved, the next step and a feedback link. "hand over to NAME" makes a full copy for the next person. It says where it came from and where to start, and the original stays as it is. Setup now ends with these rules. In apps without hooks, the blank template gets its own project folder right after the yes, and notes from older chats can be checked in one go. The blank template tells you where to find a project that you already started. An idea of yours that is not decided gets its own label in the notes. One chat keeps one record. What still waits for your yes is named before a handover, so one check is enough.
- 2.2: setup asks three short questions instead of nine, fills in the rest, and shows what it understood. It starts by itself after you agree. Colours and rights are asked when they matter. In apps without hooks, your yes is recorded before anything else. A new chat on the same computer does not ask for it again, and "notes off" and "notes off for good" work there too. The filter takes out whole phone numbers. The AI looks at a page or picture before it asks for your yes, or says that it could not.
- 2.1: a merge command for returned parts. Notes can be checked in apps without hooks. "I agree" and "no thanks" count only before you have agreed. The check finds changes without a note, missing notes, keys and passwords, and files that steer an AI app. "notes checked" shows if the folder is ready. Notes with other labels are kept. Private words are taken out, not the whole line. Only the session that made a record can add to it. Drafts are saved first and approved after. A changed decision is corrected everywhere at once. Another person on the same computer types "I agree. Name: X". A late summary is mentioned at the start. Sales and business as kinds of work.
- 2.0: notes save themselves in apps with hooks. Terms to accept first. Files sorted by type and date. A check of the folder. Kinds of work in setup. Licence.
- 1.0: first version.

Credit and licences: .agents/LICENSE.md
