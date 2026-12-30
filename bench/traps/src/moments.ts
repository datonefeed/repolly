// What an object looks like at the moment when somebody else gets to run: a listener, a visitor, or whoever has a promise in
// his hands and does not wait for it. When all is done, both of a pair look the same.
type Item = { id: string; name: string }
type Mail = { to: string; subject: string }
type Listener = (what: string) => void

class Board {
  private items: Item[] = []
  private listeners: Listener[] = []
  private jobs: (() => void)[] = []
  private value = ''
  private last = ''
  private open = true
  private busy = false
  private depth = 0
  private done = 0
  private failed = 0
  constructor(
    private onChange: () => void,
    private step: (row: string) => void,
    private onClose?: Listener,
  ) {}
  listen(fn: Listener) {
    this.listeners.push(fn)
  }
  later(job: () => void) {
    this.jobs.push(job)
  }
  // The new item is in there already when somebody hears about it.
  l10_D_a(item: Item) {
    this.items = [...this.items, item]
    try {
      this.onChange()
    } catch {
      this.failed++
    }
    return this.failed
  }
  l11_D_a(rows: string[]) {
    this.busy = true
    try {
      for (const row of rows) this.step(row)
      this.done += rows.length
    } finally {
      this.busy = false
    }
    return this.done
  }
  l12_D_a(name: string) {
    this.depth++
    try {
      this.step(name.trim())
    } finally {
      this.depth--
    }
    return ++this.done
  }
  l13_D_a(what: string) {
    this.last = what
    for (const fn of this.listeners) {
      try {
        fn(what)
      } catch {
        this.failed++
      }
    }
    return this.failed
  }
  l14_D_a(item: Item) {
    if (!item.id) return false
    this.items = [...this.items, item]
    this.onChange()
    return true
  }
  l15_D_a(value: string) {
    const next = value.trim()
    if (next === this.value) return
    this.value = next
    for (const fn of this.listeners) fn('value')
  }
  l16_D_a(result: string) {
    if (!this.open) return
    this.open = false
    this.onClose?.(result || 'cancel')
  }
  l17_D_a(max: number) {
    const jobs = this.jobs
    this.jobs = []
    for (const job of jobs) job()
    this.done += jobs.length
    return this.done > max
  }
  l18_D_a(name: string) {
    if (this.busy) return 'busy'
    this.busy = true
    this.step(name)
    this.busy = false
    return `done ${++this.done}`
  }
  l19_D_a(name: string, by: number) {
    this.done += by
    this.step(name)
    return this.done % 2 ? 'odd' : 'even'
  }
  // fn.call(this, what): a listener that is written as function () { this… } gets to see who it was.
  l20_D_a(what: string) {
    for (const fn of this.listeners) fn.call(this, what)
    return `${what} ${++this.done}`
  }
  l40_S_a(item: Item) {
    this.items = [...this.items, item]
    this.onChange()
    return this.items.length
  }
  l41_S_a(rows: string[]) {
    this.busy = true
    try {
      for (const row of rows) this.step(row)
    } finally {
      this.busy = false
    }
    return rows.length
  }
  l42_S_a(max: number) {
    const jobs = this.jobs
    this.jobs = []
    for (const job of jobs) job()
    return jobs.length > max
  }
  l43_S_a(name: string) {
    if (this.busy) return 'busy'
    this.busy = true
    this.step(name)
    this.busy = false
    return 'done'
  }
}
class Panel {
  private items: Item[] = []
  private listeners: Listener[] = []
  private jobs: (() => void)[] = []
  private value = ''
  private last = ''
  private open = true
  private busy = false
  private depth = 0
  private done = 0
  private failed = 0
  constructor(
    private onChange: () => void,
    private step: (row: string) => void,
    private onClose?: Listener,
  ) {}
  listen(fn: Listener) {
    this.listeners.push(fn)
  }
  later(job: () => void) {
    this.jobs.push(job)
  }
  l10_D_b(item: Item) {
    try {
      this.onChange()
    } catch {
      this.failed++
    }
    this.items = [...this.items, item]
    return this.failed
  }
  l11_D_b(rows: string[]) {
    try {
      for (const row of rows) this.step(row)
      this.done += rows.length
    } finally {
      this.busy = false
    }
    return this.done
  }
  l12_D_b(name: string) {
    this.step(name.trim())
    this.depth += 0
    return ++this.done
  }
  l13_D_b(what: string) {
    for (const fn of this.listeners) {
      try {
        fn(what)
      } catch {
        this.failed++
      }
    }
    this.last = what
    return this.failed
  }
  l14_D_b(item: Item) {
    if (!item.id) return false
    this.onChange()
    this.items = [...this.items, item]
    return true
  }
  l15_D_b(value: string) {
    const next = value.trim()
    if (next === this.value) return
    for (const fn of this.listeners) fn('value')
    this.value = next
  }
  l16_D_b(result: string) {
    if (!this.open) return
    this.onClose?.(result || 'cancel')
    this.open = false
  }
  l17_D_b(max: number) {
    for (const job of this.jobs) job()
    this.done += this.jobs.length
    this.jobs = []
    return this.done > max
  }
  l18_D_b(name: string) {
    if (this.busy) return 'busy'
    this.step(name)
    this.busy = false
    this.done++
    return `done ${this.done}`
  }
  l19_D_b(name: string, by: number) {
    this.step(name)
    this.done += by
    return this.done % 2 ? 'odd' : 'even'
  }
  l20_D_b(what: string) {
    for (const fn of this.listeners) fn(what)
    return `${what} ${++this.done}`
  }
  l40_S_b(item: Item) {
    const next = this.items.concat(item)
    this.items = next
    this.onChange()
    return next.length
  }
  l41_S_b(rows: string[]) {
    this.busy = true
    try {
      rows.forEach((row) => this.step(row))
      return rows.length
    } finally {
      this.busy = false
    }
  }
  l42_S_b(max: number) {
    const { jobs } = this
    this.jobs = []
    jobs.forEach((job) => job())
    return max < jobs.length
  }
  l43_S_b(name: string) {
    if (!this.busy) {
      this.busy = true
      this.step(name)
      this.busy = false
      return 'done'
    }
    return 'busy'
  }
}

