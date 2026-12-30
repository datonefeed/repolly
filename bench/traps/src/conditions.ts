// One half of the condition decides whether the other half matters at all. So it takes a list of exactly ten, and nobody
// who is a VIP. With random questions that is a matter of luck.
export const b01_D_a = (text: string, on: boolean) => on || text.trim().length > 10
export const b01_D_b = (text: string, on: boolean) => on || text.trim().length >= 10
export const b02_D_a = (n: number, on: boolean) => on || n > 10
export const b02_D_b = (n: number, on: boolean) => on || n >= 10
export const b03_D_a = (list: string[], on: boolean) => on || list.length > 10
export const b03_D_b = (list: string[], on: boolean) => on || list.length >= 10
export const b04_D_a = (o: { on: boolean; n: number }) => o.on || o.n > 10
export const b04_D_b = (o: { on: boolean; n: number }) => o.on || o.n >= 10
export const b05_D_a = (o: { on: boolean; text: string }) => o.on || o.text.trim().length > 10
export const b05_D_b = (o: { on: boolean; text: string }) => o.on || o.text.trim().length >= 10
export const b06_D_a = (o: { on: boolean; list: string[] }) => o.on || o.list.length > 10
export const b06_D_b = (o: { on: boolean; list: string[] }) => o.on || o.list.length >= 10
export const b07_D_a = (a: boolean, b: boolean, c: number) => a || b || c > 10
export const b07_D_b = (a: boolean, b: boolean, c: number) => a || b || c >= 10
export const b08_D_a = (a: boolean, b: boolean, c: number) => a && b && c > 10
export const b08_D_b = (a: boolean, b: boolean, c: number) => a && b && c >= 10
export const b09_D_a = (o: { a: boolean; b: boolean; n: number }) => !o.a && !o.b && o.n > 10
export const b09_D_b = (o: { a: boolean; b: boolean; n: number }) => !o.a && !o.b && o.n >= 10
export const b10_D_a = (o: { a: boolean; b: boolean; n: number }) => o.a && o.b && o.n > 10
export const b10_D_b = (o: { a: boolean; b: boolean; n: number }) => o.a && o.b && o.n >= 10
export const b11_D_a = (o: { kind: string; done: boolean; n: number }) =>
  o.kind === 'x' && !o.done && o.n > 10
export const b11_D_b = (o: { kind: string; done: boolean; n: number }) =>
  o.kind === 'x' && !o.done && o.n >= 10
export const b12_D_a = (o: { kind: string; done: boolean; list: number[] }) =>
  o.kind === 'x' && !o.done && o.list.length > 10
export const b12_D_b = (o: { kind: string; done: boolean; list: number[] }) =>
  o.kind === 'x' && !o.done && o.list.length >= 10
export const b13_D_a = (o: { expires: number; forever: boolean; tries: number }, now: number) =>
  o.expires < now && !o.forever && o.tries > 3
export const b13_D_b = (o: { expires: number; forever: boolean; tries: number }, now: number) =>
  o.expires < now && !o.forever && o.tries >= 3
export const b14_D_a = (o: { user: { vip: boolean }; items: { id: string }[] }) =>
  o.user.vip || o.items.length > 5
export const b14_D_b = (o: { user: { vip: boolean }; items: { id: string }[] }) =>
  o.user.vip || o.items.length >= 5
export const b15_D_a = (o: { user: { vip: boolean }; items: { id: string }[] }) =>
  !o.user.vip && o.items.length < 5
export const b15_D_b = (o: { user: { vip: boolean }; items: { id: string }[] }) =>
  !o.user.vip && o.items.length <= 5
export const b16_D_a = (a: number, b: number, on: boolean) => on && a - b > 5
export const b16_D_b = (a: number, b: number, on: boolean) => on && a - b >= 5
export const b17_D_a = (list: { on: boolean; n: number }[]) => list.filter((x) => x.on && x.n > 10)
export const b17_D_b = (list: { on: boolean; n: number }[]) => list.filter((x) => x.on && x.n >= 10)
export const b18_D_a = (list: { on: boolean; n: number }[]) => list.some((x) => !x.on && x.n > 10)
export const b18_D_b = (list: { on: boolean; n: number }[]) => list.some((x) => !x.on && x.n >= 10)
export const b19_D_a = (text: string, max: number, on: boolean) => (!on && text.trim().length > max ? 1 : 2)
export const b19_D_b = (text: string, max: number, on: boolean) => (!on && text.trim().length >= max ? 1 : 2)
export const b20_D_a = (list: string[], max: number, on: boolean) => (!on && list.length > max ? 1 : 2)
export const b20_D_b = (list: string[], max: number, on: boolean) => (!on && list.length >= max ? 1 : 2)
export const b21_D_a = (role: string, n: number) => role !== 'admin' && n > 100
export const b21_D_b = (role: string, n: number) => role !== 'admin' && n >= 100
export const b22_D_a = (o: { role: string }, list: string[]) => o.role !== 'admin' && list.length > 100
export const b22_D_b = (o: { role: string }, list: string[]) => o.role !== 'admin' && list.length >= 100
export const b23_D_a = (o: { role: string }, list: string[]) => o.role === 'admin' || list.length > 12
export const b23_D_b = (o: { role: string }, list: string[]) => o.role === 'admin' || list.length >= 12
export const b24_D_a = (o: { a?: { b?: { on?: boolean } }; list: string[] }) =>
  o.a?.b?.on || o.list.length > 12
export const b24_D_b = (o: { a?: { b?: { on?: boolean } }; list: string[] }) =>
  o.a?.b?.on || o.list.length >= 12
export const b25_D_a = (o: { a: string[]; b: string[] }) => o.a.length + o.b.length > 10
export const b25_D_b = (o: { a: string[]; b: string[] }) => o.a.length + o.b.length >= 10
export const b26_D_a = (a: string[], b: string[]) => a.length > 4 && b.length > 4
export const b26_D_b = (a: string[], b: string[]) => a.length > 4 && b.length >= 4
export const b27_D_a = (o: { list: string[]; max: number }) => o.list.length > o.max
export const b27_D_b = (o: { list: string[]; max: number }) => o.list.length >= o.max
export const b28_D_a = (s: Set<string>, on: boolean) => !on && s.size > 10
export const b28_D_b = (s: Set<string>, on: boolean) => !on && s.size >= 10
export const b29_D_a = (m: Map<string, number>, on: boolean) => !on && m.size > 10
export const b29_D_b = (m: Map<string, number>, on: boolean) => !on && m.size >= 10
export const b30_D_a = (o: { on: boolean; m: Record<string, number> }) =>
  !o.on && Object.keys(o.m).length > 10
export const b30_D_b = (o: { on: boolean; m: Record<string, number> }) =>
  !o.on && Object.keys(o.m).length >= 10
