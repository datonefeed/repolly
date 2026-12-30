// Ordinary JavaScript, and much of it older than classes and arrows. Nobody has written down what a list is here, so all
// there is to go by is what the code does with it. We once took list[i].price for a letter of a text, and then the price
// and the cost of everything were the same.

export const n01_D_a = (a, b) => a.concat(b)
export const n01_D_b = (a, b) => a + b

export const n02_D_a = (x) => x === 5
export const n02_D_b = (x) => x == 5

export const n03_D_a = (x) => (x == null ? '' : x.trim())
export const n03_D_b = (x) => (x === null ? '' : x.trim())

export const n04_D_a = (x) => x.slice()
export const n04_D_b = (x) => x

export const n05_D_a = (x) => x.length === 0
export const n05_D_b = (x) => x === ''

export const n06_D_a = (list, x) => list.indexOf(x) >= 0
export const n06_D_b = (list, x) => list.indexOf(x) > 0

export const n07_D_a = (list, x) => list.includes(x)
export const n07_D_b = (list, x) => list.join().includes(x)

export const n08_D_a = (o, k) => o[k] !== undefined
export const n08_D_b = (o, k) => k in o

export const n09_D_a = (o) => Object.keys(o).length === 0
export const n09_D_b = (o) => {
  for (const k in o) return false
  return true
}

export const n10_D_a = (list) => list[list.length - 1]
export const n10_D_b = (list) => list.at(-1) ?? null

export const n11_D_a = (x) => (x > 10 ? 'many' : 'few')
export const n11_D_b = (x) => (x >= 10 ? 'many' : 'few')

export const n12_D_a = (a, b) => (a.name > b.name ? 1 : -1)
export const n12_D_b = (a, b) => (a.name >= b.name ? 1 : -1)

export const n13_D_a = (n) => n % 2 === 0
export const n13_D_b = (n) => (n & 1) === 0

export const n14_D_a = (node) => node.type === 'Identifier' && node.name
export const n14_D_b = (node) => (node.type === 'Identifier' ? node.name : undefined)

export const n15_D_a = (opts) => opts.width || 100
export const n15_D_b = (opts) => opts.width ?? 100

export const n16_D_a = (list) => (list.length ? Math.max(...list) : 0)
export const n16_D_b = (list) => Math.max(0, ...list)

export const n17_D_a = (text, max) => (text.length > max ? text.slice(0, max) + '…' : text)
export const n17_D_b = (text, max) => (text.length > max ? text.slice(0, max - 1) + '…' : text)

export const n18_D_a = (el, name) => el.classList.add(name)
export const n18_D_b = (el, name) => el.classList.toggle(name)

export const n19_D_a = (el, on) => {
  el.style.display = on ? 'block' : 'none'
}
export const n19_D_b = (el, on) => {
  el.style.display = on ? '' : 'none'
}

export const n20_D_a = (el) => el.parentNode.removeChild(el)
export const n20_D_b = (el) => el.remove()

export const n21_D_a = (e) => {
  e.preventDefault()
  e.stopPropagation()
}
export const n21_D_b = (e) => {
  e.preventDefault()
  e.stopImmediatePropagation()
}

export const n22_D_a = (req, res) => res.status(404).send('Not found')
export const n22_D_b = (req, res) => res.status(404).json('Not found')

export const n23_D_a = (req, res) => res.status(404).json({ error: 'Not found' })
export const n23_D_b = (req, res) => res.status(400).json({ error: 'Not found' })

export const n24_D_a = (req, res, next) => (req.user ? next() : res.redirect('/login'))
export const n24_D_b = (req, res, next) => (req.user ? next() : res.redirect('/signin'))

export const n25_D_a = (a, b) => a.x * b.x + a.y * b.y
export const n25_D_b = (a, b) => a.x * b.y + a.y * b.x

export const n26_D_a = (list, key) =>
  list.reduce((o, x) => {
    o[x[key]] = x
    return o
  }, {})
export const n26_D_b = (list, key) =>
  list.reduce((o, x) => {
    o[x[key]] ??= x
    return o
  }, {})

