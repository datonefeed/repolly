// Do these two functions do the same? Either a proof of questions, or the question that tells them apart.
import { crossExaminer } from './cross.mjs'
import { taking } from './survey.mjs'

// name, file:name or file:line
export function pick(fns, text) {
  const at = text.lastIndexOf(':')
  const file = at > 1 ? text.slice(0, at).replace(/^\.\//, '') : null // C:\ is not a file followed by a name
  const what = file === null ? text : text.slice(at + 1)
  return fns.filter(
    (f) =>
      (file === null || f.file === file || f.file.endsWith('/' + file)) &&
      (/^\d+$/.test(what) ? f.line <= Number(what) && f.end >= Number(what) : f.name === what),
  )
}
export async function same({ ix, scanner }, a, b) {
  const form = a.forms.find((x) => b.forms.some((y) => taking(x.sig) === taking(y.sig)))
  if (!form) return { same: false, different: true }
  const [r] = await crossExaminer(scanner, ix.dir).versus([{ n: form.n, fns: [a, b] }])
  // Two methods that say the same, but one belongs to a class with another limit, or with another round() above it.
  const classes = a.mark !== b.mark || Boolean(a.first && b.first && a.first !== b.first)
  return r && { ...r, n: form.n, ...(r.same && classes && { same: false, classes }) }
}
