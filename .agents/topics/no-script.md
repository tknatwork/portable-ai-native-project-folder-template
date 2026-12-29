# When the script does not run by itself
Say what is the case in one line, once, and keep the notes yourself until it works again. Nothing is lost.

## It ran before
`who` says that the script ran by itself here until a certain time, in the app that you run in? Then something stopped it.
1. Say: The automatic notes aren't running right now. I'm writing them myself until they work again. Shall I start the notes on your session again?
2. Write the notes with `say` and `save`, as below, from this message on.
3. After their yes, look for the reason, in this order:
   - This chat was opened in another folder, or in the folder around the project. They open the project's own folder and say Hi.
   - The app has not been allowed to run it. Claude Code asks if you trust this folder: they say yes. Codex: they type /hooks and approve the hooks. Gemini CLI: they type /permissions to trust the folder, and /hooks panel to see the hooks. OpenCode: quit it and open the project's folder again. Only the person can do this click. Never do it for them, and never change the app's settings.
   - Node is missing or too old: "Node" in .agents/TEMPLATE.md.
4. It runs again when "[project notes]" comes with their next message. Say: The notes start by themselves again.

## The app never runs it by itself (like Cursor, Antigravity or ChatGPT)
This is normal there. Say nothing about it, and don't ask. You run it, in the terminal:
- `node .agents/helper.cjs who` at the start of a chat. It prints what to run next.
- `node .agents/helper.cjs say new "MESSAGE" "NAME OF YOUR APP"` with the person's first message, word for word. It gives this chat a code, and prints what to show or to do. It is not a new chat, but the code is lost? `say new` once more.
- `node .agents/helper.cjs say CODE "MESSAGE"` with the messages that it names: an answer to one of its questions, finishing or stopping, sharing, "hand over to NAME", "Hi", "notes off" and so on. After the list "Is this right?" add your list as one more argument: "Project: … | About: … | You: … | Team: …".
- `node .agents/helper.cjs save CODE` with the Project notes block through a pipe (`say` prints the whole command), before you send a reply that decided, made, dropped or learned something. Then don't show the block.
- The app keeps your commands inside the open folder? Then `say` tells you which one step needs the person's permission, and why.
Never pass on words that the person did not type, and never answer for them. What the script prints says when to show it, and when to stop and wait.

## The script does not answer at all, but you can write files
"node" is not found, or the script says that Node is too old? Do "Node" in .agents/TEMPLATE.md once. Until it is there:
- The file .project-state/agreed.txt is there, with a yes in it? Then this project has started on this computer, and the person said OK to the points before. Show no points, and ask for no names. Answer them from my-project/, go on with the work, and keep the notes by hand.
- The file isn't there? Then first the person's yes. Show the five points in .agents/TERMS.md, ask for the project's name and what it's about, their name and team, and who works with them, and end with: Type: OK, I understand. A folder that somebody sent: the three points there, and only their name. Save nothing before the OK.
- This is the blank template (its name starts with project-template or portable-ai-native-project-folder)? Nothing is saved in it. After the OK, copy the whole folder next to it, with the project's name, and work there.
- Fill in my-project/PROJECT.md: .agents/setup/questionnaire.md.
- Keep one file for this chat in my-project/history/sessions/, named DATE-TIME-PERSON.md. Top lines: Person, Started, App, Status, Piece. Add each block under its date and time. Take the time from the computer, and never guess it. No clock? Ask the person. Change only that file. The person writes the Status line after reading it.
- Sharing, tidying and the check need Node. Don't offer them. They want to take the project along themselves? Their computer can zip the whole folder. That zip is not for others, because my-project/owner-only/ is in it.

## You can't write files either, like in a browser chat
Say nothing about Node. Show the points and ask for the OK as above. Then put a Project notes block at the end of each answer, and ask the person once to save them as a text file in my-project/files/inbox/. A zip with a project in it can't be opened here. Say: I can't run the folder's scripts here, so I can't open it. Please use an AI app on your computer.