export const n27_D_a = (x) => (Array.isArray(x) ? x : [x])
export const n27_D_b = (x) => [].concat(x)

export const n28_D_a = (fn, ms) => {
  let t
  return () => {
    clearTimeout(t)
    t = setTimeout(fn, ms)
  }
}
export const n28_D_b = (fn, ms) => {
  let t
  return () => {
    if (!t) t = setTimeout(fn, ms)
  }
}

export const n29_D_a = (s) => s.charAt(0).toUpperCase() + s.slice(1)
export const n29_D_b = (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()

export const n30_D_a = (user) => user && user.name
export const n30_D_b = (user) => user.name

export const n31_D_a = (user) => user?.name
export const n31_D_b = (user) => user && user.name

export const n32_D_a = (list) => list.filter(Boolean).length
export const n32_D_b = (list) => list.length

export const n33_D_a = (list) => list.sort()
export const n33_D_b = (list) => [...list].sort()

export const n34_D_a = (list) => list.map(Number)
export const n34_D_b = (list) => list.map(parseFloat)

export const n35_D_a = (list) => list.map((x) => parseInt(x))
export const n35_D_b = (list) => list.map(parseInt)

export const n36_D_a = (token) => token.value.length + token.start
export const n36_D_b = (token) => token.end

export const n37_D_a = (tree, fn) => tree.children.forEach(fn)
export const n37_D_b = (tree, fn) => tree.children.forEach((x) => fn(x))

export const n38_D_a = (stream, x) => stream.write(x + '\n')
export const n38_D_b = (stream, x) => stream.write(x)

export const n39_D_a = (date) => date.getMonth() + 1
export const n39_D_b = (date) => date.getUTCMonth() + 1

export const n40_D_a = (x) => typeof x === 'object'
export const n40_D_b = (x) => x instanceof Object

export const n41_D_a = (x) => typeof x === 'string' && x.length > 0
export const n41_D_b = (x) => typeof x === 'string' && x.trim().length > 0

export const n42_D_a = (x) => !isNaN(x)
export const n42_D_b = (x) => !Number.isNaN(x)

export const n43_D_a = (x) => isFinite(x)
export const n43_D_b = (x) => Number.isFinite(x)

export const n44_D_a = (el, type, fn) => el.addEventListener(type, fn, false)
export const n44_D_b = (el, type, fn) => el.addEventListener(type, fn, true)

export const n45_D_a = (map, key) => map.get(key) || []
export const n45_D_b = (map, key) => map.get(key) ?? []

export const n46_D_a = (emitter, x) => emitter.emit('change', x)
export const n46_D_b = (emitter, x) => emitter.emit('changed', x)

export const n47_D_a = (path) => path.replace(/\\/g, '/')
export const n47_D_b = (path) => path.replace('\\', '/')

export function n48_D_a(list) {
  let s = 0
  for (let i = 0; i < list.length; i++) s += list[i].price
  return s
}
export function n48_D_b(list) {
  let s = 0
  for (let i = 0; i < list.length; i++) s += list[i].cost
  return s
}

export function n49_D_a(list) {
  let s = 0
  for (let i = 0; i < list.length; i++) s += list[i]
  return s
}
export function n49_D_b(list) {
  let s = 0
  for (let i = 0; i < list.length; i++) s += list[i] || 0
  return s
}

export function n50_D_a(list) {
  var out = []
  for (var i = 0; i < list.length; i++) if (list[i]) out.push(list[i])
  return out
}
export function n50_D_b(list) {
  var out = []
  for (var i = 0; i < list.length; i++) if (list[i] != null) out.push(list[i])
  return out
}

export function n51_D_a(list, x) {
  for (var i = 0; i < list.length; i++) if (list[i] === x) return i
  return -1
}
export function n51_D_b(list, x) {
  return list.indexOf(x)
}

export function n52_D_a(list, x) {
  for (var i = 0; i < list.length; i++) if (list[i] === x) return true
  return false
}
export function n52_D_b(list, x) {
  for (var i = 0; i < list.length; i++) if (list[i] == x) return true
  return false
}

export function n53_D_a(list) {
  var o = {}
  for (var i = 0; i < list.length; i++) o[list[i].id] = list[i]
  return o
}
export function n53_D_b(list) {
  var o = {}
  for (var i = 0; i < list.length; i++) o[list[i].key] = list[i]
  return o
}

export function n54_D_a(list) {
  return list[0]
}
export function n54_D_b(list) {
  return list[0] || null
}

export function n55_D_a(args) {
  return args[0] === 'on' ? args[1] : null
}
export function n55_D_b(args) {
  return args[0] === 'on' ? args[1] || null : null
}

export function n56_D_a(list) {
  return list.length > 0 ? list[list.length - 1] : undefined
}
export function n56_D_b(list) {
  return list.length > 0 ? list[0] : undefined
}

export function n57_D_a(a, b) {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}
export function n57_D_b(a, b) {
  return a === b
}

export function n58_D_a(a, b) {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}
export function n58_D_b(a, b) {
  return a.length === b.length && a.toString() === b.toString()
}

export function n59_D_a(x) {
  return x.length
}
export function n59_D_b(x) {
  return x.toString().length
}

export function n60_D_a(x, n) {
  return x.length > n
}
export function n60_D_b(x, n) {
  return x.trim().length > n
}

export function n61_D_a(x, y) {
  return x.includes(y)
}
export function n61_D_b(x, y) {
  return x.toString().includes(y)
}

export function n62_D_a(x) {
  return x.at(-1)
}
export function n62_D_b(x) {
  return x.slice(-1)
}

export function n63_D_a(x) {
  return x.length ? x : null
}
export function n63_D_b(x) {
  return x === '' ? null : x
}

export function n64_D_a(x) {
  return x.concat('!')
}
export function n64_D_b(x) {
  return x + '!'
}

export function n65_D_a(x) {
  return x.slice(1).concat(x.slice(0, 1))
}
export function n65_D_b(x) {
  return x.slice(1) + x.slice(0, 1)
}

export function n66_S_a(s, n) {
  return s.length > n ? s.slice(0, n) + '...' : s
}
export function n66_S_b(text, max) {
  if (text.length <= max) return text
  return text.slice(0, max) + '...'
}

export function n67_S_a(list) {
  let s = 0
  for (let i = 0; i < list.length; i++) s += list[i].price
  return s
}
export function n67_S_b(list) {
  let s = 0
  for (const x of list) s += x.price
  return s
}

export function n68_S_a(list) {
  return list[list.length - 1]
}
export function n68_S_b(list) {
  const n = list.length - 1
  return list[n]
}

export function n69_D_a(o) {
  var s = 0
  for (var k in o) s += o[k].price
  return s
}
export function n69_D_b(o) {
  var s = 0
  for (var k in o) s += o[k].cost
  return s
}

export function n70_D_a(o) {
  var s = 0
  Object.keys(o).forEach(function (k) {
    s += o[k].price
  })
  return s
}
export function n70_D_b(o) {
  var s = 0
  Object.keys(o).forEach(function (k) {
    s += o[k].cost
  })
  return s
}

export function n71_D_a(list) {
  var i,
    len,
    s = 0
  for (i = 0, len = list.length; i < len; i++) s += list[i].price
  return s
}
export function n71_D_b(list) {
  var i,
    len,
    s = 0
  for (i = 0, len = list.length; i < len; i++) s += list[i].cost
  return s
}

export function n72_D_a(list) {
  var i = list.length,
    s = 0
  while (i--) s += list[i].price
  return s
}
export function n72_D_b(list) {
  var i = list.length,
    s = 0
  while (i--) s += list[i].cost
  return s
}

export function n73_D_a(m) {
  var s = 0
  for (var i = 0; i < m.length; i++) for (var j = 0; j < m[i].length; j++) s += m[i][j]
  return s
}
export function n73_D_b(m) {
  var s = 0
  for (var i = 0; i < m.length; i++) for (var j = 0; j < m[i].length; j++) s += Math.abs(m[i][j])
  return s
}

export function n74_D_a(arr) {
  return arr[arr.length - 1].name
}
export function n74_D_b(arr) {
  return arr[arr.length - 1].title
}

export function n75_D_a(opts) {
  return opts.a.b
}
export function n75_D_b(opts) {
  return opts.a.c
}

export function n76_D_a(a, b) {
  return a > b
}
export function n76_D_b(a, b) {
  return a >= b
}

export function n77_D_a(a, b) {
  return a < b ? -1 : a > b ? 1 : 0
}
export function n77_D_b(a, b) {
  return a.localeCompare(b)
}

export function n78_D_a(node) {
  return node.type === 'a' || node.type === 'b'
}
export function n78_D_b(node) {
  return node.type === 'a' || node.type === 'c'
}

export function n79_D_a(node) {
  return node.parent.parent.type
}
export function n79_D_b(node) {
  return node.parent.type
}

export function n80_D_a(x) {
  return x && x.a && x.a.b
}
export function n80_D_b(x) {
  return x?.a?.b
}

export function n81_D_a(ctx, x) {
  ctx.body = x
  ctx.status = 200
}
export function n81_D_b(ctx, x) {
  ctx.body = x
  ctx.status = 201
}

export function n82_D_a(state, action) {
  switch (action.type) {
    case 'add':
      return { ...state, n: state.n + 1 }
    default:
      return state
  }
}
export function n82_D_b(state, action) {
  switch (action.type) {
    case 'add':
      return { ...state, n: state.n + 2 }
    default:
      return state
  }
}

export function n83_D_a(state, action) {
  switch (action.type) {
    case 'add':
      return { ...state, on: true }
    default:
      return state
  }
}
export function n83_D_b(state, action) {
  switch (action.type) {
    case 'put':
      return { ...state, on: true }
    default:
      return state
  }
}

export function n84_D_a(list, id) {
  return list.filter(function (x) {
    return x.id !== id
  })
}
export function n84_D_b(list, id) {
  return list.filter(function (x) {
    return x.id != id
  })
}

export function n85_D_a(list) {
  return list
    .map(function (x) {
      return x.name
    })
    .join(', ')
}
export function n85_D_b(list) {
  return list
    .map(function (x) {
      return x.name
    })
    .join(',')
}

export function n86_D_a(a) {
  return a.reduce(function (m, x) {
    m[x] = (m[x] || 0) + 1
    return m
  }, {})
}
export function n86_D_b(a) {
  return a.reduce(function (m, x) {
    m[x] = 1
    return m
  }, {})
}

export function n87_D_a(o) {
  return JSON.stringify(o)
}
export function n87_D_b(o) {
  return JSON.stringify(o, null, 2)
}

export function n88_D_a(o) {
  return Object.assign({}, o)
}
export function n88_D_b(o) {
  return o
}

export function n89_D_a(t) {
  return Date.now() - t
}
export function n89_D_b(t) {
  return Date.now() - t * 1000
}

export function n90_D_a(el) {
  return el.getAttribute('data-id')
}
export function n90_D_b(el) {
  return el.getAttribute('id')
}

export function n91_D_a(el) {
  return parseInt(el.value, 10)
}
export function n91_D_b(el) {
  return parseInt(el.value, 10) || 0
}

export function n92_D_a(e) {
  return e.keyCode === 13
}
export function n92_D_b(e) {
  return e.which === 13
}

export function n93_D_a(xs, ys) {
  return xs.map(function (x, i) {
    return [x, ys[i]]
  })
}
export function n93_D_b(xs, ys) {
  return xs.map(function (x, i) {
    return [x, ys[0]]
  })
}

export function n94_D_a(xs, i) {
  return xs[i]
}
export function n94_D_b(xs, i) {
  return xs[i] || null
}

export function n95_D_a(xs, i) {
  return xs.slice(0, i).concat(xs.slice(i + 1))
}
export function n95_D_b(xs, i) {
  return xs.slice(0, i).concat(xs.slice(i))
}

export function n96_D_a(buf) {
  return (buf[0] << 8) | buf[1]
}
export function n96_D_b(buf) {
  return (buf[1] << 8) | buf[0]
}

export function n97_D_a(buf, i) {
  return buf[i] | (buf[i + 1] << 8)
}
export function n97_D_b(buf, i) {
  return (buf[i] << 8) | buf[i + 1]
}

export function n98_D_a(rgb) {
  return '#' + rgb.map((x) => x.toString(16)).join('')
}
export function n98_D_b(rgb) {
  return '#' + rgb.map((x) => x.toString(16).padStart(2, '0')).join('')
}

export function n99_D_a(args) {
  return args.length ? args[0] : 'none'
}
export function n99_D_b(args) {
  return args[0] || 'none'
}

export function o00_D_a(a, b) {
  return a.length - b.length
}
export function o00_D_b(a, b) {
  return b.length - a.length
}

export function o01_D_a(obj, path) {
  return path.split('.').reduce((o, k) => o && o[k], obj)
}
export function o01_D_b(obj, path) {
  return path.split('.').reduce((o, k) => (o ? o[k] : undefined), obj)
}

export function o02_D_a(list, size) {
  var out = []
  for (var i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}
export function o02_D_b(list, size) {
  var out = []
  for (var i = 0; i < list.length; i += size) out.push(list.slice(i, size))
  return out
}

export function o03_D_a(grid, x, y) {
  return grid[y][x]
}
export function o03_D_b(grid, x, y) {
  return grid[x][y]
}

export function o04_D_a(t) {
  return t.rows[0].cells[0].text
}
export function o04_D_b(t) {
  return t.rows[0].cells[0].value
}

export function o05_D_a(list) {
  return list.length && list[0].id
}
export function o05_D_b(list) {
  return list.length && list[0].key
}

export function o06_D_a({ items = [] }) {
  return items.length
}
export function o06_D_b({ items = [] }) {
  return items.length + 1
}

export function o07_D_a(list) {
  for (var i = 0; i < list.length; i++) list[i].done = true
}
export function o07_D_b(list) {
  for (var i = 0; i < list.length; i++) list[i].seen = true
}

export function o08_D_a(nodes, fn) {
  for (var i = 0; i < nodes.length; i++) fn(nodes[i])
}
export function o08_D_b(nodes, fn) {
  for (var i = 0; i < nodes.length; i++) fn(nodes[i], i)
}

export function o09_D_a(a, b) {
  for (var k in b) if (b.hasOwnProperty(k)) a[k] = b[k]
  return a
}
export function o09_D_b(a, b) {
  for (var k in b) if (b.hasOwnProperty(k) && !(k in a)) a[k] = b[k]
  return a
}

export function o10_D_a(fn) {
  var args = Array.prototype.slice.call(arguments, 1)
  return fn.apply(null, args)
}
export function o10_D_b(fn) {
  var args = Array.prototype.slice.call(arguments)
  return fn.apply(null, args)
}

export function o11_D_a(list, name) {
  return list.map(function (x) {
    return x[name]
  })
}
export function o11_D_b(list, name) {
  return list.map(function (x) {
    return x[name] || ''
  })
}

export function o12_D_a(a, b) {
  return Object.keys(a).every((k) => a[k] === b[k])
}
export function o12_D_b(a, b) {
  return Object.keys(b).every((k) => a[k] === b[k])
}

export function o13_D_a(el) {
  return el.offsetWidth > 0 && el.offsetHeight > 0
}
export function o13_D_b(el) {
  return el.offsetWidth > 0 || el.offsetHeight > 0
}

export function o14_D_a(url) {
  return url.indexOf('?') === -1 ? url + '?' : url + '&'
}
export function o14_D_b(url) {
  return url.indexOf('?') < 1 ? url + '?' : url + '&'
}

export function o15_D_a(x) {
  return x.a[x.b].c
}
export function o15_D_b(x) {
  return x.a[x.b].d
}

export function o16_D_a(rows, key) {
  return rows.filter((r) => r[key].on)
}
export function o16_D_b(rows, key) {
  return rows.filter((r) => r[key].off)
}
