// Validates the OpenFloorPlan examples and conformance cases.
//
// Every file in examples/ must be valid against the schema and free of
// identity and reference problems. Every file in conformance/ must be listed
// in conformance/manifest.json, and must give the schema result and the
// reference problem the manifest expects.
//
// Three outcomes, as an exit code: 0 when every check ran and passed; 1 when
// any check failed; 2 when the checks could not run (schema or manifest
// unreadable, no files found, a file not parseable as JSON). Anything but 0
// is a failure.

import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import Ajv2020 from 'ajv/dist/2020.js'
import addFormats from 'ajv-formats'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SCHEMA = join(root, 'schema', 'openfloorplan-0.0.1.schema.json')
const EXAMPLES = join(root, 'examples')
const CONFORMANCE = join(root, 'conformance')

class DidNotRun extends Error {}

function readJson (path) {
  let text
  try {
    text = readFileSync(path, 'utf8')
  } catch (e) {
    throw new DidNotRun(`cannot read ${path}: ${e.message}`)
  }
  try {
    return JSON.parse(text)
  } catch (e) {
    throw new DidNotRun(`cannot parse ${path} as JSON: ${e.message}`)
  }
}

function jsonFiles (dir, exclude = []) {
  let names
  try {
    names = readdirSync(dir)
  } catch (e) {
    throw new DidNotRun(`cannot list ${dir}: ${e.message}`)
  }
  return names.filter(n => n.endsWith('.json') && !exclude.includes(n)).sort()
}

const ELEMENT_LISTS = ['shapes', 'labels', 'dimensions', 'images', 'compasses', 'scaleBars', 'walls',
  'separators', 'openings', 'rooms', 'areas', 'stairs', 'floorOpenings', 'items']

// Identity and reference problems the schema cannot see (spec sections 5.1,
// 6.2, 13, 14, 15, 17, 18, 20.2). Returns a list of { issue, detail }.
function referenceIssues (doc) {
  const issues = []
  const add = (issue, detail) => issues.push({ issue, detail })
  const byId = new Map()
  const record = (obj, list) => {
    if (!obj || typeof obj.id !== 'string') return
    if (byId.has(obj.id)) add('duplicate-id', `id "${obj.id}" used more than once`)
    else byId.set(obj.id, list)
  }
  for (const v of doc.views ?? []) record(v, 'views')
  for (const l of doc.levels ?? []) record(l, 'levels')
  for (const list of ELEMENT_LISTS) for (const el of doc[list] ?? []) record(el, list)

  const ref = (from, id, allowed) => {
    if (id === undefined) return
    const list = byId.get(id)
    if (!list) add('dangling-reference', `${from} refers to missing id "${id}"`)
    else if (allowed && !allowed.includes(list)) add('wrong-reference', `${from} refers to "${id}", a member of ${list}, not ${allowed.join(' or ')}`)
  }

  ref('defaultView', doc.defaultView, ['views'])

  const hasLevels = (doc.levels ?? []).length > 0
  for (const list of ELEMENT_LISTS) {
    for (const el of doc[list] ?? []) {
      const at = `${list}/${el.id}`
      ref(`${at}.level`, el.level, ['levels'])
      if (!hasLevels && el.level !== undefined) add('level-without-levels', `${at} names a level but the file has none`)
      const derivedLevels = el.derived?.levels
      if (Array.isArray(derivedLevels)) derivedLevels.forEach((id, i) => ref(`${at}.derived.levels[${i}]`, id, ['levels']))
    }
  }
  for (const w of [...(doc.walls ?? []), ...(doc.separators ?? [])]) {
    for (const c of w.connections ?? []) ref(`${w.id}.connections`, c.to, ['walls', 'separators'])
  }
  for (const o of doc.openings ?? []) ref(`openings/${o.id}.wall`, o.wall, ['walls'])
  for (const i of doc.items ?? []) if (i.host) ref(`items/${i.id}.host.wall`, i.host.wall, ['walls'])

  // Staircases: `from` is a level id, or a landing of another staircase.
  const stairById = new Map()
  for (const s of doc.stairs ?? []) if (typeof s.id === 'string' && !stairById.has(s.id)) stairById.set(s.id, s)
  for (const s of doc.stairs ?? []) {
    const at = `stairs/${s.id}`
    if (s.from !== null && typeof s.from === 'object') {
      const { stair, segment } = s.from
      const host = stairById.get(stair)
      if (!host) {
        ref(`${at}.from.stair`, stair, ['stairs'])
      } else if (!Number.isInteger(segment) || !Array.isArray(host.segments) || segment < 0 || segment >= host.segments.length) {
        add('bad-landing-reference', `${at}.from names segment ${segment} of "${stair}", which does not exist`)
      } else if (host.segments[segment]?.type !== 'landing') {
        add('bad-landing-reference', `${at}.from names segment ${segment} of "${stair}", which is a ${host.segments[segment]?.type}, not a landing`)
      }
    } else {
      ref(`${at}.from`, s.from, ['levels'])
    }
    ref(`${at}.to`, s.to, ['levels'])
  }
  // Loops of staircases starting on each other's landings.
  for (const s of doc.stairs ?? []) {
    const seen = new Set([s.id])
    let cur = s
    while (cur?.from !== null && typeof cur?.from === 'object') {
      const next = stairById.get(cur.from.stair)
      if (!next) break
      if (seen.has(next.id)) { add('stair-loop', `stairs/${s.id} starts on a loop of landings`); break }
      seen.add(next.id)
      cur = next
    }
  }

  for (const f of doc.floorOpenings ?? []) ref(`floorOpenings/${f.id}.stair`, f.stair, ['stairs'])
  for (const l of doc.labels ?? []) {
    if (l.attachment) ref(`labels/${l.id}.attachment.element`, l.attachment.element)
  }
  for (const d of doc.dimensions ?? []) if (d.of) ref(`dimensions/${d.id}.of.element`, d.of.element, ['walls', 'separators'])
  return issues
}

