#!/usr/bin/env node
const [major, minor] = process.versions.node.split('.').map(Number)
if (major < 22 || (major === 22 && minor < 13)) {
  console.error(`repolly needs Node 22.13 or newer. This is ${process.version}.`)
  process.exit(1)
}
const run = async () => {
  const { main } = await import('../lib/cli.mjs')
  process.exitCode = await main(process.argv.slice(2))
}

// To read a large repo is to make millions of small objects, and Node is thrifty with the room it has for them. With more
// of it the reading takes a third less time, and the largest repos fit in at all. That can only be said when Node starts,
// so it starts once more. The hook does without, because it has to be quick.
const SHORT = /^(hook|help|-h|--help|-v|--version)$/
if (process.env.REPOLLY_ROOM || SHORT.test(process.argv[2])) {
  // Whoever started us is gone without a word, and nobody waits for an answer any more.
  const { ppid } = process
  if (process.env.REPOLLY_ROOM === String(ppid))
    setInterval(() => process.ppid !== ppid && process.kill(process.pid, 'SIGTERM'), 2000).unref()
  await run()
} else {
  const [{ spawn }, { totalmem }] = await Promise.all([import('node:child_process'), import('node:os')])
  // A container has less than the computer it is on.
  const room = Math.min(totalmem(), process.constrainedMemory() || Infinity) / 2 ** 20
  const said = [process.env.NODE_OPTIONS ?? '', ...process.execArgv].join(' ')
  const flags = [
    ['--max-old-space-size', Math.round(room * 0.6)],
    ['--max-semi-space-size', room > 6000 ? 128 : 32],
  ]
  const more = flags.filter(([name]) => !said.includes(name)).map((f) => f.join('='))
  const child = spawn(
    process.execPath,
    [...process.execArgv, ...more, process.argv[1], ...process.argv.slice(2)],
    { stdio: 'inherit', env: { ...process.env, REPOLLY_ROOM: String(process.pid) } },
  )
  for (const name of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(name, () => child.kill(name))
  child.on('error', run)
  child.on('exit', (code, signal) => (process.exitCode = code ?? (signal ? 1 : 0)))
}
