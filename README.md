<a href="https://datonefeed.github.io/repolly/">
  <picture>
    <source type="image/avif" srcset="https://raw.githubusercontent.com/datonefeed/repolly/main/site/film.avif">
    <img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/film.webp" width="100%" alt="Every bird is one of the 60,299 functions of VS Code that were run. repolly asks all of them the same questions, and 1,011 of them fly together, because they always give the same answer.">
  </picture>
</a>

<h1 align="center">repolly</h1>

<p align="center">
  <b>This function already exists.</b><br>
  repolly finds duplicate functions in JavaScript and TypeScript by running them.<br>
  It asks them all the same questions and compares the answers.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/repolly"><img src="https://img.shields.io/npm/v/repolly?style=flat-square&labelColor=101c3a&color=1c4fd0&label=npm" alt="npm"></a>
  <a href="https://github.com/datonefeed/repolly/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/datonefeed/repolly/test.yml?style=flat-square&labelColor=101c3a&color=0b8a55&label=Linux%2C%20macOS%2C%20Windows" alt="Tests on Linux, macOS and Windows"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-cc1a33?style=flat-square&labelColor=101c3a" alt="MIT licence"></a>
</p>

<p align="center">
  <a href="https://datonefeed.github.io/repolly/"><b>Fly through VS Code</b></a> ·
  <a href="#for-claude-code-and-other-agents">For Claude Code</a> ·
  <a href="#how-sure-is-it">How sure is it?</a> ·
  <a href="README-vi.md">Tiếng Việt</a>
</p>

```
npx repolly
```

No config, no account, no AI. Nothing leaves your computer. When it is done it opens your own sky: every bird is one of your functions, and the ones that fly together do the same. Needs Node 22.13 or newer. If npm says `EBADDEVENGINES`, your repo asks for another package manager: `npx --prefix ~/ repolly`.

## What it finds in projects you know

<p align="center">
  <a href="https://datonefeed.github.io/repolly/#vscode"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/vscode.webp" width="32.6%" alt="VS Code: 1,011 of 60,299 functions already existed"></a>
  <a href="https://datonefeed.github.io/repolly/#n8n"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/n8n.webp" width="32.6%" alt="n8n: 981 of 33,101 functions already existed"></a>
  <a href="https://datonefeed.github.io/repolly/#mermaid"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/mermaid.webp" width="32.6%" alt="Mermaid: 406 of 14,028 functions already existed"></a>
  <a href="https://datonefeed.github.io/repolly/#cline"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/cline.webp" width="32.6%" alt="Cline: 323 of 6,652 functions already existed"></a>
  <a href="https://datonefeed.github.io/repolly/#supabase"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/supabase.webp" width="32.6%" alt="Supabase: 109 of 3,698 functions already existed"></a>
  <a href="https://datonefeed.github.io/repolly/#storybook"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/storybook.webp" width="32.6%" alt="Storybook: 141 of 4,502 functions already existed"></a>
  <a href="https://datonefeed.github.io/repolly/#strapi"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/strapi.webp" width="32.6%" alt="Strapi: 116 of 2,710 functions already existed"></a>
  <a href="https://datonefeed.github.io/repolly/#next.js"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/next.js.webp" width="32.6%" alt="Next.js: 72 of 3,484 functions already existed"></a>
  <a href="https://datonefeed.github.io/repolly/#ai"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/ai.webp" width="32.6%" alt="Vercel AI SDK: 193 of 4,975 functions already existed"></a>
  <a href="https://datonefeed.github.io/repolly/#twenty"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/twenty.webp" width="32.6%" alt="Twenty: 327 of 9,920 functions already existed"></a>
  <a href="https://datonefeed.github.io/repolly/#excalidraw"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/excalidraw.webp" width="32.6%" alt="Excalidraw: 19 of 1,585 functions already existed"></a>
  <a href="https://datonefeed.github.io/repolly/#astro"><img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/astro.webp" width="32.6%" alt="Astro: 46 of 1,698 functions already existed"></a>
</p>

