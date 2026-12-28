# Please read before you start
<!-- short -->
PLEASE READ BEFORE YOU START
While you chat, this folder keeps short notes of your work. So the next person, or you in a new chat, can go on where you stopped.
- What is saved: after each message the date, your name, what was decided, made or dropped, and which files changed. Not the full chat.
- Who can read it: everyone you give this folder to. You check the notes before you pass it on.
- Your files: they are sorted inside this folder, and never deleted. A copy or a zip next to it is made only when you ask for one, or when you go on after someone else.
- The internet: the folder does not use it. Your AI app still sends what it reads to its own provider. The notes use a little of your AI allowance.
You can pause the notes at any time: type "notes off". To read all the terms, and how to remove everything, type "show me the terms".
<!-- short -->

## What this folder does by itself, once you agree
- After each of your messages, a small script (.agents/helper.cjs, in a hidden folder) saves short notes in my-project/history/: the date and time, your name, what was decided, made or dropped, and which files changed. Files in my-project/owner-only/ are counted, not named. It does not save the full chat. About every 15 minutes it asks your AI to look back.
- It keeps the folder tidy. Older notes, old file versions and files saved loose are moved into folders inside my-project/, and you are told. It never deletes anything.
- Everyone who receives this folder can read those notes, and the project owner keeps them at the end. You check your notes before each handoff.
- Before a handoff, the check names files that changed without a note, also while notes were off. It does not say who changed them.
- The script works only in this folder and does not use the internet. The exceptions, each only when you type the words: a full copy next to this folder (when you type "hand over to NAME", or when you start in a folder where someone else worked last; no copy is made in a Git repository), a zip or an open folder next to it ("pack my project"), reading a part that came back, and a small folder with the key of this computer in your home folder ("make my key", or a Private zip). Your AI app still sends what it reads to its own provider.
- Writing notes uses a little of your AI allowance with each message. Type "review notes" to read what was saved.


## What to keep out
Never put passwords, personal data, health or money details, or another client's work in this folder. The script takes out words that look like an e-mail address, a phone number, a password or a key, but it cannot recognise everything private. You are responsible for what you hand over.

## What is saved about your agreement
One line in .project-state/agreed.txt: date and time, yes or no, the name you typed, and a short code for this computer and your account on it. The code shows neither name, and it is also in each of your notes, so that two people called Tom stay apart. The script also keeps .project-state/seen.txt, a list of the files in this folder, and .project-state/records.txt, the names of the notes. They let the check find a change or a missing note. For the look back it keeps .project-state/catch-up.json, with the times only, and in a long reply your AI writes its notes into a small file next to it first. Both stay on this computer. Does another program hold a note at the moment? Then the new lines wait in .project-state/waiting.json, go in by themselves, and are not in any zip. Someone who receives the folder is asked again on their own computer. In a cloud session the code belongs to that session, so each new session asks who is typing.

## What the tidying moves
- Notes: when my-project/history/sessions/ holds more than 12 notes, or they get long, the older ones go to my-project/history/older/, unchanged. The page of each piece in my-project/history/pieces/ keeps what was decided, dropped, learned and made.
- Loose files: a file or folder saved at the top of this folder, of my-project/, of my-project/files/ or of my-project/work/ goes to my-project/files/inbox/. A loose file that is already kept with the same content is not kept a second time.
- File versions: when a file has more than two filed versions, the older ones go to my-project/files/older-versions/.
- Long pages: a page that the script builds keeps its newest part, and the earlier part goes to a page next to it with "-earlier" in its name. The script never shortens a page that you or your AI wrote. It only says that the page is too long.
Nothing is deleted, and nothing leaves this folder.

## When you share the project, or take it along
You type "pack my project" and choose one of three kinds of zip:
- Public: anyone who has the zip can open it. Instead of a zip you can also have an open folder.
- Invited: it asks for a name on your list. That is a friendly reminder for others and not a lock. Anyone who guesses a name gets in.
- Private: it opens only on the computers of the people you choose.
Before each zip for others you see a list of what would go in, and no zip is made until you say yes to it. Your notes go along: the list shows the newest lines, and "review notes" shows the rest. The zip holds everything in this folder with its hidden parts. Not in it: my-project/owner-only/ and copies of it, files you left out, your yes to these terms, folders like .git, and hidden folders of other programs, like .gcc, unless you name one. The other person is told that something was kept out. Only "make a backup", a zip for yourself, holds owner-only too. The script also keeps sentences from owner-only out of new notes, unless a file that goes along says the same. It tells you when it left something out. The list warns when such a sentence stands in another place. The script finds the same words, not the same meaning, so look yourself too. To change it, type "take out of my notes: WORDS" or "put in my notes: WORDS". Each zip for others carries your name, the time and a random number, so that the project opens next to your folder when it comes back.
The people you share with are listed in .project-state/members.json. Everyone who has an open copy can read and change that list in their copy. Nothing can be taken back: somebody you take off the list can still open the zips they already have.
The script sends nothing: you send the zip yourself. The other person is asked for their own yes.

