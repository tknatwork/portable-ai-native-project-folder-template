# Portable AI-native Project Folder Template, version 2.7.5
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
- .agents/topics/no-script.md
- .agents/topics/notes-block.md
- .agents/topics/old-sessions.md
- .agents/topics/sharing-explain.md
- .agents/topics/sharing-got-a-zip.md
- .agents/topics/sharing-private.md
- .agents/topics/sharing-words.md
- .agents/topics/someone-before.md
- .agents/topics/take-out.md
- .agents/topics/terms-handing-over.md
- .agents/topics/terms-licence.md
- .agents/topics/terms-limits.md
- .agents/topics/terms-notes.md
- .agents/topics/terms-other-folders.md
- .agents/topics/terms-private.md
- .agents/topics/terms-readers.md
- .agents/topics/terms-sharing.md
- .agents/topics/terms-stopping.md
- .agents/topics/terms-tidying.md
- .agents/topics/tidying.md
- .agents/topics/updates.md
- .agents/topics/wrap-up.md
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
- .agents/words.txt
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

A folder whose name starts with "project-template" or "portable-ai-native-project-folder" is treated as the blank original, unless it is a Git repository or someone has agreed in it. To change the template itself, copy it, give the copy another name, type "no thanks", edit, and rebuild .agents/files.txt.

## Node
The script needs Node 18 or newer. The version marked LTS is the best one. Without Node the folder still works: the AI keeps the notes by the written rules.
For the AI, when "node" is not found, when the script says that Node is too old, or when the person asks you to install or update it:
- Say it once, in plain words: notes and tidying do not run by themselves, nothing is lost, and you keep the notes yourself until it is fixed. Already told in an earlier note? Do not repeat it.
- Give two choices. They do it themselves: nodejs.org, the version marked LTS, install it, then quit and reopen the AI app. Or you do it for them, if this is their own Mac or Windows computer and you can run commands on it.
- Do it only after a clear yes, and say first what will come. You download the installer of the newest LTS version from nodejs.org: nodejs.org/dist/index.json lists the versions, and the files are in nodejs.org/dist/vVERSION/, a .pkg for a Mac and an .msi for Windows. You compare its SHA-256 with the one in SHASUMS256.txt in the same place. Then you open it. The installer's own window appears: the person clicks through it and types the computer's password there if it asks, never in the chat. Their AI app may also ask them to allow the download and the opening. Those answers are theirs.
- Use nothing but nodejs.org, and install no other program for this. The numbers differ, something is blocked, or the person is not sure? Stop, and give the steps for doing it themselves.
- After the install they quit and reopen the AI app. Until then, keep the notes yourself: .agents/topics/no-script.md
- Until Node is there, no zip, copy or tidying can run. Do not offer them. The person asks for one? Say that it needs Node. To take the project along themselves, their computer can zip the whole folder: right-click it. That zip is not for others, because my-project/owner-only/ is in it.
- On Linux, give the steps for their system and do not install. In a cloud session it is not their computer: say nothing. In a browser chat say nothing about Node.
- This way of installing is new in 2.4 and was not tried on every system. Does anything look different from what is said here? Stop, and give the steps.

