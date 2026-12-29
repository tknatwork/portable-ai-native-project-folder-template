# Handing over a piece
Does one person take over the whole project, or did the person type "hand over to NAME"? Then it is not this page: .agents/topics/wrap-up.md. Is it one piece for one team? Do everything below, in order.

1. Memory
- The person types "review notes", takes out anything private, then types "notes checked". Only if you cannot run any command, the person reads their notes in my-project/history/sessions/ and history/older/, and changes only the Status line in each to "Status: checked by NAME, DATE".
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
- The person types "notes checked" once more. The script shows "Ready to hand over", or what is still missing. No answer from the script? Run `node .agents/helper.cjs check`. Change nothing after that, or do this step again.
- .env files, .git, node_modules, .claude/settings.local.json and hidden folders of other programs, like .remember or .gcc, stay on your computer. Everything else travels, also AGENTS.md and the hidden folders .agents, .claude, .codex, .gemini and .opencode. The script's zip does all this by itself. A zip made by hand can miss hidden folders, so look inside it.
- The receiver runs the same check, and returns a handoff that is not ready.
- Did this person say no to the notes? Then their approved update takes the place of the notes. The check only names the files. Read the update, and ask the person what it leaves out.

Sharing outside the project? Keep .agents/LICENSE.md in the folder. It holds the template's credit line.