function main () {
  const schema = readJson(SCHEMA)
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictTypes: false, strictRequired: false })
  addFormats(ajv)
  let validate
  try {
    validate = ajv.compile(schema)
  } catch (e) {
    throw new DidNotRun(`schema does not compile: ${e.message}`)
  }

  let passed = 0
  let failed = 0
  const pass = msg => { passed++; console.log(`PASS  ${msg}`) }
  const fail = msg => { failed++; console.log(`FAIL  ${msg}`) }
  const errorText = () => ajv.errorsText(validate.errors, { separator: '; ' })

  const examples = jsonFiles(EXAMPLES)
  if (examples.length === 0) throw new DidNotRun('no example files found in examples/')
  for (const name of examples) {
    const doc = readJson(join(EXAMPLES, name))
    if (validate(doc)) pass(`examples/${name}: valid against the schema`)
    else fail(`examples/${name}: schema errors: ${errorText()}`)
    const issues = referenceIssues(doc)
    if (issues.length === 0) pass(`examples/${name}: ids unique, references resolve`)
    else fail(`examples/${name}: ${issues.map(i => i.detail).join('; ')}`)
  }

  const manifest = readJson(join(CONFORMANCE, 'manifest.json'))
  const cases = manifest.cases
  if (!Array.isArray(cases) || cases.length === 0) throw new DidNotRun('conformance/manifest.json lists no cases')
  const onDisk = jsonFiles(CONFORMANCE, ['manifest.json'])
  if (onDisk.length === 0) throw new DidNotRun('no conformance files found in conformance/')
  const listed = new Set(cases.map(c => c.file))
  for (const name of onDisk) if (!listed.has(name)) fail(`conformance/${name}: not listed in manifest.json`)

  for (const c of cases) {
    if (!onDisk.includes(c.file)) { fail(`conformance/${c.file}: listed in manifest.json but missing`); continue }
    if (c.schema !== 'valid' && c.schema !== 'invalid') throw new DidNotRun(`manifest entry ${c.file} has schema "${c.schema}"`)
    const doc = readJson(join(CONFORMANCE, c.file))
    const ok = validate(doc)
    if (ok === (c.schema === 'valid')) pass(`conformance/${c.file}: schema ${c.schema} as expected${ok ? '' : ` (${errorText()})`}`)
    else fail(`conformance/${c.file}: expected schema ${c.schema}, got ${ok ? 'valid' : `invalid (${errorText()})`}`)
    if (c.issue) {
      const found = referenceIssues(doc).filter(i => i.issue === c.issue)
      if (found.length > 0) pass(`conformance/${c.file}: ${c.issue} detected (${found[0].detail})`)
      else fail(`conformance/${c.file}: expected ${c.issue}, not detected`)
    }
  }

  console.log(`\n${passed} passed, ${failed} failed`)
  if (passed === 0) throw new DidNotRun('no checks ran')
  return failed === 0 ? 0 : 1
}

try {
  process.exitCode = main()
} catch (e) {
  if (e instanceof DidNotRun) {
    console.log(`DID NOT RUN  ${e.message}`)
    process.exitCode = 2
  } else {
    console.log(`DID NOT RUN  unexpected error: ${e.stack}`)
    process.exitCode = 2
  }
}
