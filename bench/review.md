# Read one by one

`npm run bench:doubt` asks every flock 20,000 more questions. One of the 4,244 flocks of 0.4.0 fell apart, over a sum of eight million million: 7943282347240 for one and 7943282347243 for the other, because they add in another order. We let that pass. Of the 3,276 flocks of 0.2.0 none did. Of the 3,146 that 0.1.0 had found three fell apart: over a point whose height is `NaN`, over [an error with a property called `json`](https://github.com/datonefeed/repolly/issues/11), and over 659706316958623.25, which `toFixed(1)` rounds up and `String` does not.

That finds a wrong flock only if some question can find it, so it says little about the kinds of question that nobody thought of. Reading does.

So we took projects one after the other and read the code of every flock whose functions are written in more than one way. The others only differ in layout, so there is little to get wrong. The reading was done by Claude, the AI that also wrote most of this code, and not by a person. If you find a wrong one it did not see, [please send it](../CONTRIBUTING.md).

A flock counts as wrong when there is anything its types allow on which two of its functions give different answers, however unlikely it is that somebody passes it.

## Projects nobody had looked at before

What was wrong was fixed before the next group.

| | read | wrong |
|---|--:|--:|
| Twenty, Strapi, Supabase, Cal.com, Immich | 128 | 4 |
| Directus, Medusa, Novu, AFFiNE | 141 | 4 |
| webpack, Playwright, Storybook, Next.js | 96 | 3 |
| Grafana | 52 | 2 |
| Mermaid, Remotion, Vite, Hono, Prettier, Continue, Dub, Outline and three small ones | 182 | 1 |
| Backstage, Sentry, Home Assistant, Signal | 77 | 3 |
| Formbricks, Langfuse, Inbox Zero, Trigger.dev, Better Auth, the MCP SDK, goose, Documenso | 285 | 4 |
| **Together** | **961** | **21** |

That is 1 in 46 of the flocks that are written in more than one way, and 1 in 71 in the last group. Expect about the same in yours. It will never be none, because every project does something the others do not.

The questions went on changing after that, and about 60 new flocks turned up in projects that had been read already. We read those as well. One was wrong.

## Methods

0.4.0 asks methods and functions inside other functions, and that is another kind of flock. While that was being built we read 719 of the new ones in the 30 projects. 22 were wrong, 1 in 33: over a limit that the class had set for itself, over a table or a number that stood a few files away, over something that was remembered in between. Each of those is a test or a trap now, or stands [further down](#what-we-let-pass).

After that nobody has read all of them again, only those that came with a later change. The last ones were right.

## What was wrong with them

The two functions gave the same answer, except

- for the order of two words in another language than English (twice)
- for a long row of family emoji, where one cuts through the middle of a family and the other does not
- for a meeting that starts in 10 to 15 minutes
- for an object with a property that its type does not mention, which one keeps and the other drops (twice)
- for an amount in Canadian dollars, `CA$` for one and `$` for the other
- for something JSON cannot write, like a function or an object that contains itself
- for JSON with comments, or with a comma too many
- for `NaN` inside a list of arguments
- for a letter that arrives cut in half, in two chunks of bytes
- for a group that is called `constructor`
- for `Math` and `arguments`, which are plain objects to one and not to the other
- for YAML: the package that writes it was not installed, and repolly had not noticed that it never heard this part
- for two boxes that just touch, because 0.5 - 0.4 is a little less than 0.1 (we would let this one pass today, see below)
- for `..` written as `%2e%2e`, which only one of them saw through
- when somebody changes what came back, because one of them hands out a frozen object
- always, but a file with settings had failed to load, so both of them only ever crashed
- for the signature of a mail program, which one of them takes out. A helper puts that pattern together, so it was nowhere to be read in the code
- for Greek words with a space between them, because in Greek the last letter of a word looks different when it is a small sigma
- for a text of JSON that has one certain name in it
- for a number with more than 32 digits

Every one of these is a question now, and a test in `test/engine.test.mjs`. The next project will have others.

## What reading did not see

0.1.1 looks closer. It also compares the class of an error and everything in it, the class of what comes back and its hidden parts, and which callback was called. Every entry of a table has to come up, and what a helper says inside `&&` and `||` has to be a yes as well as a no. Seven of the 3,146 flocks fell apart, and all seven had been wrong. Four of them we had read and called right:

- twice in VS Code, two functions that throw the same words, but each of them an error of its own class
- two more in VS Code that hand back the same thing, but as two different classes
- two checks in n8n for something with a `json` in it, where one takes an error for an object and the other does not. Asking 20,000 more questions had found that one as well

The other three are written the same, letter for letter, but for one word that happens to be the name of the function: `memo.issue` in a function called `issue`, and `memo.labelled` in one called `labelled`. We used to take that word out before we compared the texts.

On the way to 0.1.1 another 42 flocks turned up that are written in more than one way. We read them, and three were wrong:

- a list of error codes in LobeChat had one code more than the other, and a note above it says that they have to stay the same
- two functions in n8n that make a short name out of a title. One takes away a dash in front before it cuts, and the other after
- two functions in Trigger.dev called `isTimeoutError`, one of which also looks at the cause of an error

Those are questions now, too.

## Setting traps

Reading only finds what is wrong in the projects one reads. So for 0.2.0 we went the other way round and wrote pairs of functions that look like copies and are not, one corner apart each. There are 953 of them that repolly can ask, and 28 pairs that are the same, so that nobody passes by saying "different" to everything. `npm run bench:traps` sets them all, and then once more without their types, as if somebody had written them in JavaScript.

0.1.1 called 77 of the pairs the same, and 88 without types. It had never asked

- about right now, or a moment as far from now as the code says: `exp * 1000 < Date.now()` and `exp * 1000 < Date.now() + 60_000`
- in another year, so `© 2026` was the same as `© ${new Date().getFullYear()}`
- about a text that has the same name in it twice. Some take the first `page` in `?page=1&page=2` and some the last
- about `{ a: undefined }`, which has a key and nothing in it
- about three numbers that are all the same: `(r * 299 + g * 587 + b * 114) / 1000` is only just 128 for one grey
- about lists that are more than six lists deep, or bytes that start with a byte order mark
- with a callback that says different things, when nobody had written down that it is one. The largest and the smallest by `fn` were the same
- about more than sixty of the words in the code, when its parameters were objects
- about a list of exactly ten while the other half of the condition says no, as in `user.vip || items.length > 10`. That came up by luck, or not at all
- about a list, when there were no types and all the code did with it was `list[i].price`. It took that for a letter of a text, and a letter costs nothing

and it had not looked at

- what a function does when its answer is out already, like a line in the log that comes a moment later
- whether what comes back is a window on the bytes that went in, or has bytes of its own
- whether a list that went in got one more item, or was replaced by a longer one
- the methods of what comes back, when two classes have the same name
- what was in an object at the moment a callback got it
- whether a `return` ever came back, or threw every time
- the exit code, or whatever else is left behind besides the answer
- how many cores the computer has, which is not something that a function knows

Now it falls for none of them. That says less than it sounds, because these are the traps we could think of. [Yours](traps/README.md) are the ones that count.

## Projects it was tuned on

Before that, the same was done with VS Code, LobeChat, n8n and Payload while the questions were still being worked out: about 730 flocks read, 28 of them wrong. Those are the tests called "does not fall again for what it once got wrong in …".

## Versions that no longer agree

Here there is no right or wrong, only worth a look or not. So we read 200 of the likely ones in 18 projects, both versions and what is around them, and sorted them into three piles. Again it was Claude who read them.

| | read | looks like a mistake | could be either | on purpose |
|---|--:|--:|--:|--:|
| Strapi | 17 of 17 | 11 | 5 | 1 |
| Trigger.dev | 18 of 18 | 4 | 10 | 4 |
| assistant-ui | 18 of 19 | 3 | 10 | 5 |
| Grafana | 12 of 12 | 3 | 7 | 2 |
| Twenty | 11 of 11 | 2 | 7 | 2 |
| Payload | 10 of 10 | 3 | 5 | 2 |
| tldraw | 7 of 7 | 1 | 3 | 3 |
| Supabase | 6 of 6 | 1 | 3 | 2 |
| Better Auth | 5 of 5 | 3 | 1 | 1 |
| webpack | 5 of 5 | 0 | 3 | 2 |
| goose | 5 of 5 | 1 | 2 | 2 |
| Backstage | 4 of 4 | 2 | 0 | 2 |
| Astro, Excalidraw, Prettier, the MCP SDK | 5 of 5 | 0 | 2 | 3 |
| LobeChat | 42 of 132 | 8 | 22 | 12 |
| n8n | 35 of 86 | 6 | 18 | 11 |
| **Together** | **200 of 342** | **48** | **98** | **54** |

- **Looks like a mistake:** one version lacks something the other one has, and nothing around it says why. Somebody fixed a crash in one of two copies, a list passes for an object, a type is missing from one of two lists.
- **Could be either:** `formatCost(0)` is `$0` here and `$0.000000` there. Only somebody who knows the project can say.
- **On purpose:** `text` for Linear and `text` for Google Calendar, or a difference that nobody would ever run into.

Of LobeChat and n8n we read the first six and a number of others picked by chance. If the rest is like those, one in five looks like a mistake, half could be either, and a bit less than a third is on purpose. The order helps: among the first six of every list it is one in three, and one in four or five on purpose.

The rules for what is shown and in which order were made while reading VS Code, Mermaid, Storybook, Next.js, Playwright, Cline, Formbricks, Inbox Zero, opencode, Langfuse and the AI SDK. Those are not in the table, because one always does well on what one has practised with. There it was one in six.

## Changing one small thing

`npm run bench:mutants` goes the other way round. It changes one small thing in a function, a `<` into a `<=` or a 5 into a 6, and looks whether repolly still calls it the same as before. For 0.2.0 we did that in all 30 projects.

| What was changed | times | noticed | not sure | missed |
|---|--:|--:|--:|--:|
| a text gets one letter more | 10,555 | 81% | 18% | 1% |
| `x.price` becomes a part that is not there | 8,205 | 71% | 28% | 0.3% |
| `===` becomes `!==` | 6,833 | 88% | 12% | 0.04% |
| `&&` becomes `\|\|`, or `??` becomes `\|\|` | 5,820 | 78% | 17% | 5% |
| a number becomes the next one | 5,363 | 84% | 15% | 2% |
| an early `return` is left out | 4,369 | 77% | 20% | 3% |
| `trim` becomes `trimEnd`, `find` becomes `findLast` | 3,944 | 74% | 16% | 9% |
| a `!` is left out | 2,759 | 83% | 17% | 0.04% |
| `+` becomes `-`, `*` becomes `/` | 2,419 | 88% | 12% | 1% |
| `null` becomes `undefined` | 1,895 | 77% | 19% | 4% |
| `true` becomes `false` | 1,822 | 76% | 23% | 0.4% |
| `<` becomes `<=` | 1,668 | 73% | 19% | 8% |
| a pattern gets looser | 1,303 | 87% | 8% | 5% |
| `?.` becomes `.` | 1,253 | 76% | 18% | 6% |
| a `trim()` or a `toLowerCase()` is left out | 778 | 88% | 9% | 2% |
| `[...list]` becomes `list` | 377 | 79% | 16% | 6% |
| an `await` is left out | 321 | 14% | 86% | 0% |
| **Together** | **59,684** | **79%** | **18%** | **2%** |

"Not sure" means that it would say "seems to do the same", mostly because part of the code never ran, or because it waits for something that only comes from a server.

We took a hundred of the missed ones by chance and read them. Ninety change nothing: `list ?? []` and `list || []` are the same, because a list is never false, and `i <= text.length` only goes one round further to find nothing there. The other ten do change something, but only for a stream with two events in it, for a name in front of a mail address that is empty, or for a changelog where `Minor Changes` count before version 1.0.0 and not after it. So repolly would have called about one change in four hundred the same although it is not.

## In the opposite order

`npm run bench:order` asks everybody twice, the second time in the opposite order. Then nobody should say something else, because who was asked before is none of their business. In the last measurement 480 of 186,143 functions did. Nearly all of them remember something themselves, like a cache or a counter, and repolly knows that and calls none of them certain. 29 more remember something further away, in another part of the same repo.

## What we let pass

Some things tell many of these functions apart, and nobody passes them on purpose or cares: functions and lists with extra properties, `NaN` where the type says `number` and the code never mentions it, half of a surrogate pair, 0 and -0, dates before the year 1000 or after 9999, and the last digits of a number that had to be rounded. We do not count those.
