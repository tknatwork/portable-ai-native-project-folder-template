# Handing over a piece
Does one person take over the whole project? Then type "hand over to NAME". The script does the check and makes the copy, with its number in the name. In a Git repository it marks the folder instead, and you commit and push. Do step 2 first. Is it one piece for one team? Do everything below.
Do this in order.

1. Memory
- The person types "review notes", takes out anything private, then types "notes checked". No answer from the script? The AI does it as "When the app does not run the script by itself" in .agents/HOW-TO.md explains. Only if the AI cannot run any command, the person reads their records in my-project/history/sessions/ and history/older/, and changes only the Status line in each to "Status: checked by NAME, DATE".
- Read the piece's page in my-project/history/pieces/ once. The script built it from the notes. Does it miss something that the next person needs, and that only a chat or your own memory knows? Put it in a Project notes block now.

2. Files
- my-project/files/left-out/ and my-project/files/inbox/ do not travel. Move what is in them out of this folder, because an AI can still find it there.
- Open every document, slide and sheet you made or received. Delete speaker notes, comments, tracked changes and hidden sheets that hold names or private details. The script cannot read inside them.
- Look at "Can open and edit" in PROJECT.md. Make only those formats. If the receiver only views it, look.pdf is enough.
- Write details.md first: exact words, look, reasons, what must not change and what may.
- Rebuild words, tables and charts as real objects in the receiver's format. Do not paste a picture of them.
- Compare every version with look.pdf. In HANDOFF.md, list what each version keeps and loses.
- Never edit someone's original. Ask for the change in an update.

HANDOFF.md answers: What is this, and is it approved? What is it for? What do I read first? What do I make from it? What must not change? What may I change? What is still open? Whom do I ask?

3. Last check
- The person types "notes checked" once more. The script shows "Ready to hand over", or what is still missing. No answer from the script? The AI runs `node .agents/helper.cjs check`. Change nothing after that, or do this step again.
- .env files, .git, node_modules, .claude/settings.local.json and hidden folders of other programs, like .remember or .gcc, stay on your computer. Take them out of the copy you send. Everything else travels, also AGENTS.md and the hidden folders .agents, .claude, .codex, .gemini and .opencode. A zip made by hand can miss hidden folders, so look inside it.
- The receiver runs the same check, and returns a handoff that is not ready.
- Did this person say no to the notes? Then their approved update takes the place of the record. The check only names the files. Read the update, and ask the person what it leaves out.

Sending it as a zip? "pack my project" makes one with the hidden folders and without what must stay here: .agents/SHARING.md.
Sharing outside the project? Keep .agents/LICENSE.md in the folder. It holds the template's credit line.
