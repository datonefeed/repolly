// These come from Node and only compute, so they are the real ones here as well.
const querystring = require('querystring')
const { inspect } = require('node:util')
const EventEmitter = require('events')

exports.askedFor = (address) => querystring.parse(String(address).split('?')[1])
exports.askedForToo = function (address) {
  const [, rest] = String(address).split('?')
  return querystring.parse(rest)
}
exports.lookAt = (thing) => inspect(thing)
exports.lookAtKeys = (thing) => inspect(thing, { depth: 0 })
exports.isEmitter = (thing) => thing instanceof EventEmitter
