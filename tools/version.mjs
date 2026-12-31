// `npm version patch` runs this. The plugin asks for one exact version of the package and so does the action, so all of them
// move together.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const at = (file) => fileURLToPath(new URL('../' + file, import.meta.url))
const { version } = JSON.parse(readFileSync(at('package.json'), 'utf8'))
for (const file of [
  'plugin/.claude-plugin/plugin.json',
  'plugin/hooks/hooks.json',
  'plugin/skills/repolly/SKILL.md',
  'plugin/README.md',
  'action.yml',
  'README.md',
  'README-vi.md',
]) {
  const text = readFileSync(at(file), 'utf8')
  const next = text
    .replace(/repolly@(v?)\d+\.\d+\.\d+/g, (_, v) => `repolly@${v}${version}`)
    .replace(/("version": ")[^"]+/, `$1${version}`)
  if (next !== text) writeFileSync(at(file), next)
}
