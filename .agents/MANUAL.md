# Manual

The longer version of README.md, for reading without internet. The newest one is the guide: https://github.com/tknatwork/portable-ai-native-project-folder-template/wiki
What changed in each version: https://github.com/tknatwork/portable-ai-native-project-folder-template/wiki/Version-history

You can also ask your AI.

## Why this folder

- An AI chat forgets. A new chat starts from zero, and so does another AI app or another computer.
- When work is passed on, the reasons get lost: what was decided, what was dropped, and why.
- Here the folder remembers, not the chat. Its pages are plain text, so every person and every AI app that opens the folder can read them.

## Start

1. Unpack the zip, and keep the folder in a fixed place, for example in Documents.
2. Open it in your AI app, so that the AI can save in it:
   - Claude app: click Code at the top (you need no coding). Not Chat or Cowork: there "Hi" starts nothing, and the notes don't save by themselves. Under the text box choose Local, then click the folder button beside it and "Open folder".
   - ChatGPT app: File, New Project, then add this folder.
   - Other apps: see "Which app" below.

   Do not upload it to a chat, or to "Projects" in the Chat part of the Claude app. The AI gets only copies there, and cannot save in this folder.
3. The app may ask if you trust this folder. Then say: Hi
4. You see five short points. Tell your AI in your own words what the project is called and what it's about, your name and team, and who works with you. Any order will do.
5. The AI shows a list. Is it right? Say yes. Something is wrong? Just say what.
6. Say: OK, I understand. That is your yes to the five points. "Tell me more" shows the small print, one topic at a time.

When does what start?

- Before your OK, nothing is saved in the folder.
- After it, your project gets its own folder next to the blank one, with the project's name, and the notes start. You can go on in the same chat. Next time, open that folder. The blank one stays blank, for your next project.
- This computer remembers your name and your OK. For the next project, open the blank folder, say Hi, name the project and say yes.
- Only a Git repository becomes your project as it is, without a second folder.

**You do not have to stay in one chat.** Your work is saved in the folder, not in the chat. Next time, open your project's folder, start a new chat and say: Hi. You hear what is done, what was decided and what comes next.

