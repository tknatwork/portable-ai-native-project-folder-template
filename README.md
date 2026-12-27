# Portable AI-native Project Folder Template

One folder for one project. You open it in your AI app and work as usual. The folder keeps your work, your files and short notes of every chat. A new chat, another AI app, another computer or another person can then go on where you stopped, and nobody has to explain everything again.

**[Download the folder (zip)](https://github.com/tknatwork/portable-ai-native-project-folder-template/releases/latest/download/portable-ai-native-project-folder.zip)** · [Full guide](https://github.com/tknatwork/portable-ai-native-project-folder-template/wiki) · [Feedback form](https://tally.so/r/peVNzE)

Free to use, change and share, with credit. By Tushar Kant Naik, https://tusharkantnaik.com

> **Status:** version 2.4 is being finished. The folder's files and the download arrive here when it is published. Until then this page shows what is coming.

## Why this folder

- An AI chat forgets. A new chat starts from zero, and so does another AI app or another computer.
- When work is passed on, the reasons get lost: what was decided, what was dropped, and why.
- Here the folder remembers, not the chat. Its pages are plain text, so every person and every AI app that opens the folder can read them.

## Start in three steps

1. Unpack the zip, and give the folder the name of your project.
2. Open this folder in your AI app. "Which app" below says how.
3. Type: hello

The AI shows the terms and asks three short questions. After that you just work. Before you close a chat, type: wind up

You did not rename the folder? Then it stays a blank original. After you agree, it makes a copy with your project's name next to itself, and you open that copy from then on. One exception: a folder that is a Git repository becomes your project as it is, whatever its name, because a copy next to it would be outside the repository.

Do you use GitHub? [Make your own private copy](https://github.com/new?template_owner=tknatwork&template_name=portable-ai-native-project-folder-template&visibility=private) instead of a download. Keep that repository private, because your notes and files are saved in it.

## What you need

- A Mac or Linux computer, and an AI app that can open a folder on it. Windows has not been tried with this version yet. In a browser chat it works only by hand.
- For notes that save themselves: Node, a free program from nodejs.org. Take the version marked LTS (18 or newer works). Your AI tells you if it is missing.
- No coding, and no account or payment for the template. Your AI app may need its own account or plan.

## Good to know before you start

- Your AI app still sends what it reads to its own provider, as in any chat. The folder does not change that.
- The notes are short summaries that your AI writes. They can be wrong or leave something out. Type "review notes" to read them.
- Everyone who gets the folder can read the notes. Keep passwords, personal data, health or money details and other clients' work out of it.
- Writing notes uses a little of your AI allowance with each message.
- The check of the folder is not a virus scan, and the template is not a security tool.
- It comes as it is, without any guarantee. Keep your own backup.
- You see the terms before anything else, and no notes are saved before you agree. The full terms: .template/TERMS.md

## What is in this folder

- my-project/ is everything that is yours: your work, your files and the history of your sessions. Open my-project/README.md to see your project so far.
- AGENTS.md holds the rules that an AI app reads first. It must stay here under this name. Leave it as it is.
- COPIED-FROM.md or PASSED-ON.md appear only when the folder was passed on. They say which copy this is, and where the work went.

The rest is the template, and it is hidden so that you see only what is yours:

- .template/ holds the rules for the AI, a small script (helper.cjs starts script.cjs), the terms and the licence.
- .claude/, .codex/ and .gemini/ hold settings that let three AI apps run the script by themselves.

The script saves the notes, sorts files and tidies up. It works only in this folder and does not use the internet. To see the hidden parts on a Mac, press Command, Shift and full stop in Finder. Windows shows them as normal folders with a dot in front. Ask your AI "show me the terms" to read what the script does and how to remove it.

Where is what?

- Your work: my-project/work/
- Your files: my-project/files/
- The history of your sessions: my-project/history/
- The template: AGENTS.md and the hidden folders

## What you can type at any time

- wind up: before you close a chat. The AI finishes files and notes, and you see what is saved and what comes next.
- pack my project: makes one zip of the whole folder, for another computer or another AI app.
- hand over to NAME: someone else continues. That person gets a full copy, and your folder stays as it is.
- tidy up: tidies now. The folder also does this by itself.
- go on, ask later, or close as done, or close as not finished: only when the folder asks you. See "You got this folder from someone else?" below.
- notes off, notes on: pauses or restarts the notes in this session.
- review notes: shows your notes that you have not checked yet.
- notes checked: marks them as checked, and shows if the folder is ready to hand over.
- notes off for good: turns the notes off in this folder.

## The folder looks after itself

- After each message, short notes are saved in my-project/history/. The full chat is not saved.
- When there are many notes, the older ones move to my-project/history/older/. What was decided stays on one page per piece of work.
- A file that you save loose in the folder moves to my-project/files/inbox/, and the AI asks you what it is.
- When a file has several versions, the list in my-project/files/INDEX.md says which one is the latest. Older versions move to my-project/files/older-versions/.
- Pages stay short, because some AI apps cut long ones off. A page that the folder builds keeps its newest part and names the page with the rest. A page that you or your AI write gets too long? Your AI tells you and offers to shorten it.
- Nothing is ever deleted. You are told in one line what was moved.

## Which app

- Claude Code (the Code tab of the desktop app, or a terminal), Codex in a terminal, Gemini CLI: notes and tidying run by themselves. They need Node (see "What you need"). Install it, then quit and reopen your AI app. The app first asks if you trust the folder. In Codex, also approve the hooks (type /hooks).
- ChatGPT desktop app, Antigravity, Cursor, Copilot, OpenCode, Hermes and other apps that can open a folder: open this folder as the project or workspace. The AI reads AGENTS.md and saves the notes itself. In ChatGPT: File, New Project, add this folder. In Antigravity: New Conversation, "No Project", "New Project", "Add Folder". Only attaching the folder to a chat is not enough. The app may ask if you trust the folder, or before the AI runs the script. Read the question, and decide for yourself.
- A local model, for example with Ollama: it runs inside one of the apps above. Small models follow the rules less well, so look at my-project/history/sessions/ after your first message.
- A chat in the browser: attach AGENTS.md and the three pages at the top of my-project/. Ask for "Project notes" at the end of each answer, and save them as a text file in my-project/files/inbox/.
- Linux: everything works as on a Mac. Capital and small letters count in names, so leave them as they are. In a terminal, unpack a zip into a folder of its own: unzip NAME.zip -d NAME
- A cloud session or a container, for example a Git repository opened in Claude Code on the web: the repository itself is your project, and each new session asks who is typing. Each session works on its own branch. So after your yes, the AI first looks whether the project was already started on another branch, and "wind up" names the branch that holds your work. The notes are written after the AI's reply, and in Claude Code on the web the AI then commits and pushes them. The script runs by itself only in a session with exactly one repository. A zip is made next to the folder, where it may not be kept.

## If something looks wrong

- No terms appear after "hello": say "Read AGENTS.md first". Also check that you opened the folder that directly contains this page, not the folder around it.
- "Executable not found: node" or "command not found": Node is missing. Install it and reopen the app. Until then the AI keeps the notes itself.
- "This project folder needs Node 18 or newer": your Node is too old. Install the LTS version and reopen the app. Nothing is lost.
- You want proof that notes are kept: after your first message, a new file with today's date is in my-project/history/sessions/.
- "Hook reported a problem": the script is reminding the AI to write its notes, or in a cloud session to commit them. You do not need to do anything.
- Your old text is still in the box after the terms appear: clear it before you type "I agree".
- The hidden folders are gone, for example after a copy: your project is still complete. Take a fresh template, and copy its AGENTS.md and its hidden folders into this folder.

## You got this folder from someone else?

- Scan it with your antivirus before you open it in an AI app.
- When you type "hello", the terms come with a short check of the folder and a list code. Compare that code with the page where the template came from.
- Is it a copy that was made for you? Its name ends with copy-1, copy-2 and so on, with your name. The page COPIED-FROM.md next to this one says which copy it is, who made it, the way the folder has gone so far and where to start. Did you work on this project before? It also says what the others did since.
- Did the person before you type "wind up"? That means "I stop for now". You are asked nothing: you hear in one line where they stopped, and you get your own numbered copy to work in. The folder you got stays as it was.
- Is it your own project, on another computer? Agree with the same name as before. Then you are known, and you go on in the same folder.
- Did the person before you leave their chat open, with neither "wind up" nor "hand over to NAME"? That is normal when work goes back and forth. Your AI tells you first what they worked on last and what their notes say comes next. Best ask them. Then you choose: type "go on, ask later", "close as done" or "close as not finished". Each gives you your own numbered copy to work in, and the folder you got stays as it was.
- Is the folder a Git repository? Then no second folder is made when it is passed on. The folder goes on as it is, Git keeps its earlier states, and COPIED-FROM.md still counts the hands as copy 1, copy 2 and so on. You commit and push, and the next person opens the repository. Keep it private: your notes and files are in it.
- Several folders of one project? The copy with the highest number is the current one. The older folders are history: zip them and put them away if you like. Each says in PASSED-ON.md where the work went. A folder that was copied by hand, without "hand over to NAME", cannot know that it was passed on.

## Coming from version 2.3?

Your old project keeps working as it is. To move it to this layout, open a blank copy of this template in your AI app and type: upgrade PATH OF THE OLD FOLDER. It builds a new folder next to the old one and changes nothing in the old one. Rule files of the old version that you changed yourself are kept in it, and you are told where.

## Questions, problems and ideas

- Full guide and feedback form, no account needed: the links at the top.
- [Report a problem](https://github.com/tknatwork/portable-ai-native-project-folder-template/wiki/Report-a-problem), with a GitHub account. That page is public, so leave out private details.

## Licence and credit

By Tushar Kant Naik, https://tusharkantnaik.com. Text: CC BY 4.0. Script: MIT. You may use, change and share it, also for paid work, with the credit line in .template/LICENSE.md. What you make with it is yours.

Built on the work of others: the [Interpretable Context Methodology](https://github.com/RinDig/Interpretable-Context-Methodology) by Jake Van Clief and David McDermott (folder structure, MIT), the [Git Context Controller](https://github.com/ImprintLab/git-context-controller) by Junde Wu and co-authors (notes in layers and their archive, MIT), and the paper [Nested Learning](https://arxiv.org/abs/2512.24695) by Behrouz, Razaviyayn, Zhong and Mirrokni (the idea of short, medium and long memory). They did not take part in this template and do not endorse it. Details: .template/LICENSE.md and the [credits page](https://github.com/tknatwork/portable-ai-native-project-folder-template/wiki/Credits-and-licences) of the guide.