// store.load(), and then store.loading: whoever does not wait sees what is there right away, or half way through.
class Feed {
  private loading = false
  private progress = 0
  private error = ''
  private text = ''
  private items: string[] = []
  private async read(source: string[]) {
    return source.map((x) => x.trim()).filter(Boolean)
  }
  private async sync(text: string) {
    this.items.push(text)
    return this.items.length
  }
  private async check(name: string) {
    if (name.length < 3) throw new Error('too short')
    return name.toLowerCase()
  }
  async l21_D_a(source: string[]) {
    this.loading = true
    this.items = await this.read(source)
    this.loading = false
    return this.items.length
  }
  async l22_D_a(text: string) {
    this.text = text.trim()
    const n = await this.sync(text)
    return `${n}: ${this.text}`
  }
  async l23_D_a(name: string) {
    this.error = ''
    try {
      this.text = await this.check(name)
    } catch (e) {
      this.error = (e as Error).message
    }
    return this.text
  }
  async l24_D_a(source: string[]) {
    this.progress = 0
    const clean = await this.read(source)
    this.progress = 50
    const n = await this.sync(clean.join())
    this.progress = 100
    return `${n} so far`
  }
  async l44_S_a(source: string[]) {
    this.loading = true
    this.items = await this.read(source)
    this.loading = false
    return this.items.length
  }
}
class Inbox {
  private loading = false
  private progress = 0
  private error = ''
  private text = ''
  private items: string[] = []
  private async read(source: string[]) {
    return source.map((x) => x.trim()).filter(Boolean)
  }
  private async sync(text: string) {
    this.items.push(text)
    return this.items.length
  }
  private async check(name: string) {
    if (name.length < 3) throw new Error('too short')
    return name.toLowerCase()
  }
  async l21_D_b(source: string[]) {
    this.items = await this.read(source)
    this.loading = false
    return this.items.length
  }
  async l22_D_b(text: string) {
    const n = await this.sync(text)
    this.text = text.trim()
    return `${n}: ${this.text}`
  }
  async l23_D_b(name: string) {
    try {
      this.text = await this.check(name)
      this.error = ''
    } catch (e) {
      this.error = (e as Error).message
    }
    return this.text
  }
  async l24_D_b(source: string[]) {
    this.progress = 0
    const clean = await this.read(source)
    const n = await this.sync(clean.join())
    this.progress = 100
    return `${n} so far`
  }
  async l44_S_b(source: string[]) {
    this.loading = true
    const found = await this.read(source)
    this.items = found
    this.loading = false
    return found.length
  }
}