Do you use GitHub? [Make your own private copy](https://github.com/new?template_owner=tknatwork&template_name=portable-ai-native-project-folder-template&visibility=private) instead of a download. Keep that repository private, because your notes and files are saved in it.

## The plugin, if you want it
The folder works without it. A plugin is a small addition to the AI app on your computer, for Claude Code and Codex. It does two things:
- You open an empty folder and say Hi, and your project starts right there. No copying, no blank folder.
- In a project folder, it looks from outside if the notes really run. If they don't, your AI tells you at once.

In all other folders it stays silent. Take it only from the page where you found this template, never out of a project that somebody sends you: a plugin runs in all your folders.

## What you need

- A Mac, Windows or Linux computer, and an AI app that can open a folder on it. In a browser chat it works only by hand.
- For notes that save themselves: Node, a free program from nodejs.org. Take the version marked LTS (18 or newer works). If it is missing, your AI says so and offers to install it.
- No coding and no payment. Your AI app may need its own account or plan.

## The notes, and how they check themselves

- After each reply the script saves short notes: what was decided and why, what was made, what was dropped and why, what is open and what comes next. Then it reads them back.
- Something could not be saved, for example because another program holds the file? You are told right below the reply. That part waits, and goes in later.
- With every 10th message, after a pause and about every 15 minutes in long work, your AI looks back and adds what is missing.
- The computer stopped in the middle? Say Hi. The notes start again by themselves, and you see what you asked for last.
- You don't want something written down? Say so, like: don't write down the budget
- Notes are short summaries that your AI writes. They can be wrong or leave something out. "review notes" shows them.
- Writing notes uses a little of your AI allowance with each message.

## Finishing, a break, and passing it on

Say in your own words that you stop. Your AI asks: are you finishing your part, or just taking a break? A break needs nothing more. Are you finishing? Then:

1. Say who goes on.
2. Say who should be able to open it:
   - Public: anyone who gets it. The names of your team are shown, and someone else is warned, but may go on. You also choose how the next person goes on: in the same folder, or in a copy. The copy is the suggestion, because the original then stays untouched.
   - Invited: people you name. It asks for the name. A friendly check, not a lock.
   - Private: only the right person, with a password. You get a new password with each zip, and send it separately. This lock is new, and no expert has checked it yet, so do not use it for real secrets.
3. Read the summary. Say "Looks fine to me", or say what to change.
4. You get a zip next to your project folder, and a message to send with it. You send it yourself. The notes are off after that. Something new came up? Your AI asks if it should start them again.

Your folder my-project/owner-only/ stays out of zips for others. Hidden folders of other programs, like .remember or .gcc, stay out too, because they can hold what was said in your chats.

## You got a zip from someone?

1. Scan it with your antivirus, and unpack it. START-HERE.txt in it says the same as this.
2. Open the unpacked folder in your AI app and say: Hi. You hear who it is from and what it's about, and type your name.
3. Read three points, and say: OK, I understand
4. The folder you got stays as it is, as a backup. You work in a copy next to it, with your name. The chat says where it is. Did the sender choose "the same folder"? Then you go on right there, and the zip is your backup.
5. "send it back" makes a zip for the person who sent it.

Is it not meant for you? Then ask the sender. The person before you did not wrap up? You hear what their notes say, and best ask them. Several folders of one project? Ask who has the newest one.

## What you can say at any time

- tell me more: the small print, one topic at a time.
- don't write down …: keeps something out of the notes.
- take out of my notes: WORDS, or put in my notes: WORDS.
- notes off, notes on: pauses or restarts the notes. "notes off for good" ends them in this folder.
- show all notes, then notes checked: shows the notes, and marks them as checked.
- why did we decide …? Your AI looks it up. Every decision has a number and its reason in my-project/SUMMARY.md. You gave no reason? You are asked once, and "skip" is fine.
- make a backup: a zip of everything, only for you.
- pack my project: a zip for someone, while you go on working here.
- add member NAME, remove member NAME: the list of people.
- hand over to NAME: you read one page and say "Looks fine to me". Then there is a copy without a zip, for someone on the same computer or a shared disk.
- tidy up: the folder does it by itself too.

## What is in this folder

- my-project/ is everything that is yours: your work (work/), your files (files/) and the history of your sessions (history/). Open my-project/README.md to see your project so far.
- AGENTS.md holds the rules that an AI app reads first. Leave it here.
- The rest is the template, and it is hidden: .agents/ holds the rules for the AI, a small script, the terms, this manual and the licences. .claude/, .codex/ and .gemini/ let AI apps run the script by themselves. For OpenCode, the script adds one file in .opencode/.
- The script works in this folder and does not use the internet. On a Mac, press Command, Shift and full stop in Finder to see the hidden parts.
- It tidies: older notes move to my-project/history/older/, loose files to my-project/files/inbox/, older versions to my-project/files/older-versions/. Nothing is deleted.

## Which app

- Claude Code (Code tab of the app, or a terminal), OpenCode, and in a terminal Codex, Gemini CLI and GitHub Copilot: notes and tidying run by themselves. They need Node. In Codex, also approve the hooks (type /hooks). In OpenCode, the first start in a new project can take up to a minute, because OpenCode loads a small part of its own then.
- Other apps that can open a folder, such as ChatGPT, Antigravity, Cursor or Hermes: the AI runs the script itself. The app may ask before it does.
- Tried so far: version 2.7 on one Mac in the Claude app (under Code), Claude Code, OpenCode, Codex and Antigravity, and on one Windows 11 computer in the terminal programs of Claude Code and OpenCode, there with a script in place of the AI.
- A local model, for example with Ollama: it runs inside one of the apps above. Small models follow the rules less well, so check my-project/history/sessions/.
- A chat in the browser: attach AGENTS.md and the three pages at the top of my-project/. Ask for "Project notes" at the end of each answer, and save them as a text file in my-project/files/inbox/.
- A cloud session or a container, such as Claude Code on the web: the repository itself is your project, and each new session asks who is typing. There the AI saves the notes and its work in one step, with a commit and a push. A zip is made next to the folder, where it may not be kept.

## If something looks wrong

- Nothing about the folder after "Hi": say "Read AGENTS.md first". Also check that you opened the folder that directly contains README.md and AGENTS.md, not the folder around it.
- "The automatic notes aren't running right now": your AI writes them itself until they work again, and says what to click. Often the app has not been allowed to run the script.
- "Executable not found: node", "command not found" or "needs Node 18 or newer": Node is missing or too old. Install the LTS version and reopen the app. Nothing is lost.
- "Hook reported a problem": the script is reminding the AI to write its notes. Nothing for you to do.
- Proof that notes are kept: after your first reply, a new file with today's date is in my-project/history/sessions/.
- The hidden folders are gone: your project is still complete. Copy AGENTS.md and the hidden folders of a fresh template into this folder.
- The check of the folder is not a virus scan, and the template is not a security tool. It comes as it is, without any guarantee.

## Coming from an older version?

Open a blank copy of this template in your AI app and type: upgrade PATH OF THE OLD FOLDER. It builds a new folder next to the old one, which stays unchanged. Rule files that you changed yourself are kept in it, and you are told where.
