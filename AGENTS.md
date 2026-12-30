# repolly: read this before you change anything

repolly runs the functions of a JavaScript or TypeScript repo, asks them all the same questions and compares the answers. It does not guess from names or text.

## Commands

    npm install
    npm test                          # about two minutes, on test/fixture
    npm run test:luck                 # the engine tests again and again, each time with other random questions
    npm run bench -- excalidraw       # measure a real repo again and compare with bench/expected
    npm run bench                     # all of them, about an hour on two cores
    npm run bench:doubt               # 20,000 more questions for every flock, to prove it wrong
    npm run bench:refactors           # commits that call themselves a refactoring, and whether an answer changed
    npm run bench:mutants -- cline    # change one small thing in every function, and see whether repolly notices
    npm run bench:merges              # copies that people merged by hand, and whether repolly saw them before
    npm run bench:marks               # whether the marks we write into the code ever break it
    npm run bench:traps               # @ALL@ pairs that look alike, and whether repolly falls for one. Two minutes
    npm run bench:order -- n8n        # ask everybody again in the opposite order, and see who says something else
    npm run bench:reach               # which copy the hook would point to, and whether the file could import it
    npm run film                      # the film for the README, from the measurement of VS Code
    npm run pictures                  # and the pictures in it
    npm run site                      # the website in docs/, from the measurements
    npm run format
    REPOLLY_DEBUG=1 node bin/repolly.mjs <folder>   # says what was dropped, and 2 also why

## How a run goes

1. `lib/scan.mjs` picks top-level functions with parameters and turns their types into shapes (`lib/types.mjs`). `lib/reads.mjs` cuts every shape down to the parts the function really reads, so that functions on different types can be compared. Nothing runs yet.
2. `lib/needs.mjs` works out which top-level statements those functions need. `lib/prepare.mjs` rewrites them by editing the text: a safety net around everything that happens while a file loads, a counter in every loop, a mark wherever the code can take another turn or looks something up. Then `lib/bundle.mjs` lets esbuild make every file loadable without `npm install`. Packages that are missing become a stand-in (`engine/stub.cjs`).
3. First round, `lib/survey.mjs`: everybody who takes the same things gets the same questions (`engine/shapes.mjs`, `engine/simple.mjs`). The answers become a fingerprint.
4. Second round, `lib/cross.mjs`: functions with the same fingerprint are questioned together. First about what is in their own code: words, numbers and patterns (`lib/mine.mjs`, `lib/patterns.mjs`, `lib/spell.mjs`), and what a type check hopes to find (`lib/expects.mjs`). `lib/probes.mjs` turns that into questions. Then comes an exam of random ones (`engine/random.mjs`), and more of them close to questions with rare answers. The clock is in New York, and every other question is asked in Turkish on Windows.
5. Versions that agree on most questions but not on all. `rivals` in `lib/apart.mjs` picks who has to sit side by side: functions with the same name, and those with nearly the same text. `compare` in `engine/child.mjs` asks them, and `engine/worth.mjs` says whether they are versions of one thing at all, and in which way they differ. Which of them is likely a mistake is only decided when they are shown (`rarely` and `rank` in `lib/print.mjs`), so that can change without asking everybody again.
6. `lib/index.mjs` puts it all in the cache folder. `lib/report.mjs` makes the page from `report/page.html`, and `report/sky.js` is the sky over it: plain WebGL 2, one bird for each function. The website, the film and the pictures use the same two files.

`plugin/` is the plugin for Claude Code: one skill, one hook, nothing else. It pins one exact version of the package, because the plugin directory asks for that. `npm version` moves all of them (`tools/version.mjs`). Check it with `claude plugin validate plugin --profile directory --strict`.

`engine/child.mjs` is the only file that ever runs code from the repo. It always runs in a process locked by `lib/lock.mjs`, and `engine/jail.mjs` is the room inside: it replaces the clock, chance, the network, the browser and the process.

`lib/unasked.mjs` lists the new functions that `repolly check` could not ask, so that its silence is not taken for an answer.

`lib/diff.mjs` does the same with the files as they were at a commit (`lib/changes.mjs`) and as they are now. `lib/graph.mjs` finds what a change can reach.

## Rules

1. **A wrong flock is worse than a missed one.** Never loosen a condition to get more flocks.
2. **Certain takes six things:** every part of the functions' own code ran, every check in it said yes as well as no, every entry of every table in it came up, nothing is remembered between calls, every answer could be looked into, and nothing in the parameters was impossible to make up. One of them missing makes it a maybe. The one exception is code that is letter for letter the same, down to the same helpers.
3. **Code from the repo only runs through `locked()` in `lib/lock.mjs`.** Never import it into the main process, not even in a test.
4. **No network, no AI, no telemetry.**
5. **Every number we publish comes from `npm run bench` or one of the scripts next to it.** `bench/review.md` says how often we were wrong when we read flocks by hand, and how many of the versions that differ were worth a look.
6. **Same repo, same result.** On every run and on every machine. Nothing may depend on how fast the computer is.
7. After a change to `engine/` or to anything in `lib/` that decides what is asked, run `npm run test:luck`, `npm run bench:traps` and the bench on at least `excalidraw` and `cline`, and read the code of every flock that came or went.
8. **Every wrong flock becomes a test.** Put the pair in `test/fixture/src/close-calls.ts` and say in `test/engine.test.mjs` what tells them apart. And think of ten more like it for `bench/traps`: one missing question seldom comes alone.

