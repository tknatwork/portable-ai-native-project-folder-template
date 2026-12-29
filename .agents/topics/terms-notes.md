# Notes, and what is saved about your OK

**What this folder does by itself, once you said OK**
- After each reply, a small script (.agents/helper.cjs, in a hidden folder) saves short notes in my-project/history/: the date and time, your name, what was decided, made or dropped, and which files changed. Files in my-project/owner-only/ are counted, not named. It does not save the full chat.
- About every 15 minutes it asks your AI to look back.
- The notes check themselves. After each reply the script reads back what it wrote. Something could not be written? You are told right below the reply, and that part goes in later. Every 10th message it checks the notes once more. You hear about it only when something was missing.
- It keeps the folder tidy: see "How files are sorted". It never deletes anything of yours.
- Before a handoff, the check names files that changed without a note, also while notes were off. It does not say who changed them.
- After the wrap-up the notes and the check are off. They start again only when you say so.
- The script works only in this folder and does not use the internet. The exceptions are on the pages "Passing the project on", "Private zips", "When someone else goes on" and "Other folders". Your AI app still sends what it reads to its own provider.
- Writing notes uses a little of your AI allowance with each message. Say "review notes" to read what was saved.
- You do not want something written down? Say so, for example: don't write down the budget. To take something out later, say: take out of my notes: WORDS

**What is saved about your OK**
- In this folder, one line in .project-state/agreed.txt: date and time, yes or no, the name you gave, the words you typed, and a short code for this computer and your account on it. The code shows neither name, and it is also in each of your notes, so that two people called Tom stay apart.
- On this computer, one small file in the folder .ai-native-project-folder in your home folder: your name, your team, the date, and which terms you said OK to. So the next project does not ask you again. New terms are shown to you again. You can delete that file at any time. In a cloud session it is not kept.
- Someone who receives the folder is asked on their own computer. In a cloud session the code belongs to that session, so each new session asks who is typing.
- Before your OK, your project's name, your name and your team wait in the computer's folder for temporary files, until you say yes to them. They are deleted after your yes, or with your next message if it is something else.

**What stays on this computer, in .project-state/**
- seen.txt, a list of the files in this folder, and records.txt, the names of the notes. They let the check find a change or a missing note.
- catch-up.json and watch.json: times and counts for the look back and the check. In a long reply your AI writes its notes into a small file next to them first.
- last.json: your last message, until its notes are saved. Then it is deleted. So nothing is lost when the computer stops in the middle. Passwords are taken out first, and nothing is kept there while notes are off.
- waiting.json: new lines, when another program holds a note at the moment. They go in by themselves.
- None of these is in any zip or copy for others.
