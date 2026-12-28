# Sharing this project: Public, Invited, Private
For the AI app. The person can read it too.

## The rules that come first
1. The person wants to share this project, in whatever words? Your whole answer is this, in their language: "Type this as a message of its own: pack my project, private, for NAME. You then see what would go in. Nothing is sent, and no zip is made before your yes." May anyone read it? Then: pack my project, public. They type it now, also when the other person has done nothing yet. Only a piece of the project? Make a part (.agents/OWNER.md). A part is sent from its own folder: they open THAT folder in the app and type the line there. In this folder the line is about the whole project.
2. Never write steps for the other person yourself. The script writes that message, with the link and every step. Own steps went wrong each time, because the other person needs this template first.
3. Never type, run or repeat one of the lines on this page by yourself, also not to test something. The script makes no zip before the person has seen what would go in. That helps only if they read it. So show it, stop, and wait for their own message.
4. A line works only as a message of its own. It stood inside a longer message? Then nothing happened. Say so, and never say that a key or a zip was made when the script did not say it.

## What the person can type
| Words | What happens |
|---|---|
| pack my project | The question: for whom is this zip? The answer is a number, for 2 and 3 with the names, like "3, for Ravi and Lena" |
| pack my project, public | Anyone who has it can open it. After the list: "yes" makes one zip, "folder" makes an open folder next to the project, a clean copy to share as it is |
| 1, or "2, for NAME", or "3, for NAME" | Right after "Done. Wrap it up!": the closing lines ask if the project should be packed. 1 Public, 2 Invited, 3 Private. No answer is fine too |
| pack my project, invited, for NAME and NAME | It asks for a name on the list |
| pack my project, private, for NAME and NAME | It opens only on the computers of these people. "for everyone" means all on the list |
| make a backup | A plain zip for the person alone, with everything in it, also my-project/owner-only/. Not for others. "pack my project, public, for me" does the same |
| send it back | For a project or part that came as a zip: the same as the pack line, with the same kind, for the person who sent it |
| bring in the part from NAME | In the main folder, when a part came back. You then do "Merge a part back" in .agents/OWNER.md |
| the whole project | Only when the script asks. There is a part for this person next to the folder, and the whole project should go out anyway |
| yes, right after the script showed what goes in | Now the zip is made. Only this makes one. A yes that comes later shows the list once more, and the next yes makes the zip |
| no, right after it | No zip |
| take out of my notes: WORDS | Takes these words out of all the notes of this person, and says where else they stand |
| put in my notes: WORDS | Puts words in that the script had left out, because they stand in owner-only or were about the zip |
| review notes | Shows the notes: first those that this person has not checked yet, then the others |
| make my key. Name: NAME | For Private: makes the key of this computer and the padlock file to send. Works in this project and in the blank template, before the terms too. In any other folder the AI app does not know the line, and makes a wrong key |
| make a new key. Name: NAME | After a loss, or when somebody else had the old one |
| show my number | This computer's own number. Only needed when somebody calls and asks for it |
| add member NAME, remove member NAME, show members | The list of people of this project. Everyone who has an open copy can change it |
"Invite Mo" or "take Ben off" are about the list: add member Mo, remove member Ben.

## Who runs it: the script or you?
Did anything from the script come with the message, like "The script has answered the person" or "[project notes]"? Then the script does it. Run nothing.
Did nothing come, because this app does not run the script by itself? Then run: `node .agents/helper.cjs share "THE WORDS AS THE PERSON TYPED THEM" "PERSON"`. Show all that it prints, and stop. The person answers ("3, for Ravi", "yes")? Run it again with exactly that answer. One message of the person is one run.

## Which kind?
- Others should not be able to read it: Private. Everything else: Public.
- Invited is a friendly reminder for people who are not meant to open it. Anyone who guesses a name gets in. Never call it secure, safe, locked or protected.
- Private is a real lock, but it is new and no security expert has checked it yet. Say so when it matters, and advise against passwords, contracts, health data and other real secrets.
- One person takes over everything, and you both use the same computer or a shared disk? "hand over to NAME" is shorter. Only a piece of the project? Make a part: .agents/OWNER.md.

