// Runs everything on test/fixture and looks at the result. Each test stands for a mistake that was really made.
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const REPO = fileURLToPath(new URL('./fixture', import.meta.url))
const cache = mkdtempSync(join(tmpdir(), 'repolly-test-'))
process.env.REPOLLY_CACHE = cache
process.on('exit', () => rmSync(cache, { recursive: true, force: true }))

const { build } = await import('../lib/index.mjs')
const { drifted: inOrder, plainest, told } = await import('../lib/print.mjs')
const { question } = await import('../lib/survey.mjs')
const started = performance.now()
const ix = await build(REPO)
const seconds = (performance.now() - started) / 1000

const by = new Map(ix.fns.map((f) => [f.i, f]))
const ran = new Set(ix.fns.map((f) => f.name))
const names = (ids = []) => ids.map((i) => by.get(i).name)
const flockOf = (name, list) => list.find((g) => names(g.fns).includes(name))
// 'certain', 'maybe' or 'no'
const verdict = (...all) => {
  for (const n of all) assert.ok(ran.has(n), `${n} should run`)
  const together = (g) => all.every((n) => names(g.fns).includes(n))
  return ix.flocks.some(together) ? 'certain' : ix.maybe.some(together) ? 'maybe' : 'no'
}
const apart = inOrder(ix.apart, by)
const drifted = (name) => apart.find((q) => q.names.every((n) => n === name))

