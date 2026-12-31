// What a file can use as it is, without anybody touching a package.json: every function of its own package, exported or
// not. Of another package only what that one hands out, and only when a package.json above the file asks for it, which
// is where Node looks as well.
import { readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { entries, slash, starred } from './files.mjs'
import { keyOf } from './lift.mjs'

const ASKS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']

// Gives null when a function is out of reach. Else { from }: what to import it from, or '' in the same package. dev: the
// package is published, and whoever installs it does not get the other one, because it only asks for it in devDependencies.
export function reach(root, { mods }) {
  const homes = new Map()
  const home = (dir) => {
    if (homes.has(dir)) return homes.get(dir)
    let json
    try {
      json = JSON.parse(readFileSync(join(root, dir, 'package.json'), 'utf8'))
    } catch {}
    const up = dir === '.' ? null : home(dirname(dir))
    const asks = new Set([...(up?.asks ?? []), ...ASKS.flatMap((k) => Object.keys(json?.[k] ?? {}))])
    // A package.json without a name only says how to read the files next to it.
    const ships = new Set(
      ['dependencies', 'peerDependencies', 'optionalDependencies'].flatMap((k) =>
        Object.keys(json?.[k] ?? {}),
      ),
    )
    const it = json?.name || !up ? { dir, json: json ?? {}, asks, ships } : { ...up, asks }
    homes.set(dir, it)
    return it
  }
  const known = new Map()
  const handedOut = (f, { dir, json }) => {
    const key = f.file + '#' + keyOf(f)
    if (known.has(key)) return known.get(key)
    const leads = (from) => {
      const it = { dir: root, imports: new Map([['it', { from, name: '*' }]]) }
      const found = mods.findIn(it, 'it', keyOf(f))
      return Boolean(found) && slash(relative(root, found.m.file)) === f.file
    }
    const from = f.exp ? (entries(json).find(leads) ?? starred(json, slash(relative(dir, f.file)))) : null
    known.set(key, from && { from })
    return known.get(key)
  }
  return (file, f) => {
    const [a, b] = [home(dirname(file)), home(dirname(f.file))]
    if (a.dir === b.dir) return { from: '' }
    const way = a.asks.has(b.json.name) ? handedOut(f, b) : null
    return way && !a.json.private && !a.ships.has(b.json.name) ? { ...way, dev: true } : way
  }
}
