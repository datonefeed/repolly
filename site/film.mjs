// Makes the film for the README, picture by picture, from the measurement of VS Code. Needs Playwright and ffmpeg:
//   npm install --no-save playwright && npx playwright install chromium
//   node site/film.mjs                            writes film.avif, film.webp and film.mp4
//   node site/film.mjs --still=1,5.5 --out=/tmp   only these moments, as PNG
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chosen, fetchRepo } from '../bench/repos.mjs'
import { load, overlay } from '../lib/index.mjs'
import { hear } from '../lib/find.mjs'
import { answer } from '../lib/print.mjs'
import { fill, js, pageData } from '../lib/report.mjs'

const HERE = fileURLToPath(new URL('.', import.meta.url))
const arg = (name, other) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? other
const OUT = arg('out', HERE)
const FPS = 24
mkdirSync(OUT, { recursive: true })

const [repo] = chosen(['vscode'])
const ix = load(fetchRepo(repo))
if (!ix) throw new Error('VS Code has not been measured yet: npm run bench -- vscode')
// What does every function of VS Code that takes one text say to this one?
const said = await hear(await overlay(ix), 'Hello, World!')
const data = pageData(ix)
const number = new Map(data.fns.map(([file, name, line], i) => [`${data.files[file]}:${line}:${name}`, i]))
const by = new Map(ix.fns.map((f) => [f.i, number.get(`${f.file}:${f.line}:${f.name}`)]))
const hello = said.map(([i, out]) => [by.get(i), answer({ v: out }, 24)])
console.log(`${hello.length} functions answered`)

// The question on which the two biggest flocks of that name part ways.
const home = (q, k) => q.versions.some((v) => data.flocks[k].who.includes(v.who[0]))
const both = data.drift.filter((q) => home(q, 0) && home(q, 1))
const best = both.find((q) => q.show[0][0].startsWith('isObject(')) ?? both[0] // the one that the README talks about
const [ask, says] = best.show[0]
const places = (a) => best.versions.reduce((n, v, k) => n + (says[k] === a ? v.n : 0), 0)
const mine = says[best.versions.findIndex((v) => data.flocks[0].who.includes(v.who[0]))]
const theirs = says.find((a) => a !== mine)
const rival = data.flocks.findIndex((g) => g.who.includes(best.versions[says.indexOf(theirs)].who[0]))
if (rival !== 1) throw new Error(`the other flock is number ${rival}, and the film expects 1`)

const html = fill(readFileSync(join(HERE, 'film.html'), 'utf8'), data)
  .replace('/*HELLO*/null', () => js(hello))
  .replace("/*SPLIT*/['', '', '']", () =>
    js([ask, [mine, `×${places(mine)}`], [theirs, `×${places(theirs)}`]]),
  )
  .replace('/*SCALE*/1', arg('scale', '1.5'))
const file = join(OUT, 'film-page.html')
writeFileSync(file, html)

const { chromium } = await import('playwright')
const browser = await chromium.launch({
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
  ],
})
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
page.on('pageerror', (e) => console.log('page:', e.message))
await page.goto(pathToFileURL(file).href)
await page.evaluate(() => document.fonts.ready)
const shoot = async (t, kind) =>
  Buffer.from((await page.evaluate(`shoot(${t}, '${kind}')`)).split(',')[1], 'base64')
const ffmpeg = (args, ...files) =>
  spawn('ffmpeg', ['-y', '-v', 'error', ...args.split(' '), ...files], {
    stdio: ['pipe', 'inherit', 'inherit'],
  })
const done = (p) =>
  new Promise((ok, no) => p.on('close', (code) => (code ? no(new Error('ffmpeg ' + code)) : ok())))

if (arg('still'))
  for (const t of arg('still').split(',').map(Number))
    writeFileSync(join(OUT, `still-${t}.png`), await shoot(t, 'image/png'))
else {
  // One file that is nearly without loss first, and everything else is made from it.
  const long = await page.evaluate('LONG')
  const master = join(OUT, 'film-master.mkv')
  const first = ffmpeg(
    `-f image2pipe -framerate ${FPS} -c:v mjpeg -i - -c:v libx264 -crf 8 -preset veryfast -pix_fmt yuv444p`,
    master,
  )
  const ready = done(first)
  for (let n = 0; n < long * FPS; n++) {
    if (!first.stdin.write(await shoot(n / FPS, 'image/jpeg')))
      await new Promise((ok) => first.stdin.once('drain', ok))
    if (n % FPS === 0) console.log(`${n / FPS} of ${long} seconds`)
  }
  first.stdin.end()
  await ready
  // GitHub shows a picture that moves without anybody pressing play, and AVIF does that best: a third of a GIF in size,
  // and no stripes in the sky. Whoever cannot read AVIF gets the WebP. Both have to stay under 5 MB, because that is
  // where the servers that pass on pictures give up.
  const make = (name, how) => done(ffmpeg(`-i ${master} ${how}`, join(OUT, name)))
  await make(
    'film.avif',
    '-vf scale=1280:720:flags=lanczos -c:v libsvtav1 -preset 4 -crf 51 -g 999 -svtav1-params tune=0 -pix_fmt yuv420p10le',
  )
  await make(
    'film.webp',
    '-vf fps=12,scale=768:432:flags=lanczos -c:v libwebp_anim -quality 34 -compression_level 6 -loop 0',
  )
  await make(
    'film.mp4',
    '-c:v libx264 -crf 22 -preset medium -maxrate 9M -bufsize 18M -pix_fmt yuv420p -movflags +faststart',
  )
}
await browser.close()
process.exit(0)