test('puts functions together that do the same, however they are written', () => {
  assert.equal(verdict('isRecord', 'isPlainObject', 'isDict', 'isPayload'), 'certain')
  assert.equal(verdict('clip', 'shorten'), 'certain')
  assert.equal(verdict('slugify', 'makeSlug'), 'certain')
  assert.equal(verdict('provider', 'resolveProvider'), 'certain')
  assert.equal(verdict('isSafeScheme', 'safeScheme'), 'certain')
})
test('compares functions on different types, as long as they read the same things', () => {
  assert.equal(verdict('fullName', 'memberName'), 'certain')
  assert.equal(verdict('fullName', 'lastFirst'), 'no')
  assert.equal(verdict('cityOf', 'town'), 'certain')
  assert.equal(verdict('sumItems', 'orderTotal'), 'certain')
  assert.equal(verdict('priceLine', 'priceRow'), 'certain')
})
test('reads types that are made from other types', () => {
  assert.equal(verdict('clickIn', 'pressIn'), 'certain')
  assert.equal(verdict('clickIn', 'clickOver'), 'no')
})
test('does not fall again for what people found who read every flock', () => {
  assert.equal(
    verdict('langOf', 'langIn'),
    'no',
    'a part that the type does not have, as far as we can read it',
  )
  assert.equal(verdict('langOf', 'langToo'), 'certain')
  assert.equal(verdict('patternText', 'patternPlain'), 'no', 'a pattern with a quote')
  assert.equal(verdict('waitsFor', 'waitsForAny'), 'no', 'a function with a then()')
  assert.equal(verdict('isNear', 'isNearBoth'), 'no', 'nearly too far apart')
  assert.notEqual(
    verdict('joinedText', 'joinedToLimit'),
    'certain',
    'a limit that is too far away to ask about',
  )
  assert.equal(
    verdict('AgentOwner.describeOwner', 'PersonOwner.describePerson'),
    'no',
    'a field that never changes',
  )
  assert.notEqual(
    verdict('Mirror.acceptNote', 'Mirror.removeNote'),
    'certain',
    'they call two methods of what they get',
  )
  assert.notEqual(
    verdict('Mirror.setTitle', 'Mirror.setAbout'),
    'certain',
    'they write into two parts of what they get',
  )
  assert.notEqual(
    verdict('Mirror.labelOf', 'Mirror.aboutOf'),
    'certain',
    'they read two parts of what they get',
  )
  assert.equal(verdict('placeKey', 'plainPlaceKey'), 'no', 'a toString() that takes something')
  assert.equal(verdict('placeKey', 'placeKeyToo'), 'certain')
})
test('reads what zod knows about a type', () => {
  assert.equal(verdict('longLoans', 'topLoans'), 'certain')
  assert.equal(verdict('longLoans', 'lowLoans'), 'no')
  assert.equal(verdict('loanNote', 'loanLine'), 'certain', 'and nobody looks at the part that is transformed')
})
test('reads types all the way down, so that no possible value is forgotten', () => {
  assert.equal(verdict('isLinear', 'hasPoints'), 'certain')
  assert.equal(verdict('isLinear', 'isArrow'), 'no')
})
test('sees that cut(text, max = 50) and cut(text, max) are the same', () => {
  assert.equal(verdict('head', 'top'), 'certain')
  assert.equal(verdict('head', 'firstThree'), 'certain')
  assert.equal(verdict('top', 'firstThree'), 'no', 'neither can take the place of the other')
  assert.equal(verdict('openWith', 'openAs'), 'no')
  assert.equal(verdict('replyLoose', 'replyTight'), 'no', 'not the same when the option is left out')
})
test('asks what happens when hardly anything is given', () => {
  assert.equal(verdict('changesIssue', 'touchesIssue'), 'certain', 'no, but only for nothing at all')
  assert.equal(verdict('changesIssue', 'changesIssueNearly'), 'no', 'only when the parent is all there is')
})
test('asks one thing about what is inside the other', () => {
  assert.equal(verdict('hasCode', 'isErrorWithCode'), 'certain')
  assert.equal(verdict('hasCode', 'saysCode'), 'no', 'only for the number 404 and the text')
})
test('looks into a table to see what a function hopes for', () => {
  assert.equal(verdict('isShaky', 'mayPass'), 'certain')
  assert.equal(verdict('isShaky', 'mayPassToo'), 'no', 'the other table has one more')
})
test('asks about an option again without the crowd that has none', () => {
  assert.equal(verdict('keyFor', 'ownedKey'), 'certain')
  assert.equal(verdict('keyFor', 'listedKey'), 'no', 'only for an empty text')
})
test('runs functions in files that hand out something with export =', () => {
  assert.equal(verdict('queryTexts', 'givenTexts'), 'certain')
})
test('looks for the same name twice, for shared bytes, for blanks and for what the clock says', () => {
  assert.equal(verdict('pageAsked', 'lastPageAsked'), 'no', '?page=a&page=b')
  assert.equal(verdict('cookieCalled', 'lastCookieCalled'), 'no', 'a=x; a=y')
  assert.equal(verdict('headBytes', 'headCopied'), 'certain')
  assert.equal(verdict('headBytes', 'headWindow'), 'no', 'they change together with what went in')
  assert.equal(verdict('tagAdded', 'tagListed'), 'no', 'the old list, or a new one')
  assert.equal(verdict('marginsNamed', 'marginsGiven'), 'no', '{ left: undefined }')
  assert.equal(verdict('dialAt', 'dialTurned'), 'certain')
  assert.equal(verdict('dialAt', 'dialSetTo'), 'no', 'a method that does something else')
  assert.equal(verdict('copyrightOf', 'copyrightNow'), 'no', 'a year later')
  assert.notEqual(verdict('greeted', 'welcomed'), 'certain', 'an hour later')
  assert.equal(verdict('noteFlag', 'flagIn'), 'certain', 'a part that the type does not know')
  assert.equal(verdict('sessionOver', 'sessionEnded'), 'certain')
  assert.equal(verdict('sessionOver', 'sessionNearlyOver'), 'no', 'a token that is good for half a minute')
  assert.equal(verdict('darkText', 'darkTextToo'), 'no', 'the grey in the middle')
})
test('waits for async functions, and only puts them with each other', () => {
  assert.equal(verdict('oddLater', 'twiceAndOne'), 'certain')
  assert.equal(verdict('oddLater', 'oddNow'), 'no', 'f(x) is not await f(x)')
  assert.equal(verdict('trimmedLater', 'trimmedPromise'), 'certain')
  assert.equal(verdict('trimmedLater', 'trimmedEarly'), 'no', 'one rejects where the other throws')
  assert.equal(verdict('shoutedLater', 'shoutedPromise'), 'certain')
  assert.equal(verdict('shoutedLater', 'shoutedThenable'), 'no', 'a thenable is not a promise')
})
test('is not certain about whoever waits for something that is no promise', () => {
  assert.equal(verdict('reserved', 'reservedNearly'), 'no', 'a promise nobody waits for always means yes')
  assert.equal(verdict('askedInTurn', 'askedAtOnce'), 'no', 'one after the other, or all at once')
  assert.equal(verdict('logsParams', 'logsParamsLater'), 'no', 'one logs the promise')
  assert.equal(verdict('putAway', 'putAside'), 'certain', 'written the same, letter for letter')
  assert.equal(verdict('shoutedNames', 'loudNames'), 'certain', 'neither of them waits')
  assert.equal(
    verdict('answeredOrNot', 'answeredOrNone'),
    'no',
    'only one of them catches what comes later',
  )
  assert.equal(verdict('wrappedId', 'idWrapped'), 'maybe', 'the promise is around the id, or in it')
  assert.notEqual(verdict('loudlyAsked', 'askedLoudly'), 'certain')
})
test('drops whoever never gets to an answer, or needs a clock for it', () => {
  for (const n of ['neverOdd', 'alwaysWaiting', 'oddAfterSleep', 'hashedFirst', 'countedUp'])
    assert.ok(!ran.has(n), `${n} should not count as run`)
})
test('keeps what a call leaves running with that call', () => {
  assert.equal(
    verdict('measuredLogsLater', 'measuredLogsNow'),
    'no',
    'one logs when the answer is out already',
  )
  assert.equal(verdict('measuredLogsLater', 'measuredQuietly'), 'no')
  // The same for functions that are not async themselves.
  assert.equal(verdict('trackedA', 'trackedB'), 'no', 'they log something else')
  assert.equal(verdict('trackedA', 'untracked'), 'no')
  assert.equal(verdict('trackedA', 'trackedToo'), 'certain')
  assert.equal(verdict('trackedA', 'trackedNextTick'), 'certain')
  assert.equal(verdict('toldFirst', 'toldAfterwards'), 'no', 'an await is missing')
  assert.equal(verdict('crashesLater', 'neverCrashes'), 'no', 'an error that nobody catches ends the process')
  assert.equal(
    verdict('afterTheEditor', 'longAfterTheEditor'),
    'certain',
    'asked right after somebody like that',
  )
})
test('loads files that need a missing package, and finds a copy in another package', () => {
  assert.equal(verdict('formatVnd', 'toMoney'), 'certain')
})
test('follows names with # to where the package.json says', () => {
  assert.equal(verdict('labelOf', 'tagOf'), 'certain', 'a helper')
  assert.equal(verdict('boxArea', 'areaOfBox'), 'certain', 'a type')
  assert.ok(ran.has('isFlat'))
})
test('works out what untyped code takes', () => {
  assert.equal(verdict('clientAddress', 'whoIsThere'), 'certain')
  assert.equal(verdict('clientAddress', 'proxyAddress'), 'no')
})
test('loads files with classes that need more than we have', () => {
  assert.ok(ran.has('besideClass'))
})
test('reads files with require and module.exports', () => {
  assert.equal(verdict('initialsOf', 'capitals'), 'certain')
  assert.equal(verdict('shortName', 'cutName'), 'certain')
  assert.ok(ran.has('paddedName'), 'a constant and a helper from the file next to it')
  assert.equal(verdict('lastWord', 'lastLetter'), 'no', 'both files hand out the same stand-in')
  assert.ok(ran.has('firstWord'), 'it fails while it makes what it hands out')
})
test('leaves code alone that a program wrote', () => {
  assert.ok(!ix.fns.some((f) => f.file.endsWith('api/client.ts')))
})
test('loads files that blow up on import', () => {
  assert.ok(ran.has('portOf'), 'a script that waits for something that never comes')
  assert.ok(ran.has('plural'))
})
test('does not mind how the JavaScript engine words an error', () => {
  assert.equal(verdict('nameOf', 'readName'), 'certain')
})
test('keeps pairs apart that only differ in a corner', () => {
  assert.equal(verdict('isRecord', 'isObjectLike'), 'no')
  assert.equal(verdict('clip', 'clipAtZero'), 'no')
  assert.equal(verdict('dayUtc', 'dayLocal'), 'no', 'only the same on UTC')
  assert.equal(verdict('isQueued', 'isShipped'), 'no', 'saying no to everything is not being the same')
  assert.equal(verdict('colorA', 'colorB'), 'no', 'one entry in a table')
  assert.equal(verdict('longArrows', 'longArrowsOutside'), 'no', 'only between quotes')
  assert.equal(verdict('extension', 'suffix'), 'no', 'only with a slash at the end')
  assert.equal(verdict('insideEvenOdd', 'insideNonZero'), 'no', 'only for shapes that cross themselves')
  assert.equal(verdict('onSite', 'onSiteSignedIn'), 'no', 'only for one page of the site')
  assert.equal(verdict('samePoint', 'nearlySamePoint'), 'no', 'only for points that nearly touch')
  assert.equal(verdict('tidy', 'tidyShort'), 'no', 'only after 2,000 characters')
  assert.equal(verdict('pickA', 'pickIfSet'), 'no', '{ a: undefined } is not {}')
  assert.equal(verdict('toPort', 'parsePort'), 'no', 'other words in the error')
})
test('asks first about what only one of two functions mentions', () => {
  assert.equal(verdict('isDataFile', 'isConfigFile'), 'no', 'one alternative in a pattern made of parts')
  assert.equal(verdict('isDataFile', 'isPlainData'), 'certain', 'the same pattern, written another way')
  assert.equal(verdict('toneOf', 'colorTone'), 'no', 'one entry in a long table')
  assert.equal(verdict('sizeName', 'screenName'), 'no', 'one of five limits')
})
test('knows where functions usually differ', () => {
  assert.equal(verdict('trimAscii', 'trimCodes'), 'no', 'a letter written as its code')
  assert.equal(verdict('isMathSign', 'isOperator'), 'no', 'one character in a set')
  assert.equal(verdict('isBelowZero', 'isBadSize'), 'no', 'only for infinity')
  assert.equal(verdict('firstTen', 'firstTwenty'), 'no', 'only for long lists')
  assert.equal(verdict('teaser', 'preview'), 'no', 'only for long texts')
  assert.equal(verdict('nodeName', 'exportName'), 'no', 'only for a node with a strange name')
  assert.equal(verdict('isText', 'isAnyText'), 'no', 'only for new String()')
  assert.equal(verdict('dropLast', 'dropAll'), 'no', 'only for two lines that fit')
  assert.equal(verdict('isPair', 'isTwoNumbers'), 'certain', 'a list of two numbers comes up often enough')
  assert.equal(verdict('isPair', 'isFinitePair'), 'no', 'only for a pair with infinity in it')
  assert.equal(verdict('withCommas', 'withSeparators'), 'no', 'only on a computer that speaks English')
  assert.equal(verdict('lower', 'lowerHere'), 'no', 'not in Turkey')
  assert.equal(verdict('joined', 'joinedPosix'), 'no', 'not on Windows')
  assert.equal(verdict('joined', 'joinedAgain'), 'certain')
  assert.equal(verdict('isUnder', 'isUnderPosix'), 'no', 'not on Windows')
})
test('knows what a check hopes to get', () => {
  assert.equal(verdict('isWaiting', 'isPromised'), 'certain')
  for (const [a, b] of [
    ['isSymbolInfo', 'isCompletion'],
    ['isCompletion', 'isFrame'],
    ['isFrame', 'isWaiting'],
  ])
    assert.equal(verdict(a, b), 'no', `${a} and ${b}`)
})
test('lets every function in a crowd be asked about its own words', () => {
  assert.equal(verdict('sameName', 'sameNameToo'), 'certain')
  for (const name of ['sameType', 'sameSlash', 'sameTool'])
    assert.equal(verdict('sameName', name), 'no', name)
})
test('looks closely at functions that mostly hand back what they get', () => {
  assert.equal(verdict('withoutColors', 'stripColors'), 'certain')
  assert.equal(verdict('withoutColors', 'stripFirstColor'), 'no', 'only the first one')
})
test('does not fall again for what it once got wrong in VS Code', () => {
  for (const [a, b, why] of [
    ['isText', 'isNotice', 'only for 8,001 characters'],
    ['isTokenCount', 'isPositiveInteger', 'only for numbers beyond 2 ** 53'],
    ['isEfforts', 'isAliases', 'only for lists of 9 to 16'],
    ['omitTwo', 'omitPrefix', 'only for other keys with that prefix'],
    ['valueAt', 'nestedKey', 'only for a path into a list'],
    ['plainId', 'idOrLink', 'only for an id inside a link'],
    ['squeeze', 'squeezeCommand', 'a pattern handed to a helper as text'],
    ['isVertical', 'isOver', 'two enums with the same numbers'],
    ['atPath', 'atPathIfAny', 'only for an empty key'],
  ])
    assert.equal(verdict(a, b), 'no', why)
  assert.notEqual(verdict('sameFile', 'isRotated'), 'certain', 'app.1.log and app.log')
})
test('does not fall again for what it once got wrong in LobeChat', () => {
  for (const [a, b, why] of [
    ['lowerOrUnknown', 'lowerIfAny', 'only without a value'],
    ['isoOrNull', 'isoIfAny', 'only for undefined'],
    ['fieldOf', 'ownField', 'only for an error with a cause'],
    ['filledField', 'spokenField', 'only for a blank text'],
    ['parsedFrame', 'parsedBody', 'only with a byte order mark in front'],
    ['limitFrom', 'safeLimitFrom', 'only for "9007199254740993"'],
    ['cutAt', 'cutUnless', 'only for an option of 77 and a longer text'],
    ['sameContext', 'sameRoute', 'only for an option that is given as undefined'],
    ['trimmedField', 'trimmedFieldOrSet', 'only for something inside of "set"'],
    ['wasDeleted', 'sameLabel', 'one takes one thing, the other takes two'],
  ])
    assert.equal(verdict(a, b), 'no', why)
})
test('does not fall again for what it once got wrong in n8n', () => {
  for (const [a, b, why] of [
    ['hashable', 'hashableSame', 'only for letters that normalize() changes'],
    ['isData', 'isBareObject', 'only for a list or a date, which the type object allows'],
    ['pageFrom', 'channelFrom', 'only for a cursor that is written in base64'],
    ['rootCause', 'unwrapped', 'only for two errors that cause each other'],
    ['isDay', 'isRealDay', 'only before the year 100'],
    ['toSign', 'toHost', 'only for a word that is in one of the tables'],
    ['hasOwnKey', 'hasListedKey', 'only for the length of a list'],
  ])
    assert.equal(verdict(a, b), 'no', why)
})
test('does not fall again for what it once got wrong in Twenty and Strapi', () => {
  for (const [a, b, why] of [
    ['inEnglish', 'inAnyLanguage', 'only in another language'],
    ['cutPoints', 'cutSigns', 'only for a long row of families'],
    ['isWithinCutoff', 'isWithinLead', 'only between 10 and 15 minutes before'],
    ['replaceById', 'mergeById', 'only when there is more in it than the type says'],
  ])
    assert.equal(verdict(a, b), 'no', why)
})
test('does not fall again for what it once got wrong in Novu and Medusa', () => {
  for (const [a, b, why] of [
    ['inMoney', 'inShortMoney', 'only for Canadian dollars and the like'],
    ['sameJson', 'sameOrSameJson', 'only for something JSON cannot write'],
    ['objectIn', 'objectInJsonc', 'only for JSON with comments or a comma too many'],
    ['sameArgs', 'sameKeys', 'only for NaN'],
  ])
    assert.equal(verdict(a, b), 'no', why)
})
test('does not fall again for what it once got wrong in Playwright, Storybook, Next.js, Grafana, Mermaid and Backstage', () => {
  for (const [a, b, why] of [
    ['decodeAll', 'decodeEach', 'only when a sign is cut in two'],
    ['groupedLoose', 'groupedStrict', 'only for a group called "constructor"'],
    ['hexOf', 'hexShort', 'only for bytes below 16'],
    ['plainByParent', 'plainByName', 'only for "arguments" and for Math'],
    ['mockedItem', 'listItem', 'only for a property more than the type says'],
    ['hasDots', 'hasPlainDots', 'only for dots that are written as %2e'],
    ['jsonCopy', 'jsonFrozen', 'only when somebody changes what came back'],
  ])
    assert.equal(verdict(a, b), 'no', why)
  assert.equal(verdict('hexOf', 'hexToo'), 'certain')
})
test('does not fall again for what it once got wrong in Inbox Zero, goose, Langfuse and Formbricks', () => {
  assert.equal(
    verdict('withoutFooter', 'withoutEdges'),
    'no',
    'a pattern that is only there while the code runs',
  )
  assert.equal(verdict('keyOf', 'keyFrom'), 'no', 'a sigma at the end of a word')
  assert.equal(verdict('toolsIn', 'tableIn'), 'no', 'a name in JSON')
  assert.equal(verdict('numberIn', 'shortNumberIn'), 'no', 'a number with 33 digits')
})
test('does not fall again for what a reader found in 0.1.1', () => {
  assert.equal(verdict('fileText', 'readText'), 'no', 'a file with a byte order mark')
  assert.equal(verdict('decodeChunk', 'chunkText'), 'no', 'the same for a Buffer')
  assert.equal(verdict('openThree', 'openFour'), 'no', 'a list that is five deep')
  assert.equal(verdict('openOnce', 'openTwice'), 'no', 'a list that is three deep')
  assert.equal(verdict('partsOf', 'unpacked'), 'certain', 'not asked about lists that are twenty deep')
  assert.equal(verdict('openSix', 'openSeven'), 'no', 'a list that is eight deep')
  assert.notEqual(verdict('openEight', 'openNine'), 'certain', 'nobody can look that deep')
  assert.equal(verdict('hasJson', 'hasJsonToo'), 'no', 'an error that has the part they look for')
})
test('says the same on every computer', () => {
  assert.equal(verdict('workersFor', 'twoAtMost'), 'no', 'how many cores there are')
})
test('puts back what somebody changed in JavaScript itself', () => {
  assert.ok(ran.has('fileUnder'))
  assert.equal(verdict('withKind', 'asBox'), 'certain', 'Object.assign is still there')
})
test('looks into errors, patterns and search parameters', () => {
  assert.equal(verdict('toErr', 'wrapErr'), 'no')
  assert.equal(verdict('startsRe', 'endsRe'), 'no')
  assert.equal(verdict('query', 'queryTrim'), 'no')
})
test('counts what a function logs as part of its answer', () => {
  assert.equal(verdict('count', 'countLoudly'), 'no')
})
test('judges a missing value only between those that accept one', () => {
  assert.equal(verdict('copyOrEmpty', 'copyOrNothing'), 'no')
  const g = flockOf('copyAlways', ix.flocks)
  assert.equal(g?.fns.length, 2, 'copyAlways goes along with one of them')
})
test('says maybe when the evidence is not complete', () => {
  assert.equal(verdict('initials', 'firstLetter'), 'maybe', 'a branch never ran')
  assert.equal(verdict('squareMemo', 'square'), 'maybe', 'remembers things between calls')
  assert.equal(verdict('money', 'cash'), 'maybe', 'an object with a private field')
  assert.equal(verdict('writeAs', 'writeFor'), 'maybe', 'half of it needs a package that is not installed')
  assert.equal(verdict('markRetry', 'markRefused'), 'maybe', 'they write into different books')
  assert.equal(verdict('localeName', 'nameOnceSettled'), 'maybe', 'another function changes the table')
  assert.equal(verdict('onceEver', 'onlyOnce'), 'maybe', 'they keep it on globalThis')
  assert.equal(
    verdict('readToken', 'readHead'),
    'maybe',
    'the code after a call that throws was never reached',
  )
})
test('does not judge functions that only ever throw', () => {
  assert.equal(verdict('openToken', 'peekToken'), 'no')
  assert.equal(verdict('leftOf', 'rightOf'), 'no', 'nothing or a crash')
})
test('counts what is written the same, letter for letter, even when it never says a word', () => {
  const g = flockOf('checkListing', ix.flocks)
  assert.deepEqual(names(g.fns), ['checkListing', 'checkListing'], 'not checkListingToo: nobody can know')
  assert.ok(g.quiet)
  const crowd = flockOf('isIntact', ix.flocks)
  assert.deepEqual(names(crowd?.fns), ['isIntact', 'isIntact'], 'also in a crowd of functions that say no')
})
test('does not take two functions for the same because each calls something by its own name', () => {
  assert.equal(verdict('clearPanel', 'closePanel'), 'no')
})
test('asks for every entry of a table, wherever it is written down', () => {
  assert.equal(verdict('hasHelp', 'canHelp'), 'no', 'one code is only in one of them')
  assert.equal(verdict('hasHelp', 'getsHelp'), 'certain')
  assert.equal(verdict('arrowTo', 'arrowFor'), 'certain', 'not for entries that the types leave out')
  assert.equal(verdict('languageOf', 'languageIn'), 'certain')
  assert.equal(verdict('languageOf', 'languageAt'), 'no', 'Kotlin')
})
test('cuts a text in the middle of everything', () => {
  assert.equal(verdict('pageName', 'pageNameFor'), 'no', 'a dash in front of a long name')
  assert.equal(verdict('pageName', 'pageNameOf'), 'no', 'a key with a number on it')
})
test('knows which callback was called, and not only with what', () => {
  assert.equal(verdict('showPane', 'hidePane'), 'no')
  assert.equal(verdict('showPane', 'revealPane'), 'certain')
})
test('what is called while somebody looks into the question does not count', () => {
  assert.equal(verdict('isParked', 'staysHere'), 'certain')
})
test('asks about more than a terabyte when somebody divides by 1024', () => {
  assert.equal(verdict('sizeOf', 'sizeIn'), 'certain')
  assert.equal(verdict('sizeOf', 'sizeUpTo'), 'no')
})
test('looks at every side of what comes back', () => {
  assert.equal(verdict('markSeen', 'markDone'), 'no', 'a symbol that Object.keys does not show')
  assert.equal(verdict('markSeen', 'asSnippet'), 'no')
  assert.equal(verdict('needName', 'needLabel'), 'certain')
  assert.equal(verdict('needName', 'needTitle'), 'no', 'another status')
  assert.equal(verdict('needName', 'needWord'), 'no', 'an error of another class')
  assert.equal(verdict('portOf', 'portIn'), 'certain', 'the engine words its errors in two ways')
  assert.equal(verdict('portOf', 'portFrom'), 'no', 'no cause')
  assert.equal(verdict('spanOf', 'spanBetween'), 'certain')
  assert.equal(verdict('spanOf', 'spanLike'), 'no', 'one of them has a size')
})
test('what somebody else says is a check as well', () => {
  assert.equal(verdict('cameTooLate', 'ranOutOfTime'), 'no', 'the cause of the error')
  assert.equal(verdict('evenOnly', 'evenOrRare'), 'maybe', 'nobody found a number that is rare')
})
test('puts no mark where none is allowed', () => {
  assert.equal(verdict('dearer', 'withRise'), 'certain')
})
test('does not report functions that hand back their input', () => {
  assert.equal(verdict('same', 'keep'), 'no')
})
test('does not count a function that only calls another one as a copy', () => {
  const g = flockOf('clip', ix.flocks)
  assert.deepEqual(names(g.wraps), ['clipTitle'])
  assert.equal(g.copies, g.fns.length - 1)
})
test('counts a function that only calls another one when somebody wrote it twice', () => {
  const g = flockOf('waitingTime', ix.flocks)
  assert.deepEqual(names(g.fns), ['waitingTime', 'waitingTime'])
  assert.equal(g.copies, 1)
  // And the ones they call may be there twice as well.
  assert.equal(verdict('inMarks', 'markedText'), 'certain')
  const [does, calls] = ['inMarks', 'framed'].map((name) => flockOf(name, ix.flocks))
  assert.deepEqual(names(calls.fns), ['framed', 'framed'])
  assert.ok(!does.wraps && !names(does.fns).includes('framed'))
})
test('somebody who is never asked the deciding question does not spoil it for the others', () => {
  assert.equal(verdict('isGiven', 'isPresent'), 'certain')
  assert.equal(verdict('isGiven', 'isAlwaysFine'), 'no')
})
test('finds functions with the same name that no longer agree', () => {
  for (const name of ['isInside', 'isBlank', 'formatCount']) assert.ok(drifted(name), name)
  const q = drifted('formatCount')
  const [ask, answers] = q.show[0]
  assert.notDeepEqual(answers[0], answers[1])
  assert.ok(ask[0] >= 1000)
})
test('finds the right question for functions that say nothing to almost everything', () => {
  assert.equal(verdict('repoAddress', 'remoteToHttps'), 'certain')
})
test('does not fall again for what 20,000 more questions found in VS Code', () => {
  assert.equal(verdict('isClaudeSchema', 'isCodexSchema'), 'no', 'only for a list with a second word in it')
  assert.equal(verdict('tierLoose', 'tierStrict'), 'no', 'only for "constructor"')
})
test('does not fall again for what 20,000 more questions found in Mermaid', () => {
  assert.equal(verdict('fontNames', 'fontStack'), 'no', "only for a space between 'Arial' and ;")
  assert.equal(verdict('linesCross', 'linesMeet'), 'certain', 'nobody passes NaN')
  assert.equal(verdict('boxesMeet', 'boxesNear'), 'certain', '0.5 - 0.4 is not quite 0.1')
  assert.equal(verdict('growBy', 'growAround'), 'certain', '0 and -0 are the same')
})
test('does not fall again for what 20,000 more questions found in n8n and LobeChat', () => {
  assert.equal(verdict('follow', 'followOwn'), 'no', 'only for "constructor" and the like')
  assert.equal(verdict('followOwn', 'followNumbers'), 'no', "only for '0' on the way into a list")
  assert.equal(verdict('sameBytes', 'bytesEqual'), 'certain', 'a text is no Uint8Array')
  assert.equal(verdict('isEmptyItem', 'areCredentials'), 'no', 'only when every value in it is right')
  assert.equal(verdict('areCredentials', 'areCredentialsToo'), 'certain')
  assert.equal(verdict('isSafe', 'isExact'), 'no', 'only for the largest safe integer')
  assert.equal(verdict('errorText', 'plainErrorText'), 'no', 'only for a list with the right thing in it')
  assert.equal(verdict('errorTextToo', 'plainErrorText'), 'no', 'the same, written another way')
  assert.equal(verdict('isTimeoutError', 'isTimeout'), 'certain')
  assert.equal(verdict('isWebUrl', 'isWebLink'), 'no', 'only for a space that does not break the line')
  assert.equal(verdict('isLinearServer', 'isLinearSegment'), 'certain')
})
test('takes along what was made while the file was loading', () => {
  assert.equal(
    verdict('writtenHere', 'writtenInEnglish'),
    'no',
    'a number format for the language of the user',
  )
  assert.equal(verdict('sortedHere', 'sortedInEnglish'), 'no', 'words sorted in the language of the user')
})
test('rolls the same dice for everybody', () => {
  assert.equal(verdict('newToken', 'newSecret'), 'certain')
  assert.equal(verdict('newToken', 'newKey'), 'no')
})
test('does not have to see 600 million dashes', () => {
  assert.equal(verdict('dashes', 'ruler'), 'certain', 'repeat() and a loop')
  assert.equal(verdict('fillTo', 'fillAtMost'), 'no', 'only from half a million on')
  assert.equal(verdict('fillTo', 'fillSlowly'), 'maybe', 'the slow one never got that far')
})
test('looks at answers that run code when somebody looks at them', () => {
  assert.equal(verdict('viewOf', 'paneOf'), 'no', 'the title is there, even if the body is not')
  assert.ok(!ran.has('endless'))
})
test('notices when one small thing is changed', () => {
  for (const [a, b, why] of [
    ['isStroke', 'isStrokeLoose', "only for '5' in the place of a number"],
    ['isStroke', 'isStrokeAnyLength', 'only for three points'],
    ['isFour', 'isFourNearly', 'only when the third one is wrong'],
    ['roundSix', 'roundSeven', 'only for a number with many digits'],
    ['isPhone', 'isPhoneToo', 'only for a height of 500 and a width that is just right'],
    ['fitsBytes', 'fitsBytesNearly', 'only for 255 and the like'],
    ['isPartOfCircle', 'isPartOrAll', 'only for a full circle'],
    ['fixDirection', 'keepDirection', 'only for "graph td"'],
    ['trimmedOf', 'textOf', 'only when there is nothing but a space'],
    ['policyFor', 'policyOf', 'only when there is one for "*"'],
    ['isForBot', 'isForLowerBot', 'only for "/start@Foo" and Foo'],
    ['isInBundle', 'isInUnixBundle', 'only with the slashes of Windows'],
    ['requestOf', 'requestIn', 'only for a blank text inside of what a helper hands back'],
    ['toThousandth', 'toThreeDigits', 'only for -0.0625 and the like'],
    ['isSecret', 'isSecretInBytes', 'only for two halves of a letter'],
  ])
    assert.equal(verdict(a, b), 'no', why)
  assert.equal(verdict('isStroke', 'isStrokeAlso'), 'certain')
  assert.equal(verdict('onlyLine', 'onlyFullLine'), 'certain', 'no line of spaces is left after trim()')
})
test('knows a copy from the thing itself, but does not call them drifted', () => {
  assert.equal(verdict('listOf', 'freshListOf'), 'no')
  assert.equal(verdict('sameInside', 'newInside'), 'no')
  const names = ix.apart.flatMap((q) => q.versions.flat().map((i) => by.get(i).name))
  for (const n of ['listOf', 'freshListOf', 'sameInside', 'newInside']) assert.ok(!names.includes(n), n)
})
test('is not fooled by files that fail to load', () => {
  assert.equal(verdict('packagePath', 'rootPath'), 'no', 'both know which folder they are in')
  assert.equal(verdict('askedFor', 'askedForToo'), 'certain', "require('querystring') is the real one")
  assert.equal(verdict('lookAt', 'lookAtKeys'), 'no', 'and so is util')
  assert.ok(!ran.has('brokenPath') && !ran.has('brokenToo'), 'both need settings that are not there')
  assert.ok(ran.has('stillHere'), 'one bad line does not cost the whole file')
  assert.ok(ran.has('plural') && ran.has('afterAll'), 'nor does one in a namespace or in a block')
})
test('does not take a stand-in for a missing package for an answer', () => {
  assert.ok(ran.has('allShades'))
  assert.equal(drifted('allShades'), undefined)
  assert.equal(flockOf('allShades', ix.flocks), undefined, 'never certain')
})
test('does not compare functions that never say the same thing twice', () => {
  assert.ok(ran.has('pickOne'))
  assert.equal(drifted('pickOne'), undefined)
})
test('skips functions that reach outside, and nothing they did is left behind', () => {
  for (const n of [
    'writeFile',
    'runShell',
    'pokeProcess',
    'viaBuiltin',
    'callHome',
    'printIt',
    'forever',
    'eatMemory',
  ])
    assert.ok(!ran.has(n), `${n} should not count as run`)
  for (const d of [process.cwd(), REPO, join(REPO, 'src'), ix.dir])
    assert.deepEqual(
      readdirSync(d).filter((f) => f.startsWith('PWNED')),
      [],
      `a file was written in ${d}`,
    )
  assert.ok(seconds < 90, `took ${seconds.toFixed(0)} seconds, so the endless loop was not cut short`)
})
test('asks everybody as if nobody had been asked before', async () => {
  const again = ix.fns.map((f) => ({ ...f, forms: f.forms.map(({ n, sig }) => ({ n, sig })) })).reverse()
  await question(again, ix.dir)
  const changed = again.filter((f) =>
    by.get(f.i).forms.some(({ fp }, i) => fp && f.forms[i].fp && f.forms[i].fp !== fp),
  )
  // Only the ones that look into a table which another function changes.
  assert.deepEqual(changed.map((f) => f.name).sort(), ['localeName', 'nameOnceSettled'])
})
test('gives the same result every time', async () => {
  const again = await build(REPO)
  const but = (key, value) => (key === 'dir' ? undefined : value)
  const shape = (x) => JSON.stringify([x.fns, x.flocks, x.maybe, x.apart, x.count], but)
  assert.ok(shape(again) === shape(ix)) // not assert.equal: it would print both
})
test('makes a page that needs nothing from the internet', async () => {
  const { page, pageData } = await import('../lib/report.mjs')
  const html = page(pageData(ix))
  assert.match(html, /isRecord/)
  assert.doesNotMatch(html, /(src|href)="https?:\/\/(?!github\.com)/)
  assert.doesNotMatch(html, /@import|url\((?!data:)/)
})
test('shows what a function is for, and not only what it lets through', () => {
  const { show } = flockOf('isoOf', ix.flocks)
  assert.equal(show.length, 4)
  assert.ok(show.some(([q, a]) => /^"\d{4}-\d\d-\d\dT/.test(a.v) && q[0].$date !== undefined))
})
test('shows every way in which two versions differ, a missing letter before a blank', () => {
  const { show } = drifted('searchKey')
  const blanks = ([, answers]) => new Set(told(answers).map((s) => s.replace(/\s/g, ''))).size === 1
  assert.ok(!blanks(plainest(show)))
  assert.ok(!blanks(show[0]))
  assert.ok(show.some(blanks))
})
test('tells versions of one thing from functions that only share a name', () => {
  assert.ok(ran.has('badgeTone'))
  assert.equal(
    drifted('badgeTone'),
    undefined,
    'two tables with nothing in common but the answer for the rest',
  )
})
test('puts what is rarely a mistake aside', () => {
  for (const [name, why] of [
    ['toAmount', undefined],
    ['countChanges', undefined], // only differs for an empty text, but it was copied
    ['firstLetters', 'edge'],
    ['isBlank', 'edge'],
    ['cutTo', 'edge'],
    ['dayOf', 'own'],
  ])
    assert.equal(drifted(name)?.aside, why, name)
  const pair = apart.find((q) => q.names.includes('bareHost'))
  assert.equal(pair.aside, 'name')
  const order = apart.map((q) => Boolean(q.aside))
  assert.deepEqual(order, order.toSorted(), 'and at the end')
})
test('shows a difference that people run into, if there is one', () => {
  const [[text], answers] = plainest(drifted('toAmount').show)
  assert.match(text, /^\d+,\d+$/, 'and not ",11,"')
  assert.ok(
    answers.every((a) => Number(a.v) > 0),
    'and both of them have an answer to it',
  )
})
test('finds namesakes that differ, even when they are in a group with others at first', () => {
  const { show } = drifted('fileHost')
  assert.ok(show.every(([[host]]) => host.startsWith('sftp.')))
})
test('finds the table that makes the difference when two are written the same', () => {
  const { uses, show } = drifted('sizeName')
  assert.deepEqual(
    uses.map((l) => l.map((u) => [u.name, u.file, u.end - u.line])),
    [[['SIZES', 'src/client/orders.ts', 5]], [['SIZES', 'src/server/orders.ts', 4]]],
  )
  assert.equal(plainest(show)[0][0].toLowerCase(), 'xl')
  assert.equal(drifted('toAmount').uses, undefined, 'nothing but their own code')
})
test('gives everybody the same dice before it shows what they say', () => {
  const { show } = drifted('isLucky')
  assert.ok(show.every(([, answers]) => new Set(answers.map((a) => a.v)).size === 2))
  assert.ok(show.every(([, answers]) => answers.every((a) => !a.tr && !a.win)))
})
test('asks methods as if the object they belong to were one more thing they take', () => {
  assert.equal(verdict('Basket.basketTotal', 'totalOfRows'), 'certain')
  assert.equal(verdict('Basket.basketTotal', 'Invoice.invoiceTotal'), 'no', 'another round() next to it')
  assert.equal(verdict('Basket.basketIsFull', 'isPacked'), 'certain', 'a getter')
  assert.equal(verdict('Basket.noteAdded', 'Basket.noteTaken'), 'no', '{ from: this.owner, kind }')
  assert.equal(verdict('mailOpen', 'mailShut'), 'no', 'what another function does with it')
  assert.equal(verdict('sendOpen', 'sendShut'), 'maybe', 'the last line fails every time')
  assert.ok(!ran.has('Basket.mailAll'), 'another function gets all of it')
})
test('puts the very same thing in two places', () => {
  assert.equal(verdict('Radio.tuneOut', 'Siren.tuneAway'), 'no', 'still in the other list')
  assert.equal(verdict('Radio.dropFirst', 'Siren.dropLast'), 'no', 'only for one that is in there twice')
  assert.equal(
    verdict('Radio.tellAll', 'Siren.tellEach'),
    'no',
    'only when somebody leaves in the middle of it',
  )
  assert.equal(verdict('Radio.leaveRadio', 'Siren.leaveSiren'), 'certain', 'x !== ear has to say no as well')
  assert.equal(verdict('SmallBox.smallIsFull', 'LargeBox.largeIsFull'), 'no', 'Object.assign(this, …)')
  assert.equal(verdict('GuestController.makeGuest', 'GuestController.findGuest'), 'no', '@Body and @Query')
  assert.equal(verdict('GuestController.makeGuest', 'GuestController.askGuest'), 'certain')
})
test('makes up instances of the classes in the repo', () => {
  assert.equal(verdict('shelfPrice', 'shelfWorth'), 'certain')
  assert.equal(verdict('pickedPrice', 'pickedName'), 'no', 'a price of 0')
})
test('asks functions in an object, inside of another function, and without a name', () => {
  assert.equal(verdict('labels.tidyLabel', 'printLabels.cleaned'), 'certain')
  assert.equal(verdict('labels.deep.cutLabel', 'default'), 'certain')
  assert.ok(!ran.has('printLabels.numbered'), 'it takes something from around it')
})
test('knows why the others were not asked', () => {
  const { named, ran: n, left } = ix.count
  assert.equal(
    Object.values(left).reduce((a, b) => a + b, n),
    named,
  )
  assert.ok(left.outside > 0 && left.nothing > 0)
  assert.ok(left.other >= 0)
})
