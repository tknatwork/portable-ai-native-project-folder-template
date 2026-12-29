# Passing the project on

You say that you are finishing. The AI asks who goes on, and who may open the folder:
- Public: anyone who has the zip can open it. The next person works in a copy of their own, or right in the same folder: you choose.
- Invited: it asks for a name on your list. That is a friendly check for others and not a lock. Anyone who guesses a name gets in.
- Private: it opens with a password, which you send separately. See the page "Private zips".

**Before the zip**
- You see a summary with what goes in, and no zip is made until you say that it looks fine. Your notes go along: "review notes" shows all of them.
- The zip holds everything in this folder with its hidden parts. Not in it: my-project/owner-only/ and copies of it, files you left out, your OK to these terms, folders like .git, and hidden folders of other programs, like .gcc, unless you name one. The other person is told that something was kept out. Only "make a backup", a zip for yourself, holds owner-only too.
- The script also keeps sentences from owner-only out of new notes, unless a file that goes along says the same. It tells you when it left something out. The summary warns when such a sentence stands in another place. The script finds the same words, not the same meaning, so look yourself too. To change it, say "take out of my notes: WORDS" or "put in my notes: WORDS".

**After it**
- Each zip for others carries your name, the time and a random number, so that the project opens next to your folder when it comes back. It also carries the project's ID, which stays the same, and the names of everyone who passed the project on before you, with the times.
- The next person hears whether something was changed since you packed it, and whether your zips came from this computer before. That is a check, and no proof of who somebody is.
- The people you share with are listed in .project-state/members.json. Everyone who has an open copy can read and change that list in their copy. Nothing can be taken back: somebody you take off the list can still open the zips they already have.
- The script sends nothing: you send the zip yourself. The other person is asked for their own OK.
- A zip or an open folder is made next to this folder, and only when you ask for it. "pack my project" does it without a wrap-up.
