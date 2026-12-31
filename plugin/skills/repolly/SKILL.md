---
name: repolly
description: Runs the functions in a JavaScript or TypeScript repo and compares their answers. Use before writing a helper function (is it already there?), after changing functions or refactoring (which answers changed?), to find or merge duplicate functions, or when the user mentions repolly.
---

# repolly

`npx -y repolly@0.4.1` runs every function it can in a locked process, asks them all the same questions and compares the answers. It never guesses from names or text. Add `--json` to any command for data instead of text.

The first run in a repo, whichever command it is, reads everything: a few seconds in a small one, up to ten minutes in a very large one. Run that one in the background, or give it ten minutes (`timeout: 600000` in Claude Code, which stops a command after two otherwise). If it is cut off, nothing is kept and the next one starts all over again. After that a command takes seconds.

If npm refuses to start it here (`EBADDEVENGINES`, because the repo asks for pnpm or yarn, or a registry that does not have it), start it from outside and leave the rest as it is: `npx -y --prefix ~/ repolly@0.4.1`.

It executes code from the repo. The process has no way to write files, start programs or, on Linux and on Node 25 or newer, use the network. If the user does not trust the repo, ask before you run it.

## Before you write a helper function

Think of one input and the output you want, and ask whether something does that already:

    npx -y repolly@0.4.1 find "Hello, World!" "hello-world"
    npx -y repolly@0.4.1 find '{"price": 5, "qty": 2}' 10

One argument per parameter, the wanted answer last, as JSON or plain text. `=` means it gives exactly that, `~` means close. If a function gives exactly that, read it, then import it instead of writing a new one. If it is not exported, export it. Async functions and methods are not among them.

## After you changed functions

    npx -y repolly@0.4.1 diff          # against the last commit
    npx -y repolly@0.4.1 diff main     # the whole branch

This lists every function whose answers changed, with the question that shows it, including functions nobody touched that use something you edited. When you were asked to refactor, nothing should be listed. If something is, either fix it or tell the user exactly which answer changed and why. Pass on what could not be asked as well: functions that reach outside are not covered. Nor does it hand in real promises, so when you moved or removed an `await` and it says that some of the code did not get to say anything, read that function yourself.

    npx -y repolly@0.4.1 check         # did I write something that was already there?
    npx -y repolly@0.4.1 same oldName src/new.ts:newName

`check` also lists the new functions it could not ask. For those, search the repo yourself before you say that nothing is there twice.

## Cleaning up duplicates

1. `npx -y repolly@0.4.1` lists copies and versions that no longer agree. Give the user the numbers, the three biggest groups and the path of the page.
2. Take one group at a time. `npx -y repolly@0.4.1 show <name>` lists every copy and suggests which one to keep.
3. Read all of them and the places that call them. Leave a group alone when the functions only happen to agree today: two packages that must not depend on each other, a password check that is slow on purpose, a rule that will change for one side only.
4. `npx -y repolly@0.4.1 fix <name>` merges the ones that are certain: it keeps one, rewrites the imports, asks everything again that uses them and writes only what changes no answer. `--dry-run` writes nothing. It commits nothing either, so read `git diff` and run the tests of the repo.
5. What it leaves where it is, it leaves for a reason, and says which. If the user wants that merged as well, do it by hand: keep the exported copy in the shared place, point the callers to it, delete the rest, then `npx -y repolly@0.4.1 diff`. It should report no changed answers.

Two of a kind on purpose? A comment `// repolly-ignore: why they are` right above one of them, and nobody mentions it any more. Only add one when the user has said that they belong apart.

## Versions that no longer agree

Likely mistakes come first, and `--json` lists them as `drifted`. Before you show one to the user:

1. Read both versions. If they are written the same, `uses` names the helper or the table that makes the difference.
2. Look at who calls them. When nobody ever passes such a value, say so in one line or leave it out.
3. Show the question on which they differ and what each one says. One of them may be a bug, and only the user knows which, so do not pick one yourself.

What is under `variants` differs as well, but rarely by mistake. Leave it alone unless the user asks.

## What the words mean

- "does the same": the same answer to every question, every part of their own code ran, every check in it said yes as well as no, and every entry of every table came up. Strong evidence, not a proof. Read before you merge.
- "seems to do the same": the same answers, but part of the code never ran, it depends on something that changes, or part of the answer cannot be looked into. Read both.
- "when the second call fails", "when an answer takes its time": the two only part ways in a case like that. In code that waits for something it often matters.
- Functions, methods, and functions in objects or inside other functions are asked, when they take something or look at `this`. No React components, nothing that needs the network, the disk or the screen.
