# Changelog

## 0.4.1

Both of these are by [karabarez](https://github.com/karabarez).

- `repolly find "HI" "hi" --and " OK " "ok"` takes more than one example, and only shows functions that get all of them right.
- `repolly --include docs --exclude legacy` takes in folders that are left out otherwise, or leaves some out. `find`, `check`, `diff` and `fix` keep to what the last scan was told. When a file in a folder that you left out uses a function that `fix` moves, its import still changes with it.

## 0.4.0

Methods, functions inside other functions, and a command that takes the copies out.

**`repolly fix` takes the copies out, and checks that no answer changes.**

```
npx repolly fix --dry-run       # goes through with it, and writes nothing
npx repolly fix                 # writes it, and commits nothing
npx repolly fix isRecord        # only this one
```

- It keeps the best copy, puts imports where the others were, and takes away what nobody needs any more. When there is no good place for the one that stays, it moves to one.
- Then it asks everything that has changed, and everything that uses it, once more. If one answer is different, that copy stays where it was. When all of it is done it says how many questions that took.
- It leaves alone what a careful person would leave alone: names that mean something else, files that do something as soon as somebody imports them, the server and the browser, packages that do not depend on each other, circles of imports, a file with changes that are not committed. It says how many it left, and why.
- No file is written before all of them have come through.
- In the 30 projects we measure it takes out 1,040 of 7,115 copies, and 6,022 lines with them.

**It asks far more functions.** In the 30 projects we measure it is 246,656 instead of 132,547, and that is half of all there are.

- Methods of classes, with getters, setters and static ones. `this` is the first thing they are asked about, so `cart.total()` can meet `total(cart)`.
- Functions inside other functions, and those in objects: `{ onSave() { … } }`.
- What a class has decided by itself is a part of its methods. `private limit = 5` and `private limit = 50` are two different things, even when the methods are written the same.
- Types it could not make up before: mapped types, `ReturnType`, `Extract`, more of zod, callbacks that hand back callbacks.

**It asks harder.** Every pair that got away with it is one of the [traps](bench/traps/README.md) now.

- Callbacks have moods. They fail the first time, or the second, or every time, take a while, or change something while somebody is waiting. So a `try` around one call and a `try` around the whole loop are no longer the same, and neither are `Promise.all` and one after the other.
- Whatever remembers something is a maybe, also when it is three files away.
- Lists as long as the numbers in the code: batches of 500, no more than 1,000 rows.
- The very same thing in two places of a question, and what a callback hands back is asked about like a parameter.

**For pull requests** there is an action. It says at the line when a new function exists already, and lists the answers that the change has changed.

```yaml
- uses: actions/checkout@v5
  with:
    fetch-depth: 2
- uses: datonefeed/repolly@v0.4.0
```

Also new:

- `// repolly-ignore: they belong to two teams` above a function, and nobody mentions it any more. It needs a reason.
- `repolly same` says when two functions only part ways in one of those moods, such as "when the second call fails".

The first run takes longer than with 0.2.0, because there are about twice as many functions to ask. After that only what has changed is asked again, as before.

## 0.2.0

Async functions are asked as well. [Reece Harding](https://github.com/ReeceHarding) wrote that, and it is the first part of repolly by somebody else.

- A rejection counts like an error that was thrown, and a function that hands back a promise is only ever the same as others that do.
- An `await` that is missing is not overlooked. Nothing repolly hands in is a real promise, so a function that waits for one, or should, is only certain when the others are written the same. We left out 7,024 of them in the projects we measure, one at a time. repolly called the two the same only once, and they are: `return await x` as the very last thing, and `return x`.
- What goes on after the answer counts too, also when the function itself is not async: a log that comes too late, a list that is filled when it was handed back already, an error that nobody catches.

JavaScript without types is asked as thoroughly as TypeScript. repolly looks at what the code does with a parameter: `w * h` takes numbers, `new URL(x)` takes a text, `list[i].price` takes a list of things with a price, and whoever calls `fn(x)` takes a callback. Nobody has promised that any of it is there, so once one function asks whether it is, all of them are asked without it. A function in a script and its twin with types are seen as copies now, like three times `median` in Next.js.

Fewer wrong ones. We wrote 953 pairs of functions that look like copies and are not ([bench/traps](bench/traps/README.md)), and asked all of them twice, once without their types. 0.1.1 fell for 77 of them, or for 88 without types, and this version for none. Two functions are only called the same when they also agree on these:

- An error, an instance of some class or an object without a parent that has the very part they look for ([#11](https://github.com/datonefeed/repolly/issues/11)).
- A callback that nobody has written a type for. It always said 1, and then the largest by `fn` is the same as the smallest by `fn`.
- What a callback is told at that moment. `onStep(state); state.n++` used to be the same as `state.n++; onStep(state)`, if both caught its errors.
- All of the words, numbers and names in the code. Questions about typed objects used to take the first sixty, and nobody heard about the rest.
- Bytes that start with a byte order mark, like many files from Windows. `TextDecoder` takes it away and `Buffer` keeps it.
- Lists that go deeper than the number in `flat(3)`, up to `flat(7)`. Nobody can look further down than that.
- Another year. `© 2026` used to be the same as `© ${new Date().getFullYear()}`.
- Right now, and just as far from now as the code says. `exp * 1000 < Date.now()` used to be the same as `exp * 1000 < Date.now() + 60_000`.
- The same name twice, in `?page=1&page=2`, in cookies or in the lines of a file. Some take the first one, some the last.
- `{ a: undefined }`, which has a key and nothing in it.
- A list of exactly ten for somebody who is no VIP. `user.vip || items.length > 10` used to be told from `>= 10` by luck alone.
- A part that is there and empty, however deep it is: `modes[0]?.id ?? 'direct'` and `||`.
- What is left behind besides the answer: an exit code, a warning, a `console.group`, a performance mark.
- What a class does, and not only what it is called and what is in it.
- Bytes of their own or a window on those that went in, like `slice` and `subarray`. And whether a list that went in got one more item, or was replaced by a longer one.

The same result every time:

- A function that changes something of JavaScript itself, such as `Object.assign(all[id], more)` when the id is "constructor", no longer spoils the answers of everybody after it.
- What a file starts while it loads no longer gets in the way of the first question, and what it leaves on the global object is only there for its own functions.
- A buffer no longer has the texts of others next to it. `Buffer.from('a').buffer` said something else depending on who was asked before.
- `navigator` says the same on every computer.
- Nobody sees what time it is. `new Intl.DateTimeFormat().format()`, `performance.mark()`, `new Event('x').timeStamp`, `new File([], 'x').lastModified` and `process.threadCpuUsage()` still had the real clock.
- A pattern that would take seconds on a long text no longer ends the child on a slow computer, and with it the answers of a function. How far it may run is counted like any other work.
- A function with very long answers, or with a part of its own called `$map`, no longer goes missing.

Where it used to say nothing:

- The hook says once when it has nothing to compare with: before the first run in a repo, and after an update of repolly or of Node. It used to say nothing, which looked just like "no copy".
- The hook works in a repo that asks for another package manager (`devEngines` in its `package.json`) or for a registry of its own. There npm refuses to start anything with `npx`, and nobody heard of it. The skill knows what to do about it.
- `repolly check` lists the new and changed functions it could not ask, and why: methods, functions inside objects, a default export without a name. It used to say "No new or changed function to look at". In the data they are `notAsked`.
- The skill knows that the first run in a large repo takes minutes, and that nothing is kept when it is cut off.

Better advice in repos with many packages:

- The hook and `repolly check` point to a copy that the file can use: one in the same package, or one that another package hands out, if a `package.json` above the file asks for that package. They used to name the best one in the whole repo. In the projects we measure, almost half of those (4,225 of 8,965) could not be imported from where the copy was.
- The hook says what to import it from, such as `"@n8n/utils/is-record"`.
- When no copy is within reach, the hook says nothing, because there is nothing to import. `repolly check` still lists them and says so. In the data that is `withinReach`.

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