## Traps we fell into

About the lock

- **`process.kill(-1)` ends every process.** One repo has a function that takes a process number and ends it, and -1 is among the questions. The computer went down three times. The jail replaces `kill`, and tests only ever use signal 0.
- **`import('node:' + 'fs')` gets past the stand-ins.** `import()` of something that is not written down becomes a trip (`__repollyImport`), and `--permission` or the Linux jail stops the rest. `viaImport` and `viaImportToo` in the fixture watch over that.
- **`--allow-net` came with Node 25.** Before that, outside the Linux jail, the network is only closed from the inside. repolly says so after every run.
- **A child in an endless loop outlives its parent.** It kept a core busy for 44 minutes. Whatever ends us now ends the children first.
- **Paths have to be real ones.** Node compares them letter by letter, esbuild hands back real paths, and the temp folder on a Mac is behind a symlink.

About the same result every time

- **An await for nothing is not nothing.** It lets whatever an earlier call left behind run right there. So only whoever hands back a promise or has started something is waited for (`once` in `child.mjs`, `wait` in `jail.mjs`), and everybody else gets the next question at once.
- **The first question was for somebody else.** A script calls `main()` at the bottom and does not wait for it. What came of that touched a missing package in the middle of the first question for whoever was next, and the question was thrown out. Now nobody is asked before it is quiet (`quiet` in `jail.mjs`).
- **And so was what we had seen.** An answer is looked at as soon as it is there. When it did not count in the end, because the function had touched a missing package, we still remembered that there had been something foreign in it, and threw out the first answer of whoever came next. Two copies in n8n were called different for that (`read` in `child.mjs`). `npm run bench:order` finds this kind of thing: it lists everybody who says something else in the opposite order and has nothing in it that remembers.
- **`global.app = app` is there for everybody who comes later,** and who that is depends on the order. So what a file adds to the global object is only there for its own functions, and what a function leaves there goes away again (`visit` and `mendGlobals` in `jail.mjs`).
- **`Buffer.from('a').buffer` has the texts of others in it.** Node cuts small buffers out of a large one, and where one begins depends on who has made one before. Here every buffer has a large one of its own (`apart` in `jail.mjs`).
- **A question that cannot be made ends the child,** and a group that ends its child twice is dropped without a word. We put something in the first place of an empty list, and seven functions in Mermaid were gone. `REPOLLY_DEBUG=1` says who was dropped, and why.
- **Our marks are names as well.** A question is JSON, and `{ $map: … }` in there becomes a map. n8n has a function that looks for a `$map` of its own in what it gets. So that word was in a question, and the child died of it (`special` in `live.mjs`).
- **Two things with one name in `jail.mjs`,** and no child ever starts. That looks like a repo without functions.
- **`all[id]` is `Object` when the id is "constructor".** `Object.assign(all[id], more)` changes JavaScript itself then, and everybody who came later in the same child had to do without `Object.assign`. Two copies in LobeChat were called different for that. Now everything is put back after such a question (`mend` in `jail.mjs`), and whoever changes it without one cannot be certain.
- **Node has a `navigator`,** and it says how many cores this computer has. Ours says the same everywhere.
- **To look at `WebAssembly.compileStreaming` or `WebSocket` is to load all of `fetch`.** Node 22 also starts to turn its parser into WebAssembly then, and there is no memory for that in a child. That it failed came out later, and could have come out in the middle of somebody's question. So nothing becomes WebAssembly in there, and nobody touches the first one unless the code does (`jail.mjs`).
- **Real work comes back when it likes.** `crypto.subtle`, `scrypt`, `WebAssembly.compile` or a `CompressionStream` may be done after one turn or after a hundred, so whoever touches them is outside. `Atomics.wait` stops everything for as long as it is told to.
- **Work is counted, not timed.** A loop is cut after 200,000 rounds and a question after five million steps, and a function that needs 60 million of them for its first questions is dropped. Every mark in the code is a step, and so is every part of an answer (`budget` in `jail.mjs`). There used to be a stopwatch, and Mermaid ran seven functions less because a film was being drawn on the same computer. It is still there, for work that nobody counts, but far behind: 20 seconds for a function, 10 seconds of silence for a question. Nothing should ever run into it, and `REPOLLY_DEBUG=1` says when something does.
- **Some children die of something else.** One segmentation fault in ten runs, and a flock was gone. Whatever was being asked at that moment gets a second chance in a fresh child (`pool` in `lock.mjs`).
- **Some children run out of memory without having used much.** Every `Response` has a `WeakRef` in it, and what those point at is kept until Node gets to do something else. We never let it, and 38 functions that make a `Response` brought down their child 38 times, once for each of them (`breath` in `jail.mjs`). A stand-in that passes for a key crashes Node as well.
- **JSON in JSON in JSON.** The random texts had JSON in them, with random texts in it, and so on. Each time all the backslashes double. One question took a gigabyte, and the group it was for was gone (`wraps` in `random.mjs`).
- **Nobody has to see 600 million dashes.** Whoever works harder the larger a number gets is only asked about numbers up to 200,000, and about the ones in its own code (`modest` in `child.mjs`). If those are too much for one of two functions and not for the other, they are a maybe.
- **Node 22 changes its mind.** `URL.canParse('http://é/')` says yes, and no after three thousand calls, once it has been optimized. The jail has its own (`jail.mjs`). Node 24 is fine, see [nodejs/node#67012](https://github.com/nodejs/node/issues/67012).
- **V8 loses count.** Its coverage forgets functions it has optimized, and in a large project one look takes a second. That is why the marks are in the code.
- **Everybody has a clock.** `new Intl.DateTimeFormat().format()` is about today. `performance.mark()`, `new Event('x').timeStamp` and `new File([], 'x').lastModified` say what time it is, and Node 24 has a `process.threadCpuUsage()`. A function in Mermaid that measures how long others take was there in one run and gone in the next. `test/clock.test.mjs` asks all of them twice, a second apart.
- **A pattern may run for three seconds, and nobody counts.** `/.+!(?!$)/` on 62,000 letters without a "!" begins again at every one of them. Nobody would have asked it about such a text, but in the crowd it was in, somebody else had that number in the code. After three seconds of silence the child was given up, and three copies in Next.js were gone without a word. In VS Code it depended on the computer. So how far a pattern may run is work like everything else (`far.mjs`).
- **A slice keeps all of the text it is from.** A function in Twenty hands back a quarter of a million letters each time, and four thousand such answers do not fit into a child. So we only kept their beginnings, and that did not help at all until the beginning was a copy (`brief` in `child.mjs`).
- **It stood next to a slow one.** Whoever had no time for a question cannot be certain about somebody who had. That was held against everybody who had ever been in a group with the two. Now only those count who are still together in the end (`isUnknown` in `child.mjs`).
- **`unshift` is one step and moves everything.** A loop with it ran into the stopwatch on a slow computer. So it costs as much as there is to move.
- **How many functions share a child must not depend on the computer.** Some of them remember who was asked before them, so eight cores used to give another result than two (`jobSize` in `survey.mjs`). And nobody else may be remembered: one flag that was only looked at now and then threw out the first question of whoever came next. A test asks everybody again in the opposite order.
- **Chance and the process are the same everywhere.** `node:crypto` rolls the same dice as `Math.random`, and the environment, the process number and the path of Node are made up (`jail.mjs`).
- **Every group starts its dice anew,** and a function that is too slow is dropped as a whole, never halfway.

About answers

- **An answer has sides that nobody looks at.** Two functions threw the same words, one with `status: 400` and one with `status: 422`. Two others put a mark on an error that `Object.keys` does not show, and a third one did nothing at all. So an answer also has its hidden parts, its class, and everything that is in an error (`hidden`, `classOf` and `restOfError` in `ser.mjs`).
- **To look into the question calls things as well.** `{ toJSON: () => 1 }` is called when the question is written down, and that only happens for the first one who gets it. So the callbacks are counted before (`answer` in `child.mjs`). Without that, nineteen flocks of n8n were gone.
- **Which one was called?** `view.open(id)` and `view.close(id)` pass on the same id and hand back nothing. So callbacks have numbers, and the answer says which ones were called (`whoRang` in `live.mjs`).
- **The answer is out, but it goes on.** `void save(x)` logs something a little later, `list.forEach(async …)` fills the list that was handed back already, and an error in there ends the process, because nobody catches it. All of that used to get lost, also when the function itself is not async. Now we wait until it is quiet. What is called after the answer, what becomes of the answer and of the question by then, and errors that nobody catches are all part of it (`wait` in `jail.mjs`, `read` in `child.mjs`).
- **A promise that we owe.** Nothing we hand in comes late, and our callbacks do not answer with a promise. So `if (await store.has(id))` and `if (store.has(id))` said the same, and so did one after the other and all at once, `Promise.all` and `Promise.allSettled`, and in Next.js the code before and after its params came as a promise. Now whoever waits for something that is no promise cannot be certain (`__repollyWait` and `Promise.resolve` in `jail.mjs`), and neither can an async function that calls something which should have answered with one (`owes` in `live.mjs`). Unless they are written the same, or there is nothing in their parameters that could have been a promise. `npm run bench:mutants -- --only=await --all` leaves out one `await` after the other and looks whether anybody notices. The better way is to hand in real ones: slow ones, and some that reject.
- **Answers written as JSON look alike when they are not.** Error, RegExp and URLSearchParams all become `{}`, and keys with `undefined` vanish. Always use `engine/ser.mjs`.
- **To look at an answer is to run code as well.** A getter can throw, never end or reach outside, and so can an iterator or a `toJSON`. So that happens under the same conditions as the question.
- **The JavaScript engine words its own errors by how the code was written.** We only compare their names. An error the code makes itself is compared with its message (`byHand` in `jail.mjs`).
- **A missing value may only be asked of functions that allow one.** Otherwise three functions agree because the one question that splits two of them was left out for the third. See `accepts`.
- **Nobody ever looked at that promise.** `save(slot)` in place of `await save(slot)` only shows when saving fails, and without a server it never gets that far. Two such functions in LobeChat were called copies of the ones that wait. So whoever drops a promise without asking it for anything cannot be certain either (`loose` in `jail.mjs`).
- **Not every number in the code is about what you are asking.** To tell `flat(3)` from `flat(4)` a list has to be five deep. The first try took every number in the function for a depth, and two real copies with a `slice(0, 20)` in them were asked about lists that go twenty deep. Nobody can look into those, so they were no longer certain. In a crowd it never showed, because there the numbers of the others were used as well. That is why the pair in the fixture takes something nobody else takes (`flats` in `mine.mjs`, `nested` in `random.mjs`).
- **The best copy may be out of reach.** The hook named the best one in the whole repo. For 4,115 of the 8,707 copies in the 30 projects that is one the file cannot import: in a package it does not depend on, or deep inside one that does not hand it out. See `reach.mjs`. `export` in front of a function says nothing about that, only the entries of the package do. What it says to import from is what people there write already, in 599 of 609 cases.
- **`npx` obeys the repo it stands in.** Langfuse asks for pnpm in `devEngines`, and `npx repolly` ended with `EBADDEVENGINES`. The hook ended with it as well, and a hook that fails is as silent as one that found nothing. `--prefix` with a folder outside the repo helps, and leaves the working folder alone. Write `~/` and not `~` for people: some shells on Windows pass it on as it is, and npm only knows the first one. `-g` does not: it finds nothing until somebody has installed the package for good. Try it with an empty npm cache.
- **With an option, the same. Without it, not.** See `agreeWithLess` in `survey.mjs`. So an optional parameter is also asked about with nothing in it, even when it is the only one.
- **It ran, and it never got anywhere.** `[...users].sort((a, b) => a.at.getTime() - b.at.getTime())` was only asked about lists of things without an `at`. It threw every time, just like the one that sorts the other way round, and every line of both had run. So every `return` has to come back at least once (`comesBack` in `prepare.mjs`).
- **What was in there at that moment.** `onStep(state); state.n++` and `state.n++; onStep(state)` hand out the same object, and when we look at it, it looks the same. So we write down what a callback is told when it is told (`calledWith` in `live.mjs`).
- **A question that does not count must not count anywhere.** When a function touches a package that is not installed, nobody is judged on that question. But the marks it had left behind still said that the branch had run, and so two functions that only differ in what they tell `js-yaml` were called certain (`throwOut` in `jail.mjs`).
- **A function that never says the same thing twice** has dice of its own or counts something. What sets two of those apart is not the question (`moody` in `child.mjs`).
- **Written twice is written twice.** Whoever only calls `clip()` is no copy of it. But two functions called `hasConfigExtension` that both only call the same third one are copies of each other, also when that third one is among them (`callers` in `cross.mjs`).
- **A function can belong to two flocks,** one for each number of arguments it can be called with. Two flocks only become one when everybody in them can be called in the same way (`joined` in `cross.mjs`).
- **Not every difference is one.** 0 and -0, `(a + b) / 3` and `a / 3 + b / 3`, `a - gap < b` and `a < b + gap`: people call that the same. So answers are compared without the last digits (`ser.mjs`), questions with many numbers in them are made of halves and quarters, which computers can add without rounding, and NaN is only asked about when the code mentions it (`random.mjs`).
- **Two sides of an edge.** Rounding to twelve digits does not help when one number is just below the edge and the other just above: `Math.hypot` says 9999.00005 and `Math.sqrt` 9999.00005001. The engine calls them different, so such a flock may be missed. But nobody is told that they no longer agree (`onlyRounding` in `print.mjs`).
- **The thing itself or a copy of it.** `{ ...x }` and `x` look the same as JSON. So do `bytes.slice(4)` and `bytes.subarray(4)`, which is a window on the bytes that went in, and `box.list.push(x)` and `box.list = [...box.list, x]`, where whoever still has the old list sees something else. A flock is split by that, but it is never reported as versions that drifted apart (`nature` and `brought` in `child.mjs`).
- **`{ writable: false }` is nothing that anybody sees.** So where somebody has used `Object.defineProperty`, we look (`traits` in `child.mjs`).
- **The same name, the same insides, and another class.** Two packages have a class `Point` with the same `x` in it, and a `double()` that is not the same. So the methods of what comes back have to be written the same (`methodsOf` in `ser.mjs`).
- **A table is a check too.** `NAMES[x] ?? x` has a yes and a no, and so has a table that the function builds itself (`tablesOf` in `prepare.mjs`).
- **A question that nobody can read is not the fault of whoever answers it.** One random object, twelve levels deep, was put to a crowd of 583 functions in n8n. It could not be written down completely, so all of them had "answers that cannot be looked into", and seventeen flocks were no longer certain. What is hard to read in the question does not count now (`aside` in `ser.mjs`), and what lies that deep is not asked (`deep` in `child.mjs`).
- **Whoever never says a word may still be a copy.** `checkValidCompodocJson` throws when something is missing that its type does not allow to be missing, so it never did. Two of those cannot be told from anything by asking. But when more than a line is the same, letter for letter and down to the same helpers, then so is what it does (`inWriting` in `cross.mjs`).
- **Its own name is not always its own.** `clearSearchResults(view)` calls `view.clearSearchResults()`, and `cancelSearch(view)` calls `view.cancelSearch()`. We take the name of a function out before we compare the texts, and then those two are the same, letter for letter. So only the name in front of its own brackets goes (`wording` in `child.mjs`).

About questions

- **Luck is not enough.** A pair that is told apart by one random question in a few thousand is told apart today and not tomorrow. `npm run test:luck` shows which ones. Then the question that does it has to be made on purpose, or at least far more often.
- **One entry is not the whole table.** `CODES.has(code)` said yes as soon as one of five codes had come up, and the sixth was only in one of the two functions. Now, once an entry has come up, all the others take its place in the same question (`swaps` in `child.mjs`), and a table with an entry that never had its chance makes it a maybe. Which tables stand still is decided by `standsStill` in `prepare.mjs`, and `lookUp` in `jail.mjs` watches them.
- **Cut first, or tidy up first?** `.replace(/^-+/, '').slice(0, 64)` and `.slice(0, 64).replace(/^-+/, '')` are the same until a long name begins with a dash. So long texts also come with something in front, and with a blank right before the cut (`long` in `probes.mjs`).
- **A check that always says the same is a question we did not find.** `name === current` in front of `/^[1-9]\d*$/.test(…)` looks like plain `name === current` until somebody asks about `app.1.log`. When the answer that never came is the easy one, the types leave no choice, and it does not count (`easy` in `prepare.mjs`).
- **What a helper says is a check as well.** `ranOut(error) || ranOut(error.cause)`: the second one never said yes, and nobody noticed, because we only knew checks by names like `test`, `includes` and `isOpen`. Now every call inside `&&` and `||` has to say both, if what it says is a yes or a no (`isSaid` in `prepare.mjs`). The same goes for comparisons, wherever their answer goes.
- **Limits hide far out.** Lists of at most 16 and at most 8 are the same for every short list, and so are safe integers and integers below 2 ** 53. Every number in the code is asked about: as a number, as the length of a text and as the length of a list.
- **Types cut short hide values.** `isLinear` and `isArrow` were the same as long as `"line"` was too deep to be read.
- **Two enums that happen to use the same numbers are not the same.** Numbers from an enum carry the names of that enum.
- **A type check only opens to a value with everything in its place.** Random objects never get that far. `expects.mjs` builds one from the code, and then breaks it one part at a time.
- **An error needs its code.** `error instanceof Error && SHAKY.has(error.code)` said no to 624 questions in a row, unless a random error happened to have a code from that table. So `expects.mjs` looks into tables as well (`listed`), and builds an error where the code wants an error (`asError`).
- **The right part on the wrong thing.** Two functions look for an object with `json` in it, and one of them takes an error for an object. An ordinary error does not tell them apart, because it has no `json`. So what the code hopes for also comes on an error, on an instance of some class and on an object without a parent (`dressed` in `expects.mjs`).
- **Exactly what is in there.** `hasCode(error, code)` only says yes when the second parameter is what the first one has inside, and a number in one may be a text in the other (`KNOWN` in `simple.mjs`, `inside` in `random.mjs`).
- **`(['"])(.*)\1` wants the same quote again.** Which one it was is only known when the whole text is there (`settle` in `patterns.mjs`).
- **15 minutes are not written anywhere.** There is only `CUTOFF + 5`, so sums of plain numbers are worked out (`total` in `mine.mjs`).
- **Patterns are often put together from pieces.** `spell.mjs` reads what it can: joined lists, `String.raw`, `fromCharCode`. A piece that comes in as a parameter is asked about together with that parameter. What cannot be read is looked up: a `new RegExp(…)` says what it became when it is used (`__repollyPattern` in `jail.mjs`).
- **Capitals are not that simple.** In Greek the last sigma of a word looks different, so it matters whether the spaces go before or after `toLowerCase`. `toUpperCase` and `toLocaleUpperCase` only differ in Turkish, paths only differ on Windows, and some dates only agree on UTC. Hence the trip to New York and every other question from abroad.
- **Hardly anything is given.** `hasUpdateIssueField` says yes when one of nine parts is there. We left out one at a time, and the random questions left out a few, so it said yes to 1,951 questions in a row. Now everything is left out at once, then all but one, and some of the random questions are nearly empty as well (`values` in `shapes.mjs`, `thin` in `random.mjs`).
- **What is made while a file loads is made at home.** `const money = new Intl.NumberFormat()` at the top of a file speaks the language of whoever is there, and it has to come along to Turkey (`travelling` in `jail.mjs`).
- **In a crowd of fifty nobody gets a word in.** The question pool of a large group is so wide that the words of one function hardly come up. So everybody is asked alone with its own words first, and whoever says something unusual leaves the crowd (`crowd` in `child.mjs`).
- **What the others do not take is never the topic.** Given a path alone, `key(path, id?)` hands it back, and so do thirty others. There was nothing to tell, and what it does with the id never came up, but only in large projects, where there is such a crowd. Now whoever takes more meets again without the others (`dull` in `cross.mjs`).
- **The clock stood still.** `© 2026` was the same as `© ${new Date().getFullYear()}`, every time. So 24 of the questions come once more, a year later and at every hour of the day (`inOtherYears` in `child.mjs`). Those can only tell functions apart. Nobody gets more certain because of them, since a few days are not the whole calendar.
- **A minute before it is over.** `exp * 1000 < Date.now()` and `exp * 1000 < Date.now() + 60_000` part ways for a token that is good for another half a minute, and no question was about that. `exp` counts seconds, and every moment we made up counted milliseconds. So whoever looks at the clock is asked about right now, and about as far from now as the numbers in the code say, in both (`times` in `probes.mjs`).
- **Every choice with every number.** `if (filter === 'under100') return count < 100` only shows its edge when both are right at once. So whatever can only be one of a few things is asked with every number and some of the words in the code (`choices` in `shapes.mjs`), and a yes also once as a no (`musts` in `probes.mjs`).
- **The limit is for all of it.** `JSON.stringify(x).length > 300` is about a text of 298, `${name}_idx` with at most 63 is about a name of 59, and `/^run_/` with at most 25 wants both. So texts come in all of those lengths (`short` in `probes.mjs`).
- **That a 6 came up does not mean that `i` was 6.** `SIZES[i]` in a function that writes "3 EB" has nine entries, and i comes out of a logarithm. We took the 6 that somebody passed as the number of decimals for it, so "EB" and "XB" were the same. Now an entry of a list has to come up by itself (`numbered` in `child.mjs`), and numbers go up to 1024 ** 8.
- **What the first one leaves for the second.** `&amp;lt;` becomes `<` or `&lt;`, depending on which of the two is replaced first (`nested` in `probes.mjs`). And `replace('/', '_')` is `replaceAll` until there are two of them. "??????" is "Pz8/Pz8/" in base64 (`often` in `probes.mjs`).
- **Three hours or three days.** Two functions in Langfuse take a date as a text and a moment as a number, and one of them says yes for three hours and the other for three days. Both have to be moments, close to each other, and that only came up by luck. Now two moments come as far apart as the code says, wherever there are two of them (`inTime` in `shapes.mjs`).
- **All three at once.** `(r * 299 + g * 587 + b * 114) / 1000 > 128` and `>= 128` only part ways for the grey in the middle. So every number in the question becomes the same one now and then (`evenly` in `shapes.mjs`).
- **`{ a: undefined }` has a key.** `{ ...defaults, ...options }` and `options.a ?? defaults.a` are the same until somebody hands in just that. People do, because their types allow it. We only ever left things out (`blank` in `shapes.mjs`).
- **The same name twice.** For `?page=1&page=2`, `get('page')` takes the first one and `Object.fromEntries` the last one. The same goes for cookies and for the lines of a file (`twice` in `probes.mjs`).
- **A name that the type does not know.** `metadataBoolean(metadata, key)` in Cline looks for a yes or a no, and its type has none. So it said nothing to all questions, except when chance added a part and asked for that very name (`namesIn` in `shapes.mjs`).
- **Sixty words, and not one more.** A list of questions about typed things takes sixty words from the code. The rest had no turn, and nobody said so: `getAttributeDefinition` in VS Code knows a hundred, and a `!==` in place of a `===` went unnoticed. Now there is another list with the next sixty, until there are none (`further` in `child.mjs`).
- **`() => 1` says the same about everybody.** Nobody has written down that `by` is a callback in `maxBy(list, by)`, so it got that one, and then the first of all is the largest and the smallest. Whoever calls a parameter, or hands it to `filter()`, takes a callback that says different things (`called` in `reads.mjs`).
- **Without types it is another language.** All our traps were in TypeScript. When we took the types away, repolly fell for 13 of them. So `reads.mjs` looks at what the code does with a parameter: `w * h` takes numbers, `new URL(x)` takes a text, a part that nobody has promised may be missing, and what `ruler.metrics()` answers has an `ascent` when somebody asks for it. `npm run bench:traps` asks every trap both ways now.
- **Two of them are the one that is meant.** `find` and `findLast` are the same until there are two, and `slice(-20)` shows nothing before there are 21 of the right kind (`twins` in `shapes.mjs`). And two moments that are the same show who comes first then.
- **The rest only matters when one part is right.** `filter.operator === 'equals'` comes first, and then it is about the member. So what the code compares a part with goes in there, and everywhere else every word has its turn (`settled` in `shapes.mjs`).
- **What stands next to each other in a table.** `error.includes(HEADLINES[code])` needs the headline in one parameter and its code in the other (`links` in `mine.mjs`).
- **`x.kind?.toLowerCase() === 'a'` is about `x.kind` as well.** We only knew plain comparisons, so one of three conditions was never right, and nobody saw the other two (`plainly` in `mine.mjs`).
- **There is something on the way, and it is nothing.** `a.b.c` in `{ a: { b: null } }` sets `!value || typeof value !== 'object'` apart from what looks just like it (`WAYS` in `values.mjs`).
- **What may be left out was asked in bad company.** `sortDates(a, b, direction = 'desc')` got its `'asc'` together with two things that had no date. Now the words from the code also come next to two moments and to more of the ordinary questions (`questions` in `shapes.mjs`).
- **Nearly the same.** Every `isEqual()` parts ways with some other one over `{ a: undefined }` and `{}`, or over `{ a: undefined }` and `{ b: 1 }` (`NEARLY` in `values.mjs`).
- **1 is between 0.8 and 1.2,** if one goes in steps of 0.4, and then `Math.round(1 / 0.4)` and `Math.floor((1 + 0.2) / 0.4)` do not agree (`STEPS` in `values.mjs`).
- **Nobody has 659706316958623.25 of anything.** That far out, `toFixed(1)` and `String()` do not agree about the last digit, and people call them the same. So large numbers are whole ones (`sane` in `random.mjs`).
- **What JavaScript itself stumbles over.** `"("` is no pattern, `"%"` cannot be decoded, and "/[\p{L}--[a-z]]/v" is only a pattern for whoever takes the letters at its end for what they are (`STUMBLES` in `values.mjs`).
- **`/a/` is a folder as well.** `path.startsWith(parent + '/')` knows nothing below it (`INSIDE` in `values.mjs`).
- **`object` is more than `{}`.** Lists, dates and errors are objects as well, and `isObject` functions part ways on exactly those.
- **The same thing twice.** `===` and a comparison of contents only differ when the same content comes in two pieces, and `indexOf` and a `Set` only when something is in the list twice.
- **Real values bring more than the type says.** A property too many, an empty key, JSON that starts with a BOM, a key called `constructor` that every object already has, a letter that arrives cut in half in two chunks of bytes. All of them have split a flock that looked fine.
- **What a helper hands back is another place to look.** `const payload = recordIn(event.data, 'payload')` is `event.data.payload`, and nobody asked about a blank text in there until the hopes went through the helper and came back out (`through` in `expects.mjs`).
- **Two ways to round.** `Math.round` goes up in the middle and `toFixed` goes away from zero, so -0.0625 sets them apart and 0.0625 does not (`MIDDLES` in `values.mjs`).
- **A text has to be right in two ways at once.** `"ai.tools":` fits the pattern but is not JSON, and a hundred x are longer than 32 but not a number. So what fits a pattern is made into JSON as well, and long texts also come in zeros (`material` in `probes.mjs`).
- **Dates are asked about from the year 1000 to the year 9999.** Before and after there are too many ways to write one, and two functions that part over the year 75 are the same to everybody (`isOurTime` in `values.mjs`).
- **One answer is no answer.** Two functions that said the same thing to every question they got may only have been asked the wrong ones. `same` and `diff` say so (`quiet` in `child.mjs`).
- **The strict ones get no questions.** One function takes anything, the other wants all thirty properties. What is made up for the first is hardly ever allowed for the second, and then ten questions decide. So everybody makes up questions within the types of their own (`meet` in `shapes.mjs`).
- **Some functions say nothing to almost everything.** `null` for every text, unless it is the address of a repository on GitHub. Servers and protocols in the code become addresses (`isHost`).
- **Dates have to be close to each other.** Two random moments are never on the same day, so nobody ever says "today".
- **Order depends on the language.** `sort()`, `localeCompare` and `Intl.Collator` agree on English words.
- **Types that share parts explode when they are written out.** One took more than 500 MB. Shapes are numbered and measured part by part (`number` and `size` in `shapes.mjs`). And `A & B` of two unions with hundreds of members each multiplies them, which kept Payload busy for four minutes (`MAX_PAIRS` in `types.mjs`).

About versions that no longer agree

- **Strangers agree most of the time.** Two tables of colours with no entry in common gave the same answer to 330 of 338 questions, because both say "neutral" to whatever they do not know. So what counts is how much two functions agree beyond luck, and whether they ever agree when one of them has something to say (`agreement` in `worth.mjs`).
- **The biggest group is not the biggest mistake.** The list used to start with the versions that most functions disagree on. In the first projects of other people those were on purpose, 38 against 6, and the three real mistakes stood at the bottom of fifteen.
- **A difference over nothing is rarely a mistake,** be it an empty text, a blank, or `null` here and `undefined` there. Unless the code was copied. Then somebody thought of the empty text in one place and not in the other, and that is exactly what we are looking for.
- **Different names, different jobs.** `mapGroqError` was copied from `mapMistralError` and changed on purpose. Hardly any pair with two names was a mistake, so they stand aside.
- **Lost in a crowd.** In Cline two functions called `stripAnsi` gave the same first answers as 48 others that hand most texts back as they are. The second round told the two apart, but by then they stood in a group of functions with nothing in common, and such a group is not worth showing. Namesakes always sit side by side now (`rivals`).
- **Everybody gets the same dice before we show what they say.** Otherwise one function that uses chance rolls a 3 and the other a 5, and that looks like a difference (`answers` in `child.mjs`).
- **Written the same, letter for letter.** Then the difference is in a helper or a table, and whoever only sees the two functions sees nothing (`unlike` in `cross.mjs`).

About the page

- **Whatever touches the text of the page in every picture makes it stutter.** Writing the counter and moving forty name tags sixty times a second cost 10 to 17 ms of style and layout each time. Now only what changed is written, and that is 0.3 ms.
- **The clouds were the slow part.** They are painted 640 pixels wide and stretched. Where a bird is gets worked out once for the bird and not once for each of its corners (`FLY` in `sky.js`). The birds themselves are cheap.
- **Transform feedback may not write into a buffer that is bound anywhere else.** WebGL refuses, and the birds stay where they were.
- **HTML makes one blank out of two.** `clean("a  b")` and its two answers looked the same on the page, and the blank was the whole point.
- **A hidden tab stops the clock.** The page counts the time that was drawn, not the time that went by.

About loading

- **Some files blow up when they load,** say because `DATABASE_URL` is not set, or because a class extends one from a missing package. Hence the net around every statement.
- **One bad line used to cost the whole file.** `const { a } = missing` throws, and everything below it was gone. A module that fails halfway leaves empty exports behind, and two functions that both find nothing look the same. So every right-hand side has a net of its own (`__repollySome` in `prepare.mjs`), and what a stand-in says is no answer (`STAND_IN` in `ser.mjs`).
- **All missing packages are the same stand-in,** so nobody may leave a trace on it. One file froze it, and 2,000 functions of Trigger.dev that came after could not load. Two files put their functions on it, and one of them answered with the functions of the other (`stub.cjs`, `__repollyHand` in `jail.mjs`).
- **A mark in the wrong place costs the whole file.** `more ??= import('./x')` has no room for one around the import, and `(all[name] as unknown) = 1` none around `all[name]`. Then esbuild cannot read the file, and everything in it is gone without a word. `npm run bench:marks` puts them into every file of the thirty projects and looks.
- **Scripts wait for things while they load.** `await main()` at the bottom of a file is held by a net as well, and what has not come after a hundred turns never will (`__repollyTryLater`).
- **esbuild promises variables that it has left out,** when a file passes types on as if they were values (`repair` in `bundle.mjs`).
- **CommonJS in ES modules.** `__dirname` and `__filename` are there in one file and not in the next. The bundle defines them.
- **`export = handlers` leaves no room for anything else.** esbuild refuses to hand out our functions next to it, so every file in n8n that was written like this was left out as a whole. It becomes `export default` when we want something from that file (`prepare.mjs`).
- **Some files only load when nothing else was loaded before them.** Those are asked again alone.
- **Asking esbuild's resolver from a plugin is slow.** Inside a package, hand back `undefined` and let it find its own way.
- **One file esbuild cannot read stops the whole bundle.** The files are then split in halves until the bad one is alone.
- **esbuild keeps what it has read.** With 17,000 files it ran out of memory, and then every half failed too. Files go in by 2,500, and esbuild starts anew after each part (`bundle.mjs`).
- **Two runs on the same repo at once** wrote over each other's bundles, and the result was nonsense that looked fine. Every run has a folder of its own now (`ix.slot`).
- **Generated files are full of copies on purpose.** `scan.mjs` skips them by the note at the top.

## What is missing

Async generators, classes, functions inside other functions, types that come from packages. Python and other languages.

The page under `docs/` shows code from the projects we measure, and runs 50 functions from Cline. `site/build.mjs` only copies code that is under MIT or Apache 2.0, and puts the licences next to it. Keep it that way.