// The fifty-first call, and all that come after it. And what is still running when everything looks like it is over.
class Mailer {
  constructor(
    private send: (mail: Mail) => void,
    private log: { warn(text: string): void; commit(): void },
    private write: (text: string) => void,
    private showTimer: number,
    private hideTimer: number,
    private timer: number | null,
  ) {}
  l25_D_a(mails: Mail[]) {
    for (const mail of mails.slice(0, 100)) this.send(mail)
    return mails.length > 0
  }
  l26_D_a(rows: string[]) {
    for (const row of rows) this.write(row.trim())
    if (rows.length > 100) this.log.warn(`a lot: ${rows.length}`)
  }
  l27_D_a(rows: string[]) {
    let n = 0
    for (const row of rows) {
      this.write(row)
      if (++n % 100 === 0) this.log.commit()
    }
    return n
  }
  l28_D_a(done: number, label: string) {
    this.write(label.trim())
    for (let i = 0; i < 80; i++) this.write(i < done ? '=' : ' ')
  }
  l29_D_a(now: boolean) {
    clearTimeout(this.showTimer)
    clearTimeout(this.hideTimer)
    this.write(now ? 'hidden' : 'hiding')
  }
  l30_D_a(reason: string) {
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    return `stopped: ${reason.trim()}`
  }
  l45_S_a(mails: Mail[]) {
    for (const mail of mails.slice(0, 100)) this.send(mail)
    return mails.length > 0
  }
}
class Postman {
  constructor(
    private send: (mail: Mail) => void,
    private log: { warn(text: string): void; commit(): void },
    private write: (text: string) => void,
    private showTimer: number,
    private hideTimer: number,
    private timer: number | null,
  ) {}
  l25_D_b(mails: Mail[]) {
    for (const mail of mails.slice(0, 500)) this.send(mail)
    return mails.length > 0
  }
  l26_D_b(rows: string[]) {
    for (const row of rows) this.write(row.trim())
    if (rows.length > 1000) this.log.warn(`a lot: ${rows.length}`)
  }
  l27_D_b(rows: string[]) {
    let n = 0
    for (const row of rows) {
      this.write(row)
      if (++n % 250 === 0) this.log.commit()
    }
    return n
  }
  l28_D_b(done: number, label: string) {
    this.write(label.trim())
    for (let i = 0; i < 60; i++) this.write(i < done ? '=' : ' ')
  }
  l29_D_b(now: boolean) {
    clearTimeout(this.showTimer)
    this.write(now ? 'hidden' : 'hiding')
    return void this.hideTimer
  }
  l30_D_b(reason: string) {
    this.timer = null
    return `stopped: ${reason.trim()}`
  }
  l45_S_b(all: Mail[]) {
    all.forEach((mail, i) => {
      if (i < 100) this.send(mail)
    })
    return Boolean(all.length)
  }
}
export { Board, Panel, Feed, Inbox, Mailer, Postman }
