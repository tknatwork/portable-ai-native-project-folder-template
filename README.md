# Portable AI-native Project Folder Template

One folder for one project. You open it in your AI app and work as usual. The folder keeps your work, your files and short notes of every chat. A new chat, another AI app, another computer or another person can then go on where you stopped, and nobody has to explain everything again.

**[Download the folder (zip)](https://github.com/tknatwork/portable-ai-native-project-folder-template/releases/latest/download/portable-ai-native-project-folder.zip)** · [Full guide](https://github.com/tknatwork/portable-ai-native-project-folder-template/wiki) · [Feedback form](https://tally.so/r/peVNzE)

Free to use, change and share, with credit. By Tushar Kant Naik, https://tusharkantnaik.com

## Why this folder

- An AI chat forgets. A new chat starts from zero, and so does another AI app or another computer.
- When work is passed on, the reasons get lost: what was decided, what was dropped, and why.
- Here the folder remembers, not the chat. Its pages are plain text, so every person and every AI app that opens the folder can read them.

## Start in three steps

1. Unpack the zip, and give the folder the name of your project. Keep it in a fixed place, for example in Documents.
2. Open this folder in your AI app, so that the AI can save in it:
   - Claude app: click Code at the top (you need no coding). Under the text box choose Local, then click the folder button beside it and "Open folder".
   - ChatGPT app: File, New Project, then add this folder.
   - Other apps: see "Which app" below.

   Do not upload it to a chat, or to "Projects" in the Chat part of the Claude app. The AI gets only copies there, and cannot save in this folder.
3. The app may ask if you trust this folder. Then type: hello

The AI shows the terms and asks three short questions. After that you just work. Before you close a chat, type: Done. Wrap it up!

**You do not have to stay in one chat.** Your work is saved in the folder, not in the chat. Next time, open the same folder, start a new chat and type: hello

You did not rename the folder? After you agree, it makes a copy with your project's name next to itself, and you open that copy from then on. Only a Git repository becomes your project as it is.

Do you use GitHub? [Make your own private copy](https://github.com/new?template_owner=tknatwork&template_name=portable-ai-native-project-folder-template&visibility=private) instead of a download. Keep that repository private, because your notes and files are saved in it.

## What you need

- A Mac or Linux computer, and an AI app that can open a folder on it. Windows has not been tried with this version yet. In a browser chat it works only by hand.
- For notes that save themselves: Node, a free program from nodejs.org. Take the version marked LTS (18 or newer works). If it is missing, your AI says so and offers to install it.
- No coding, and no account or payment for the template. Your AI app may need its own account or plan.

## Good to know before you start

- Your AI app still sends what it reads to its own provider, as in any chat. The folder does not change that.
- The notes are short summaries that your AI writes. They can be wrong or leave something out. Type "review notes" to read them.
- Everyone who gets the folder can read the notes. Keep passwords, personal data, health or money details and other clients' work out of it.
- Writing notes uses a little of your AI allowance with each message.
- The check of the folder is not a virus scan, and the template is not a security tool.
- It comes as it is, without any guarantee. Keep your own backup: type "make a backup".
- You see the terms before anything else, and no notes are saved before you agree. The full terms: .template/TERMS.md

## What is in this folder

- my-project/ is everything that is yours: your work (work/), your files (files/) and the history of your sessions (history/). Open my-project/README.md to see your project so far.
- AGENTS.md holds the rules that an AI app reads first. Leave it here.
- COPIED-FROM.md or PASSED-ON.md appear only when the folder was passed on. They say which copy this is, and where the work went.

The rest is the template, and it is hidden so that you see only what is yours:

- .template/ holds the rules for the AI, a small script (helper.cjs starts script.cjs, share.cjs makes the zips), the terms and the licences (in a new folder their full texts still lie next to this page).
- .claude/, .codex/ and .gemini/ hold settings that let three AI apps run the script by themselves.

The script saves the notes, sorts files and tidies up. It works in this folder and does not use the internet. On a Mac, press Command, Shift and full stop in Finder to see the hidden parts. Ask your AI "show me the terms" to read what the script does and how to remove it.

## What you can type at any time

- Done. Wrap it up! (or: wind up): before you close a chat. The AI finishes files and notes, and you see what is saved and what comes next.
- pack my project: makes a zip to share, or to take along. See "Share it" below.
- hand over to NAME: someone else continues. They get a full copy, and your folder stays.
- tidy up: the folder does it by itself too.
- take out of my notes: WORDS, or put in my notes: WORDS.
- notes off, notes on: pauses or restarts the notes. "notes off for good" ends them in this folder.
- review notes: shows the notes, first those you have not checked yet.
- notes checked: marks them as checked, and says if the folder is ready.

## Share it: Public, Invited or Private

Type: pack my project. You choose who the zip is for:

- Public: anyone who has the zip can open it.
- Invited: it asks for a name on your list. A friendly reminder, not a lock.
- Private: it opens only on the computers of the people you choose. Nobody types a password. Each of them first sends you a small file. This lock is new, and no security expert has checked it yet, so do not use it for real secrets. It needs Node 24.7 or newer.

You see what goes in, and only your yes makes the zip. You send it yourself. Your folder my-project/owner-only/ stays out. Change your list with: add member NAME, or remove member NAME.

You got such a zip? Unpack it and open START-HERE.txt in it. To return your copy later, type: send it back

## The folder looks after itself

- After each message, short notes are saved in my-project/history/. The full chat is not saved.
- When there are many notes, the older ones move to my-project/history/older/. What was decided stays on one page per piece of work.
- A file that you save loose in the folder moves to my-project/files/inbox/, and the AI asks you what it is.
- my-project/files/INDEX.md says which version of a file is the latest. Older ones move to my-project/files/older-versions/.
- Tidying never deletes anything. One line tells you what was moved.

## Which app

- Claude Code (the Code tab of the desktop app, or a terminal), Codex in a terminal, Gemini CLI: notes and tidying run by themselves. They need Node. In Codex, also approve the hooks (type /hooks).
- ChatGPT desktop app, Antigravity, Cursor, Copilot, OpenCode, Hermes and other apps that can open a folder: open this folder as the project or workspace. The AI reads AGENTS.md and saves the notes itself. In Antigravity: New Conversation, "No Project", "New Project", "Add Folder". The app may ask before the AI runs the script. Decide for yourself.
- A local model, for example with Ollama: it runs inside one of the apps above. Small models follow the rules less well, so look at my-project/history/sessions/ after your first message.
- A chat in the browser: attach AGENTS.md and the three pages at the top of my-project/. Ask for "Project notes" at the end of each answer, and save them as a text file in my-project/files/inbox/.
- Linux: everything works as on a Mac. In a terminal, unpack a zip into a folder of its own: unzip NAME.zip -d NAME
- A cloud session or a container, for example a Git repository opened in Claude Code on the web: the repository itself is your project, and each new session asks who is typing. Each session works on its own branch. So after your yes, the AI first looks whether the project was already started on another branch, and the closing lines name the branch that holds your work. In Claude Code on the web the AI commits and pushes the notes after its reply. The script runs by itself only in a session with exactly one repository. A zip is made next to the folder, where it may not be kept.

## If something looks wrong

- No terms appear after "hello": say "Read AGENTS.md first". Also check that you opened the folder that directly contains this page, not the folder around it.
- "Executable not found: node", "command not found" or "needs Node 18 or newer": Node is missing or too old. Install the LTS version and reopen the app. Until then the AI keeps the notes itself, and nothing is lost.
- Proof that notes are kept: after your first message, a new file with today's date is in my-project/history/sessions/.
- "Hook reported a problem": the script is reminding the AI to write its notes, or in a cloud session to commit them. Nothing for you to do.
- The hidden folders are gone: your project is still complete. Copy AGENTS.md and the hidden folders of a fresh template into this folder.

## You got this folder from someone else?

- Scan it with your antivirus before you open it in an AI app.
- When you type "hello", the terms come with a short check of the folder and a list code. Compare that code with the page where the template came from.
- Is it a copy that was made for you? Its name ends with copy-1, copy-2 and so on, with your name. COPIED-FROM.md says who made it and where to start. Did you work on this project before? It also says what the others did since.
- Did the person before you wrap up their chat? That means "I stop for now". You are asked nothing: you hear in one line where they stopped, and you get your own numbered copy to work in.
- Your own project, on another computer? Agree with the same name as before, and go on in the same folder.
- Did the person before you leave their chat open? That is normal when work goes back and forth. Your AI tells you first what they worked on last and what their notes say comes next. Best ask them. Then you choose: type "go on, ask later", "close as done" or "close as not finished". Each gives you your own numbered copy to work in.
- Is the folder a Git repository? Then it is passed on without a second folder. Git keeps its earlier states, and COPIED-FROM.md counts the copies. You commit and push, and the next person opens the repository.
- Several folders of one project? The one with the highest number is the current one.

## Coming from an older version?

To move your old project to this version, open a blank copy of this template in your AI app and type: upgrade PATH OF THE OLD FOLDER. It builds a new folder next to the old one, which stays unchanged. Rule files of the old version that you changed yourself are kept in it, and you are told where.

## Questions, problems and ideas

- Guide and feedback form, no account needed: the links at the top.
- [Report a problem](https://github.com/tknatwork/portable-ai-native-project-folder-template/wiki/Report-a-problem), with a GitHub account. That page is public, so leave out private details.

## Licence and credit

By Tushar Kant Naik, https://tusharkantnaik.com. Text: CC BY 4.0. Script: MIT. You may use, change and share it, also for paid work, with the credit line in .template/LICENSE.md. What you make with it is yours.

Built on the work of others: the Interpretable Context Methodology by Jake Van Clief and David McDermott (folder structure, MIT), the Git Context Controller by Junde Wu and co-authors (notes in layers and their archive) and the paper Nested Learning by Ali Behrouz and co-authors (short, medium and long memory). They took no part in this template and do not endorse it. Details: .template/LICENSE.md.
