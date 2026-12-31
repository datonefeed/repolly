# repolly for Claude Code

Claude writes helpers that are already in your repo, because it cannot see all of it. This plugin tells it.

    /plugin install repolly --marketplace datonefeed/repolly

It works in JavaScript and TypeScript repos and needs Node 22.13 or newer.

## What it adds

- **A skill.** Before Claude writes a helper function it asks `repolly find` for one that already turns this input into that output. After a refactoring it asks `repolly diff` which answers changed. It also knows how to clean up duplicates one group at a time.
- **A hook.** After Claude has written or edited a file, repolly looks in the background whether there is a new function in it that does the same as an old one. If so, and if that file can import the old one, it tells Claude where it is. Otherwise it says nothing. It needs one run of repolly in your repo to compare with, one in every worktree, and another one after an update. If that is missing it says so, once, and does nothing until then.

## What it runs, sends and stores

- Both of them run `npx -y repolly@0.4.1`. The first time, npx downloads that version of [the npm package](https://www.npmjs.com/package/repolly) and the two packages it is built on, esbuild and typescript, from registry.npmjs.org. After that nothing goes over the network.
- repolly runs functions from your repo, in a locked process that cannot write files or start programs. [SECURITY.md](https://github.com/datonefeed/repolly/blob/main/SECURITY.md) says how the lock works. Do not use it on a repo whose tests you would not run.
- Your code, the questions and the answers stay on your computer. No account, no telemetry, no AI calls of its own. The results are kept in a cache folder of your user account, outside the repo.

Everything else is in [the README of repolly](https://github.com/datonefeed/repolly#readme). MIT.
