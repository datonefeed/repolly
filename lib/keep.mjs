// Which copy to keep, when several do the same: the one others can already use, and that can do the most.
import { DOT } from './lift.mjs'

// A method, or a function inside of something else. Nobody can import that.
export const isInside = (f) => Boolean(f.key?.includes(DOT))
const HOME = /(^|\/)(shared|common|utils?|helpers?|lib|core)(\/|\.|$)/i
const PACKAGE = /(^|\/)(packages?|libs)\//i
const AWAY = /(^|\/)(scripts?|demo|sandbox|playground|webview|bench)(\/|$)/i
// near: is it within reach of whoever needs it? See reach.mjs. What is not only counts when there is nothing else.
export function keep(fns, near = () => true) {
  const most = Math.max(...fns.map((f) => f.params.length))
  const names = Map.groupBy(fns, (f) => f.name)
  const score = (f) =>
    (near(f) ? 20 : 0) -
    (isInside(f) ? 10 : 0) +
    (f.exp ? 4 : 0) +
    (HOME.test(f.file) ? 2 : 0) +
    (PACKAGE.test(f.file) ? 1 : 0) -
    (AWAY.test(f.file) ? 2 : 0) +
    (f.params.length === most ? 1 : 0) +
    (f.params.some((p) => p.s.o || p.s.z) ? 0.5 : 0) +
    (2 * names.get(f.name).length) / fns.length // the name most people know it by
  const points = new Map(fns.map((f) => [f, score(f)]))
  return fns.reduce((a, b) => {
    const more = points.get(b) - points.get(a)
    return more > 0 || (more === 0 && b.file.length < a.file.length) ? b : a
  })
}
