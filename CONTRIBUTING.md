# Contributing

You do not have to write code to make repolly better. This is what helps, the quickest first.

## Prove it wrong

Run it on a repo you know, open a flock and read the code. If you find an input on which two of its functions give different answers, [send it](https://github.com/datonefeed/repolly/issues/new?template=wrong-flock.yml). Nothing is worth more here: the question that was missing becomes a test, and from the next version on it is asked in every repo. Your name goes on [the list](README.md#prove-it-wrong).

## Set a trap

Write two functions that somebody could take for the same, and that are not. [bench/traps](bench/traps/README.md) has 1,000 pairs like that, from `>` and `>=` to a token that is good for another half a minute. Add yours and run `npm run bench:traps`. If repolly falls for it, open a pull request with nothing but the pair.

## Show what it found

Post a picture of your sky in [Show and tell](https://github.com/datonefeed/repolly/discussions/categories/show-and-tell), or the strangest two functions that turned out to be the same.

## Take a small task

The issues with the label [good first issue](https://github.com/datonefeed/repolly/labels/good%20first%20issue) say which file to open and when the task is done. Leave a comment before you start, so that nobody writes the same thing twice.

## Build one of the big ones

[Help wanted](https://github.com/datonefeed/repolly/labels/help%20wanted) has the parts that are missing: methods of classes, real promises for async functions, other languages. Open a draft pull request early, so that we can talk about the way before you have gone all of it.

## Working on the code

    npm install
    npm test                         # about four minutes
    npm run bench -- excalidraw      # a real repository, compared with the expected result

[AGENTS.md](AGENTS.md) explains how a run goes from file to file, the rules that must hold, and the traps we fell into. It is written for people as much as for coding agents. Code from an agent is welcome, as long as you have read it and can answer questions about it.

Three things matter more than the rest:

- **A wrong flock is worse than a missed one.** No condition gets looser to find more.
- **A wrong flock becomes a test first,** and is fixed after that.
- **When flocks come or go in the bench, read the code of every one of them** before you save the new result with `--accept`.

We are [kind to each other](CODE_OF_CONDUCT.md).