## Changes
The longer story: https://github.com/tknatwork/portable-ai-native-project-folder-template/wiki/Version-history
- 2.7.5: repairs. In a cloud session, like Claude Code on the web, a pause of some minutes no longer makes the folder ask for your name again and stop the work. A message like "Kabir needs the text" is no longer taken as a name. A wrong name can be corrected before the OK. In a repository, a chat closes only after your answer to "finishing, or a break?". "upgrade" also moves a project over that was made with 2.7.4.
- 2.7.4: repairs. "new zip for NAME" makes the kind of zip that NAME got last, also after a backup, in a new chat and in a part folder. In 2.7.3 it could make a Public zip after a Private or an Invited one. The summary says the kind now. "who had this project?" also shows the zips that you made yourself. After "hand over to NAME", the next person reads who handed over, not who sent an earlier zip. In Codex and other apps that keep commands inside the folder, "hand over to NAME" really makes the copy. In 2.7.3 it could say that all is ready without one. In a renamed blank folder, Codex needs "Looks fine to me" only once. "Meena designs the poster" in the team list is read as the name Meena and what they do. A folder that you got says before your OK that you get a copy of your own, and where. "upgrade" also moves a project over that was made with 2.7.3.
- 2.7.3: there is a plugin now, for those who want it. With it, Hi in an empty folder starts the project right there. It also looks from outside if the notes really run, and your AI tells you when they do not. The folder works just the same without it. Names can be written in every language now. And an AI app that keeps its commands inside the open folder, like Antigravity, asks you to allow the one step that makes a new folder or a zip next to it. And one of the folder's own files is gone? Then it comes back by itself, and your AI tells you.
- 2.7.2: a Private zip opens with a password now. You get a new one with each zip and send it separately. Nobody needs a key, a padlock file or a number any more, and the other person prepares nothing. The next person hears if something was changed since you packed the folder. A project has an ID that stays the same, and "who had this project?" shows who passed it on. "new zip for NAME" makes the last zip once more. What you got from someone is marked read-only on your computer, too.
- 2.7.1: one "Hi" starts and continues everything. You say in your own words what the project is, who you are and who works with you, check one list and say yes. "OK, I understand" accepts five short points. The small print is on small pages, one per topic: "tell me more". This computer remembers your name and your OK, so the next project does not ask again. A folder that you got says first who it is from and what it is about, asks for your name, and stays as it is, as a backup: you work in a copy of your own. Finishing works in any words. Your AI asks if you are finishing or just taking a break, who goes on and who may open it, shows a summary, and makes the zip after "Looks fine to me". For Public you choose if the next person goes on in the same folder or in a copy. The notes check themselves: after each reply they are read back, you are told when something could not be saved, and it goes in later. With every 10th message your AI looks for what is missing. After a restart the notes go on by themselves, and what was cut off is written down. "Don't write down the budget" keeps something out. The long help pages are small ones now, one per task, so your AI reads only what it needs. "upgrade" moves projects made with older versions over. The lines you typed before still work.
- 2.6: sharing in fewer steps, with one number: 1 Public, 2 Invited, 3 Private. The next person unpacks the zip, opens the folder and gets a copy of their own. In a long chat, the AI looks back about every 15 minutes and adds what is missing in the notes. The hidden folder .template/ has the name .agents/ now, and what only this computer needs to remember is in .project-state/. (The lines below use the new names.) Thanks or praise is no approval any more. OpenCode, and GitHub Copilot in a terminal, save the notes by themselves.
- 2.5.3: repairs after a test on a Windows 11 computer. Hidden folders of other programs, like .remember or .gcc, stay out of zips and copies for others. A file that another program holds costs no notes.
- 2.5.2: README.md is short, and the longer text is in .agents/MANUAL.md.
- 2.5: sharing in three kinds: Public, Invited, Private. You see what goes in before each zip, and only your yes makes it. my-project/owner-only/ and your yes to the terms stay out of zips for others. "take out of my notes" and "put in my notes". "send it back".
- 2.4: made for a person who is new to AI tools. Everything of yours is in my-project/, and the template's parts are hidden. The folder tidies itself. Each piece keeps one page with what was decided and what comes next. A new person always works in a copy of their own. Node is checked at the start.
- 2.3: "wind up" ends a session: files and notes are finished, and you see what is saved, the next step and a feedback link. "hand over to NAME" makes a full copy for the next person. It says where it came from and where to start, and the original stays as it is. Setup now ends with these rules. In apps without hooks, the blank template gets its own project folder right after the yes, and notes from older chats can be checked in one go. The blank template tells you where to find a project that you already started. An idea of yours that is not decided gets its own label in the notes. One chat keeps one record. What still waits for your yes is named before a handover, so one check is enough.
- 2.2: setup asks three short questions instead of nine, fills in the rest, and shows what it understood. It starts by itself after you agree. Colours and rights are asked when they matter. In apps without hooks, your yes is recorded before anything else. A new chat on the same computer does not ask for it again, and "notes off" and "notes off for good" work there too. The filter takes out whole phone numbers. The AI looks at a page or picture before it asks for your yes, or says that it could not.
- 2.1: a merge command for returned parts. Notes can be checked in apps without hooks. "I agree" and "no thanks" count only before you have agreed. The check finds changes without a note, missing notes, keys and passwords, and files that steer an AI app. "notes checked" shows if the folder is ready. Notes with other labels are kept. Private words are taken out, not the whole line. Only the session that made a record can add to it. Drafts are saved first and approved after. A changed decision is corrected everywhere at once. Another person on the same computer types "I agree. Name: X". A late summary is mentioned at the start. Sales and business as kinds of work.
- 2.0: notes save themselves in apps with hooks. Terms to accept first. Files sorted by type and date. A check of the folder. Kinds of work in setup. Licence.
- 1.0: first version.

Credit and licences: .agents/LICENSE.md
