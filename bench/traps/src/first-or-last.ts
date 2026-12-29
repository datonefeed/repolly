// The same thing is in there twice. Some take the first one and some the last.

export const d08_D_a = (query: string) => new URLSearchParams(query).get('page')
export const d08_D_b = (query: string) => new URLSearchParams(query).getAll('page').at(-1) ?? null

export const d51_D_a = (query: string, name: string) => new URLSearchParams(query).get(name)
export const d51_D_b = (query: string, name: string) => new URLSearchParams(query).getAll(name).at(-1) ?? null

export const d52_D_a = (url: string) => new URL(url).searchParams.get('tab')
export const d52_D_b = (url: string) => Object.fromEntries(new URL(url).searchParams).tab ?? null

export const d53_D_a = (cookie: string, name: string) =>
  cookie
    .split('; ')
    .find((c) => c.startsWith(name + '='))
    ?.slice(name.length + 1)
export const d53_D_b = (cookie: string, name: string) =>
  cookie
    .split('; ')
    .findLast((c) => c.startsWith(name + '='))
    ?.slice(name.length + 1)

export const d54_D_a = (cookie: string) =>
  cookie
    .split('; ')
    .find((c) => c.startsWith('session='))
    ?.slice(8)
export const d54_D_b = (cookie: string) =>
  cookie
    .split('; ')
    .findLast((c) => c.startsWith('session='))
    ?.slice(8)

export const d55_D_a = (text: string) =>
  text
    .split('\n')
    .find((l) => l.startsWith('name:'))
    ?.slice(5)
    .trim()
export const d55_D_b = (text: string) =>
  text
    .split('\n')
    .findLast((l) => l.startsWith('name:'))
    ?.slice(5)
    .trim()

export const d56_D_a = (text: string) => /name:(\w+)/.exec(text)?.[1]
export const d56_D_b = (text: string) => [...text.matchAll(/name:(\w+)/g)].at(-1)?.[1]

export const d57_D_a = (text: string, key: string) =>
  text
    .split('\n')
    .find((l) => l.startsWith(key + ':'))
    ?.slice(key.length + 1)
    .trim()
export const d57_D_b = (text: string, key: string) =>
  text
    .split('\n')
    .findLast((l) => l.startsWith(key + ':'))
    ?.slice(key.length + 1)
    .trim()
type Msg = { role: string; content: string; id?: string }
export const d58_D_a = (ms: Msg[]) => ms.find((m) => m.role === 'user')?.content
export const d58_D_b = (ms: Msg[]) => ms.findLast((m) => m.role === 'user')?.content

export const d59_D_a = (ms: Msg[], role: string) => ms.find((m) => m.role === role)?.content
export const d59_D_b = (ms: Msg[], role: string) => ms.findLast((m) => m.role === role)?.content

export const d60_D_a = (ms: any[], role: string) => ms.find((m) => m.role === role)?.content
export const d60_D_b = (ms: any[], role: string) => ms.findLast((m) => m.role === role)?.content

export const d61_D_a = (ms: unknown) =>
  Array.isArray(ms) ? ms.find((m) => m?.type === 'text')?.text : undefined
export const d61_D_b = (ms: unknown) =>
  Array.isArray(ms) ? ms.findLast((m) => m?.type === 'text')?.text : undefined

export const d62_D_a = (list: { name: string; value: string }[], name: string) =>
  list.find((x) => x.name.toLowerCase() === name.toLowerCase())?.value
export const d62_D_b = (list: { name: string; value: string }[], name: string) =>
  list.find((x) => x.name.toLowerCase() === name)?.value

export const d63_D_a = (list: { name: string; value: string }[], name: string) =>
  Object.fromEntries(list.map((x) => [x.name, x.value]))[name]
export const d63_D_b = (list: { name: string; value: string }[], name: string) =>
  list.find((x) => x.name === name)?.value

export const d64_D_a = (args: string[]) => args.find((a) => a.startsWith('--port='))?.split('=')[1]
export const d64_D_b = (args: string[]) => args.findLast((a) => a.startsWith('--port='))?.split('=')[1]

export const d65_D_a = (args: string[]) => {
  const i = args.indexOf('--port')
  return i === -1 ? undefined : args[i + 1]
}
export const d65_D_b = (args: string[]) => {
  const i = args.lastIndexOf('--port')
  return i === -1 ? undefined : args[i + 1]
}

export const d66_D_a = (args: string[], flag: string) => {
  const i = args.indexOf(flag)
  return i === -1 ? undefined : args[i + 1]
}
export const d66_D_b = (args: string[], flag: string) => {
  const i = args.lastIndexOf(flag)
  return i === -1 ? undefined : args[i + 1]
}

export const d67_D_a = (text: string, open: string, close: string) =>
  text.slice(text.indexOf(open) + open.length, text.indexOf(close))
export const d67_D_b = (text: string, open: string, close: string) =>
  text.slice(text.indexOf(open) + open.length, text.lastIndexOf(close))

export const d68_D_a = (text: string) => text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)
export const d68_D_b = (text: string) => text.slice(text.indexOf('{'), text.indexOf('}') + 1)

export const d69_D_a = (text: string) => text.match(/```(\w*)\n([\s\S]*?)```/)?.[2] ?? text
export const d69_D_b = (text: string) => text.match(/```(\w*)\n([\s\S]*)```/)?.[2] ?? text

export const d70_D_a = (text: string) => text.match(/<title>(.*?)<\/title>/)?.[1]
export const d70_D_b = (text: string) => text.match(/<title>(.*?)<\/title>/s)?.[1]

export const d71_D_a = (text: string) => text.match(/<title>(.*?)<\/title>/)?.[1]
export const d71_D_b = (text: string) => text.match(/<title>(.*)<\/title>/)?.[1]
