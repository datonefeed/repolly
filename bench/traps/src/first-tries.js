// What people write in a small tool or in an interview, and what they try first.
export function z01_D_a(str) {
  return str
    .split(' ')
    .map(function (w) {
      return w[0].toUpperCase() + w.slice(1)
    })
    .join(' ')
}
export function z01_D_b(str) {
  return str
    .split(' ')
    .map(function (w) {
      return w[0].toUpperCase() + w.slice(1).toLowerCase()
    })
    .join(' ')
}
export function z02_D_a(arr) {
  return arr.sort(function (a, b) {
    return a - b
  })[0]
}
export function z02_D_b(arr) {
  return Math.min.apply(null, arr)
}
export function z03_D_a(arr) {
  return arr.sort()
}
export function z03_D_b(arr) {
  return arr.sort(function (a, b) {
    return a - b
  })
}
export function z04_D_a(a, b) {
  return a == b
}
export function z04_D_b(a, b) {
  return a === b
}
export function z05_D_a(obj) {
  return JSON.parse(JSON.stringify(obj))
}
export function z05_D_b(obj) {
  return Object.assign({}, obj)
}
export function z07_D_a(s) {
  return s === s.split('').reverse().join('')
}
export function z07_D_b(s) {
  s = s.toLowerCase()
  return s === s.split('').reverse().join('')
}
export function z08_D_a(n) {
  for (var i = 2; i < n; i++) if (n % i === 0) return false
  return n > 1
}
export function z08_D_b(n) {
  for (var i = 2; i * i < n; i++) if (n % i === 0) return false
  return n > 1
}
export function z09_D_a(arr, n) {
  return arr.slice(-n)
}
export function z09_D_b(arr, n) {
  return arr.slice(arr.length - n)
}
export function z10_D_a(o) {
  return o.a ? o.a : 'none'
}
export function z10_D_b(o) {
  return o.a !== undefined ? o.a : 'none'
}
export function z11_D_a(list) {
  return list.reduce((a, b) => a + b) / list.length
}
export function z11_D_b(list) {
  return list.length ? list.reduce((a, b) => a + b) / list.length : 0
}
export function z12_D_a(s) {
  return s.replace(' ', '-')
}
export function z12_D_b(s) {
  return s.replace(/ /g, '-')
}
export function z13_D_a(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-')
}
export function z13_D_b(s) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
export function z14_D_a(x) {
  return x && x.length > 0
}
export function z14_D_b(x) {
  return !!(x && x.length > 0)
}
export function z15_D_a(a, b) {
  return a.x === b.x && a.y === b.y
}
export function z15_D_b(a, b) {
  return a.x === b.x || a.y === b.y
}
export function z16_D_a(list, from, to) {
  var x = list[from]
  list.splice(from, 1)
  list.splice(to, 0, x)
  return list
}
export function z16_D_b(list, from, to) {
  var x = list[from]
  list.splice(to, 0, x)
  list.splice(from, 1)
  return list
}
export function z17_D_a(ms) {
  return Math.floor(ms / 1000 / 60) + ':' + (Math.floor(ms / 1000) % 60)
}
export function z17_D_b(ms) {
  return Math.floor(ms / 1000 / 60) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0')
}
export function z18_D_a(price, tax) {
  return price + price * tax
}
export function z18_D_b(price, tax) {
  return price + (price * tax) / 100
}
export function z19_D_a(price) {
  return '$' + price.toFixed(2)
}
export function z19_D_b(price) {
  return '$' + Math.round(price * 100) / 100
}
export function z20_D_a(arr) {
  return arr.filter((x, i) => arr.indexOf(x) !== i)
}
export function z20_D_b(arr) {
  return arr.filter((x, i) => arr.lastIndexOf(x) !== i)
}
export function z21_D_a(a, b) {
  return a.filter((x) => b.includes(x))
}
export function z21_D_b(a, b) {
  return a.filter((x) => !b.includes(x))
}
export function z22_D_a(a, b) {
  return a.concat(b.filter((x) => !a.includes(x)))
}
export function z22_D_b(a, b) {
  return a.concat(b)
}
export function z23_D_a(user) {
  return user.age >= 18
}
export function z23_D_b(user) {
  return user.age > 18
}
export function z24_D_a(user) {
  return user.roles.indexOf('admin') !== -1
}
export function z24_D_b(user) {
  return user.roles.indexOf('admin') > 0
}
export function z25_D_a(err, res) {
  if (err) return res.status(500).send(err.message)
  res.send('ok')
}
export function z25_D_b(err, res) {
  if (err) return res.status(500).send(err)
  res.send('ok')
}
export function z26_D_a(q) {
  return 'SELECT * FROM users WHERE id = ' + q.id
}
export function z26_D_b(q) {
  return "SELECT * FROM users WHERE id = '" + q.id + "'"
}
export function z27_D_a(n) {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}
export function z27_D_b(n) {
  return n.toLocaleString()
}
export function z28_D_a(d) {
  return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear()
}
export function z28_D_b(d) {
  return d.getDate() + '/' + d.getMonth() + '/' + d.getFullYear()
}
export function z29_D_a(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}
export function z29_D_b(year) {
  return year % 4 === 0 && year % 100 !== 0
}
export function z30_D_a(s) {
  return /^\S+@\S+\.\S+$/.test(s)
}
export function z30_D_b(s) {
  return /^\S+@\S+$/.test(s)
}
export function z31_D_a(s) {
  return s.length >= 8 && /[A-Z]/.test(s) && /[0-9]/.test(s)
}
export function z31_D_b(s) {
  return s.length >= 8 && /[A-Z]/.test(s)
}
export function z32_D_a(cart) {
  let t = 0
  for (const x of cart.items) t += x.price * x.qty
  return t > 100 ? t * 0.9 : t
}
export function z32_D_b(cart) {
  let t = 0
  for (const x of cart.items) t += x.price * x.qty
  return t >= 100 ? t * 0.9 : t
}
export function z33_D_a(nodes, id) {
  for (const n of nodes) {
    if (n.id === id) return n
    const f = n.children && z33_D_a(n.children, id)
    if (f) return f
  }
  return null
}
export function z33_D_b(nodes, id) {
  for (const n of nodes) {
    if (n.id === id) return n
  }
  return null
}
export function z34_D_a(o, path) {
  let x = o
  for (const k of path.split('.')) x = x[k]
  return x
}
export function z34_D_b(o, path) {
  let x = o
  for (const k of path.split('.')) x = x?.[k]
  return x
}
export function z35_D_a(a, b) {
  return a > b ? a : b
}
export function z35_D_b(a, b) {
  return Math.max(a, b)
}
export function z36_D_a(s, n) {
  return s.length > n ? s.substr(0, n - 1) + '…' : s
}
export function z36_D_b(s, n) {
  return s.length > n ? s.substr(0, n) + '…' : s
}
export function z37_D_a(list) {
  return list.map((x) => x.id).join()
}
export function z37_D_b(list) {
  return list
    .map((x) => x.id)
    .sort()
    .join()
}
export function z38_D_a(h) {
  return h > 12 ? h - 12 + ' PM' : h + ' AM'
}
export function z38_D_b(h) {
  return h >= 12 ? h - 12 + ' PM' : h + ' AM'
}
export function z39_D_a(url) {
  return url.split('?')[0]
}
export function z39_D_b(url) {
  return url.split('#')[0].split('?')[0]
}
export function z40_D_a(url, key) {
  var m = url.match(new RegExp('[?&]' + key + '=([^&]*)'))
  return m && m[1]
}
export function z40_D_b(url, key) {
  var m = url.match(new RegExp('[?&]' + key + '=([^&#]*)'))
  return m && m[1]
}
export function z41_D_a(file) {
  return file.split('.').pop()
}
export function z41_D_b(file) {
  return file.slice(file.lastIndexOf('.') + 1)
}
export function z42_D_a(file) {
  return file.name.split('.').pop().toLowerCase() === 'png'
}
export function z42_D_b(file) {
  return file.type === 'image/png'
}
export function z43_D_a(bytes) {
  return bytes < 1024 ? bytes + ' B' : (bytes / 1024).toFixed(1) + ' KB'
}
export function z43_D_b(bytes) {
  return bytes < 1000 ? bytes + ' B' : (bytes / 1000).toFixed(1) + ' KB'
}
export function z44_D_a(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
}
export function z44_D_b(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 10))
}
export function z45_D_a(x) {
  return typeof x === 'number' && !isNaN(x)
}
export function z45_D_b(x) {
  return typeof x === 'number'
}
export function z46_D_a(m) {
  const r = {}
  for (const [k, v] of Object.entries(m)) r[v] = k
  return r
}
export function z46_D_b(m) {
  const r = {}
  for (const [k, v] of Object.entries(m)) r[k] = v
  return r
}
export function z47_D_a(items, page, size) {
  return items.slice((page - 1) * size, page * size)
}
export function z47_D_b(items, page, size) {
  return items.slice(page * size, (page + 1) * size)
}
export function z48_D_a(items, field, dir) {
  return items.sort((a, b) => (a[field] < b[field] ? -1 : 1) * (dir === 'asc' ? 1 : -1))
}
export function z48_D_b(items, field, dir) {
  return items.sort((a, b) => (a[field] < b[field] ? -1 : 1) * (dir === 'desc' ? 1 : -1))
}
export function z49_D_a(state, id) {
  return { ...state, todos: state.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) }
}
export function z49_D_b(state, id) {
  return { ...state, todos: state.todos.map((t) => (t.id === id ? { ...t, done: true } : t)) }
}
export function z50_D_a(state, id) {
  return { ...state, todos: state.todos.filter((t) => t.id !== id) }
}
export function z50_D_b(state, id) {
  return { ...state, todos: state.todos.filter((t) => t.id === id) }
}