These are good projects. It happens to every codebase that more than one person, or more than one agent, writes. In all 30 projects we measured, 7,115 of 246,656 functions were there already. [Fly through every one of them](https://datonefeed.github.io/repolly/)

## What it does for you

### What is in here twice?

<img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/copies.webp" width="100%" alt="56 functions in VS Code give one answer. They have 12 names, and 4,066 questions could not tell them apart.">

It does not matter how a function is written or what it is called, because repolly compares answers and not text. It asks functions, methods of classes, functions in objects and functions inside other functions. The first run takes a minute or two in a project of ordinary size, and longer in a very large one: 42 minutes for the 100,000 functions of VS Code, on a computer with four cores. The other commands build on it and only ask what changed.

<details>
<summary>These two are both in Next.js, have not one line in common, and gave the same answer to 3,568 questions</summary>

```ts
function splitAppPath(appPath: string): string[] {
  return appPath.split('/').filter(Boolean)
}
```

```ts
export function splitPathnameIntoParts(pathname: string): Array<string> {
  const parts: Array<string> = []
  let start = 0
  for (let i = 0; i < pathname.length; i++) {
    if (pathname.charCodeAt(i) === 47 /* '/' */) {
      if (i > start) {
        parts.push(pathname.slice(start, i))
      }
      start = i + 1
    }
  }
  if (start < pathname.length) {
    parts.push(pathname.slice(start))
  }
  return parts
}
```

</details>

### Do the copies still agree?

<img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/disagree.webp" width="100%" alt="isObject([]) is false in 59 places and true in 19 places of VS Code.">

Look at these first. Somebody fixed one copy and did not know about the others. In VS Code:

| Ask it this | and it says | but elsewhere |
|---|---|---|
| `isObject([])` | `false` in 59 places | `true` in 19 |
| `isAbortError({ code: "ABORT_ERR" })` | `false` in 3 places | `true` in 1 |
| `isTokenCount(1.5)` | `false` in 7 places | `true` in 5 |
| `isLoopbackHost("::1")` | `true` in 1 place | `false` in 1 |
| `base64Encode("Đà Nẵng")` | `"EOAgTrVuZw=="` in 2 places | `throws InvalidCharacterError` in 1 |

Not every one of them is a mistake. We read [200 of them in 18 projects](bench/review.md#versions-that-no-longer-agree): about one in five looks like a mistake, half could be either, and the rest is on purpose. The likely ones come first, and what is rarely a mistake stands aside, at the end of the page. When two versions are written the same, letter for letter, the page shows the helper or the table that makes the difference.

### What did my change really change?

<img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/diff.webp" width="100%" alt="A commit in the AI SDK called refactor: consolidate duplicate isRecord type guards. After it, validateExtractionAnswers gives back undefined where it used to throw.">

```
npx repolly diff          # against the last commit
npx repolly diff main     # the whole branch
```

`git diff` shows which lines changed. This shows which answers changed, also in functions you did not touch but that use what you edited. After a good refactoring the list is empty.

The commit in the picture is [real](https://github.com/vercel/ai/commit/958a7bf14). One of the copies had been stricter than the others: for that one, an `Error` was not a record. We tried it on 300 more commits from six projects that call themselves refactor, simplify, clean up or the like. 63 of them changed an answer.

### Is there one already?

<img src="https://raw.githubusercontent.com/datonefeed/repolly/main/site/pictures/find.webp" width="100%" alt="9 functions in VS Code already turn Hello, World! into hello-world.">

```
npx repolly find "HI" "hi" --and " OK " "ok"     # match both examples exactly
npx repolly --include docs --exclude legacy      # folder names at any depth
npx repolly find "Hello, World!" "hello-world"    # by example, not by name
npx repolly check                                 # did I just write something again?
npx repolly same slugify src/new.ts:toSlug        # do these two do the same?
```

Repeat `--include` or `--exclude` for more folders. They are names, at any depth, and leaving out wins over taking in. Hidden folders, `node_modules` and files like `*.test.ts` stay outside. The other commands use what the last scan was told, and a scan without them goes back to the usual ones.

### Take them out, please

```
npx repolly fix --dry-run      # goes through with it, and writes nothing
npx repolly fix                # writes it, and commits nothing
npx repolly fix isValidEmail   # only this one
```

That is what it says in Supabase, where the check of an email address is written twelve times:

```
$ npx repolly fix isValidEmail --dry-run

  12 copies would go, and 44 lines with them. 13 files.

    12×  isValidEmail  now only in apps/www/lib/is-valid-email.ts

  Not one answer changed. 14,388 questions, once with the copies and once without them.
  12 functions that use them cannot be asked, so read those.
  TypeScript has nothing new to say about 13 files.
```

It keeps the best copy, puts imports where the others were, and takes away what nobody needs any more. Then it asks everything that has changed, and everything that uses it, once more. If one answer is different, that copy stays where it was. No file is written before all of them have come through.

It would rather leave a copy than do something you have to take back. In the 30 projects it takes out 1,040 of the 7,115 copies, and 6,022 lines with them. That took ten million questions, and not one answer changed. What stays, stays for a reason, and it tells you which: the name means something else, the file does something as soon as somebody imports it, one belongs to the server and the other to the browser, one package does not depend on the other.

Two of a kind on purpose? Write `// repolly-ignore: they belong to two teams` above one of them, and nobody mentions it any more.

## For Claude Code and other agents

Agents write helpers that are already there, because they cannot see the whole repo. repolly tells them.

```
/plugin install repolly --marketplace datonefeed/repolly
```

That gives Claude a skill, so it asks `repolly find` before it writes a helper and `repolly diff` after a refactoring, and a hook that speaks up in the background when Claude has just written something again. The hook only ever says something when there is something to say. It starts to work after the first run of repolly in a repo, and says so once if nobody has done that yet. Together they take about 70 tokens of a session until they are needed. [What the plugin runs and sends](plugin/README.md)

For Codex, Cursor and other agents that read skills: `npx skills add datonefeed/repolly`

<details>
<summary><b>On every pull request</b></summary>
<br>

It says at the line when a new function exists already, and lists on the summary page which answers the change has changed. After a pull request called "refactor" there should be none. No token, no account, nothing leaves the runner.

```yaml
# .github/workflows/repolly.yml
name: repolly
on:
  pull_request:
  push:
    branches: [main] # so that pull requests find what everybody said the last time, and are quick
permissions:
  contents: read
jobs:
  repolly:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 2
      - uses: datonefeed/repolly@v0.4.0
        with:
          fail: false # only notes. Without this line a new copy fails the run
```

</details>

## How it works

1. It reads the types and the code to see what a function takes, and which part of it the function really looks at. So a function on `User` can meet one on `Customer`.
2. It makes every file loadable on its own. No `npm install`, no build, no database.
3. It asks. First everybody gets the same questions. Whoever answers alike is questioned together: about every word, number and pattern in their own code, about values that nearly fit, in Turkish, on Windows, in New York, and then at random, close to where the answers get unusual. Callbacks have moods as well: they fail, take their time, or change something while somebody is waiting.
4. Whoever never disagrees is a flock.

[AGENTS.md](AGENTS.md) has the long version, with everything that went wrong on the way.

## How sure is it?

Same answers are strong evidence, not a proof. repolly calls two functions copies only if every part of their own code ran, every check in it said yes as well as no, every entry of every table came up, nothing was remembered between calls, and every answer could be read. If any of that is missing it says "seems to do the same", and `repolly fix` leaves it alone. It does not count 0 and -0 as a difference, nor the last digits of a rounded number, nor `NaN` when the code never mentions it.

We tried to prove it wrong in three ways:

- **By asking more.** Every flock in the 30 projects got 20,000 more random questions. That broke three of the 3,146 that 0.1.0 had found, the last one over [an error that has a property called `json`](https://github.com/datonefeed/repolly/issues/11). It broke one of the 4,243 that this version finds, over the last digit of a length of eight million million.
- **By reading.** We read the code of 961 flocks in projects repolly had never seen, all of them written in more than one way. 21 were wrong, which is 1 in 46, and always for something rare: a Greek word, a family of emoji, a number with 33 digits. Each of them is a test now. When methods came along we read 719 more: 22 were wrong, and that is repaired.
- **By setting traps.** We wrote 1,264 pairs of functions that look like copies and are not: a token that is good for another half a minute, the first cookie of that name or the last. This version falls for none, with or without their types, and [we are waiting for yours](bench/traps/README.md).

[What was wrong with them](bench/review.md)

Read the code before you merge two functions. Sometimes they only happen to agree today.

## Is it safe?

It runs code from your repo, so it locks that code in: a process of its own that cannot write files, start programs or see the rest of your disk. On Linux, and everywhere from Node 25 on, it has no network either. The clock, chance, the file system, the browser and `process.exit` are replaced. [SECURITY.md](SECURITY.md) has the details. Still, do not point it at a repo whose tests you would not run.

## What it does not do yet

React components, and anything that needs the network, the disk or the screen. In the 30 projects it could ask half of all functions, 246,656 of 489,374. Every run says how many were left out, and why. Other languages than JavaScript and TypeScript are not there yet.

## Prove it wrong

Two functions that repolly calls the same although they are not: that is the best thing anybody can send. Run it on your repo and read a flock. If you find an input that tells two of its functions apart, [open an issue](https://github.com/datonefeed/repolly/issues/new?template=wrong-flock.yml). It becomes a test, from then on every repo is asked that question, and your name goes here.

Or [set a trap](bench/traps/README.md): write two functions that somebody could take for the same and that are not, and see whether repolly falls for them. It knows 1,300 of them by now.

| Who | What repolly had not thought of |
|---|---|
| You? | |

The ones we found ourselves are [written down](bench/review.md), from Greek letters to families of emoji.

## Contributing

There are [small tasks](https://github.com/datonefeed/repolly/labels/good%20first%20issue) that say which file to open and when they are done. [CONTRIBUTING.md](CONTRIBUTING.md) has the rest. And show us your sky in [Show and tell](https://github.com/datonefeed/repolly/discussions/categories/show-and-tell).

MIT. The website runs 50 functions from [Cline](https://github.com/cline/cline), under the Apache License 2.0.