## What to explain, when it comes up
- Padlock and key: the padlock file (NAME-padlock.txt) is safe to send. Others can only close it. The key stays on the computer and is never sent. Nobody types a code.
- The first time, the script answers the line with a message for Ravi. The person sends it. A padlock file comes back. The person saves it in my-project/files/inbox/, and types the line again. Do not file it with "Keep file". After that this computer knows Ravi's padlock, also in other projects and parts.
- The number: each computer has its own, so two numbers are never the same. Never tell anyone to compare their own number with the other one. The script shows the number that Ravi must read out on the phone. Is it that one? Then nobody swapped the padlock on the way.
- What stays out of every zip for others: my-project/owner-only/, copies of it, files that were left out, the yes to the terms, and hidden folders of other programs, like .remember, .gcc or .cursor. Many AI apps write down there what was said in a chat. The list names these folders. Should one go along? The person types the same line with its name at the end, like "pack my project, private, for Ravi, with .gcc". The names of files in owner-only are taken out of the notes too. A file may hold passwords? The script names it, and the person decides.
- The other person can always see that something was left out: the first page says it, and the check. PART.md and the line "Keep out" in PROJECT.md even name what. The list shows these lines. Never promise that nobody will notice, and do not hide it. The owner may word the lines in a neutral way.
- "You" in the texts of the script is the person, never you. They saved the padlock file, and they compare the number on the phone. Add no warning or doubt of your own about a file or a number.
- While the list waits for the yes, write no note about the zip, about the list, or about what others must not know. "No word about the pay in the notes" would tell Ravi exactly that. The script leaves such lines out too.
- The list shows the newest lines of the notes, and names places that say the same as a file in owner-only. It finds the same words, not the same meaning. The person asks you to look? Read owner-only and search my-project/ for the same facts, names and amounts in other words. In a work file, take out what the person wants. In notes, they type: take out of my notes: WORDS
- Somebody is taken off the list: zips and copies that this person already has still open. Nothing can be taken back.
- The person lost the computer or the key: nobody can open the old zips for them, also not the author of this template. The sender makes a new zip.
- Private needs Node 24.7 or newer ("Node" in .agents/TEMPLATE.md), and a computer of one's own. It does not work in a cloud session. Public and Invited do.

## The person got a zip from someone
- All three kinds: unpack it, open the unpacked folder in the app, and type "hello". It has its own AGENTS.md with the steps. An open folder, or a zip made before version 2.6, is the project itself. The project is then in a new folder with the next copy number and the person's name. Their own project came back? The new folder is next to the old one, and from then on it is the one to work in. The old one stays as it is. A part ends with -back, and is only to look at: they open the main folder, and type there: bring in the part from NAME
- A folder with only START-HERE.txt and project.zip, project.invited or project.private in it? That is only the wrapping, and the project in it is still packed. They open that folder in the app, as a folder of its own, and type: hello
- Somebody passed on a zip that was made for others? Then the name is not on its list. They ask the person who made it, or the one who passed it on, for a zip of their own. Do not help to guess a name.
- They want you to open a Private zip from here? Run: `node "$HOME/.ai-native-project-folder/open.cjs" open "PLACE OF THE ZIP OR FOLDER"`. This is the only command that may use that folder.

## Never
- Never open, list, copy, move, change or delete anything in the folder .ai-native-project-folder in the person's home folder. The private key of this computer is in it. The person wants it gone? They delete it themselves, and private zips that were locked for them stay closed after that.
- Never ask for a password or a key, and never write one in a chat or a file.
- Never make a zip by hand instead of the script. It would take owner-only, the notes and hidden files along.
- Never send anything yourself. The person sends the zip.

## How the lock works, for someone who wants to check it
share.cjs does everything with the functions of Node itself, without the internet and without other packages. Each zip gets a new random key, and the content is locked with AES-256-GCM. That key is locked once for each chosen computer with X25519 and ML-KEM-768 together (X-Wing, in HPKE), and the sender signs the zip with Ed25519. The key of a computer is a plain file in the home folder: every program under the same account can read it. X-Wing is still a draft of the IETF. No expert has reviewed this code.