## The key for Private zips
One thing lives outside this folder, and only if you type "make my key" or make a Private zip: a folder named .ai-native-project-folder in your home folder. It holds the private key of this computer, the program that opens Private zips, the names and padlocks of people you share with, and where the projects are that you packed. Every program under your account can read it, your AI app too. So the rules tell the AI to stay away from it, and in some apps the script refuses it. Delete that folder, or lose the computer, and zips that were locked for you stay closed for you. Nobody has a second key, the template's author neither.
This lock is new, and no security expert has checked it yet. Do not use it for real secrets, like passwords, contracts or health data.

## When someone else continues
You type "hand over to NAME", read your notes once, and type "notes checked". The copy is a new folder next to this one. Its name ends with -copy-1-NAME, -copy-2-NAME and so on: the number says through how many hands the project has gone. It holds everything in this folder, except your yes, files you left out, my-project/owner-only/held-back.md, folders like .git, and hidden folders of other programs, like .gcc. The page COPIED-FROM.md in it names you, the next person, the date, the way the folder has gone so far and the next step. In this folder the script adds one line to PASSED-ON.md, so that anyone who opens it later sees where the work went. The script sends nothing: you give the copy to that person yourself. The next person is asked for their own yes.

## When you go on after someone else
Did you open a Public, an Invited or a Private zip? Then the new folder is your own numbered copy, and you go on in it. Did they type "hand over to NAME"? Then the copy was made for you, and you work in it. Did they wrap up their chat? That means "I stop for now". You are asked nothing: you hear where they stopped, and the script makes your own numbered copy next to this folder. In a Git repository it marks the folder as the next copy instead. Did they leave their chat open, with neither of the two? You are told first, with what their notes say about the last piece of work and the next step. Best ask them. You choose: "go on, ask later", "close as done" or "close as not finished". Each makes your own numbered copy next to this folder, and the folder you got stays as it was. A note that you close says that you closed it, when, and as what. It never says that the other person checked it.

## Other folders the script makes, only when asked
In the blank template, "I agree. Project: NAME" makes your project's folder next to it. For an owner, the commands "part" and "upgrade" make a new folder next to this one. In a part, also one that came back, your yes to these terms counts too, on this computer only. In OpenCode, the script also puts one file of this template into your project, .opencode/plugins/project-notes.js, so that the app can start the script. It never replaces a file there. None of them changes anything else outside this folder.

## The feedback link
When you wrap up a chat, the script shows a link to a form of the template's author. It is only shown. Nothing is sent unless you open it and fill it in. Leave out names and private details there too.

## What this does not replace
- Your AI app may ask whether you trust this folder, or want to allow a step. That question is separate. Read it, and decide for yourself. Codex also asks you to review the hooks.
- The check shown with these terms says what was compared. It cannot promise that a folder is safe, and it is not a virus scan. Scan a folder you received with your antivirus, and compare the list code with the page where you got the template.
- In a Git repository no copy is made when the folder is passed on. The folder goes on as it is, and Git keeps the earlier states. The script only reads in .git: the last commit and the names of the branches. It never runs Git. The next person gets the whole repository, also what a copy would leave out. Your notes and files are part of the repository, so keep it private.
- In a Git repository whose project is still blank, your yes is held for a moment: the AI first looks whether the project was already started on another branch, and asks you if it finds one.
- In a cloud session or a container, a copy or a zip next to the folder may not be kept, and notes written after the AI's last reply are not in a Git commit yet. In a cloud session of Claude Code the script asks the AI to commit and push them after the reply. Elsewhere it says so when it matters, and saving them is up to you.
- The template comes as it is, without any guarantee. Keep your own backup.

## How to stop
- Pause for this session: type "notes off".
- Turn it off for you in this folder: type "notes off for good". To turn it on again: "I agree. Name: YOUR NAME".
- Remove it from this folder: delete AGENTS.md and the hidden folders .agents, .claude, .codex and .gemini, and in .opencode/plugins/ the file project-notes.js, if it is there. On a Mac, press Command, Shift and full stop in Finder to see names that start with a dot. Everything in my-project/ stays. Outside this folder there is only the key folder, if you made a key: see "The key for Private zips".

## Licence
The template may be used, changed and shared, also for paid work, with credit. See .agents/LICENSE.md. What you make with it is yours.
