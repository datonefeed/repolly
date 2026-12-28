# Changelog

## Not released yet

- Async functions are asked as well. A rejection counts like an error that was thrown, and a function that hands back a promise is only ever compared as the same as others that do.
- Whoever waits for something that is no promise hopes for one, and we have none to give. Such copies are only certain when they are written the same.

Where it used to say nothing:

- The hook says once when it has nothing to compare with: before the first run in a repo, and after an update of repolly or of Node. It used to say nothing, which looked just like "no copy".
- The hook works in a repo that asks for another package manager (`devEngines` in its `package.json`) or for a registry of its own. There npm refuses to start anything with `npx`, and nobody heard of it. The skill knows what to do about it.
- `repolly check` lists the new and changed functions it could not ask, and why: async ones, methods, functions inside objects, a default export without a name. It used to say "No new or changed function to look at". In the data they are `notAsked`.
- The skill knows that the first run in a large repo takes minutes, and that nothing is kept when it is cut off.

Better advice in repos with many packages:

- The hook and `repolly check` point to a copy that the file can use: one in the same package, or one that another package hands out, if a `package.json` above the file asks for that package. They used to name the best one in the whole repo. In the projects we measure, nearly half of those could not be imported from where the copy was.
- The hook says what to import it from, such as `"@n8n/utils/is-record"`.
- When no copy is within reach, the hook says nothing, because there is nothing to import. `repolly check` still lists them and says so. In the data that is `withinReach`.

Fewer wrong ones. Two functions are only called the same when they also agree on these:

- Bytes that start with a byte order mark, like many files from Windows. `TextDecoder` takes it away and `Buffer` keeps it.
- Lists that go deeper than the number in `flat(3)`, up to `flat(5)`. Nobody can look further down than that.

## 0.1.1

From the first runs on other people's projects.

Versions that no longer agree:

- The likely mistakes come first. What is rarely one is kept apart, at the end of the page and as `variants` in the data: versions that only part ways over an empty text, a blank or `null` here and `undefined` there, that go by different names, or that do the job in a way of their own.
- Two functions that only share a name are no longer called versions of each other. Two tables with nothing in common agree on almost every question, because both say "neutral" to whatever they do not know.
- Namesakes that differ in one small thing are found even when other functions gave the same first answers.
- When two versions are written the same, the page shows the helper or the table that makes the difference.
- Every way in which two versions differ gets an example, ordinary ones first: `"1,234"` before `",11,"`, and a missing letter before a missing blank.

More copies. We took commits in which people had replaced copies by one function, and ran repolly on the code as it was before. What it had not seen, it sees now:

- What happens when hardly anything is given: functions that take many optional parts are asked with none of them, and with one at a time.
- What an optional parameter does, when thirty other functions do the same without it. That only went wrong in large projects.
- Functions that say no to everything but an error with one of a few codes, or a value from a table.
- Functions that never say a word, like a check that throws, when they are written the same, letter for letter.
- Functions in TypeScript files that end with `export = …`.
- Two functions of the same name that both only call a third one. They are no copies of that one, but of each other.

Fewer wrong ones. Seven of the 3,146 flocks in the projects we measure were wrong and are gone ([what was wrong with them](bench/review.md#what-reading-did-not-see)). Two functions are only called the same when they also agree on these:

- Every entry of every table they look something up in. Until now one entry was enough, and the others could be different ones.
- Everything that is in an error: its class, its cause, and what else it carries. `status: 400` and `status: 422` with the same words looked alike.
- What an object shows only to those who ask for it, like a symbol that marks it, and the class it is from.
- What their helpers say. `ranOut(error) || ranOut(error.cause)` looked like `ranOut(error)`, because the second one never said yes.
- Which callback was called, and not only with what. `view.open(id)` and `view.close(id)` looked alike when neither of them handed anything back.
- Long texts with something in front that is taken away before the text is cut, or after.

And whether a flock is certain depends less on which random questions happen to come up. The same question no longer counts twice.

Everything else:

- Imports like `#models/user`, which `package.json` explains under `"imports"`, are followed now. AdonisJS projects use them everywhere, and functions behind them could not run before.
- Files with a line like `more ??= import('./x')` or `(all[name] as unknown) = 1` are no longer left out as a whole.
- The examples for a function show what it is for, not only what it lets through.
- It says how many functions were not asked, and why.
- In the terminal an answer is never cut short to make room for a path, and on the page two blanks are two blanks.
- The page is printed as a link that a browser can open, also when an agent runs repolly for you.
- npm shows the README in English.

## 0.1.0

First release.

- `repolly` finds functions that always give the same answer, and versions of a function that no longer agree.
- The results are a sky one can fly through, on a page that works offline. Every function is a bird, copies fly together, and the light follows the time of day.
- `repolly diff` shows which answers a change has changed, also in functions nobody touched.
- `repolly find` looks for a function by example.
- `repolly check` tells whether a new function was there already.
- `repolly same` compares two functions, `repolly show` lists the copies of one.
- A plugin for Claude Code, with a skill and a hook.
