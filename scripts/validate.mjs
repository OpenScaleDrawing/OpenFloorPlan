// Validates the OpenFloorPlan examples and conformance cases.
//
// Every file in examples/ must be valid against the schema, free of identity
// and reference problems, and have well-formed rings (spec section 4.4).
// Every file in conformance/ must be listed
// in conformance/manifest.json, and must give the schema result and the
// reference problem the manifest expects.
//
// Three outcomes, as an exit code: 0 when every check ran and passed; 1 when
// any check failed; 2 when the checks could not run (schema or manifest
// unreadable, no files found, a file not parseable as JSON). Anything but 0
// is a failure.
//
// Warnings (spec section 20.4: implausible magnitudes, levels out of order)
// are printed separately for the examples. They are not checks: they never
// count as passed or failed, and do not change the exit code.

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

// In the order spec section 20.2 gives for resolving duplicate ids.
const ELEMENT_LISTS = ['walls', 'separators', 'openings', 'rooms', 'areas', 'stairs', 'floorOpenings',
  'items', 'worktops', 'shapes', 'labels', 'dimensions', 'images', 'compasses', 'scaleBars']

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

// Ring problems the schema cannot see (spec section 4.4): a repeated closing
// point, consecutive equal points, and a ring that crosses or touches itself.
// Returns a list of { issue, detail }.
function ringIssues (doc) {
  const issues = []
  const rings = []
  const isRing = r => Array.isArray(r) && r.length >= 3 &&
    r.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))
  const polygon = (at, poly) => {
    if (!poly || typeof poly !== 'object') return
    rings.push([`${at}.outer`, poly.outer])
    if (Array.isArray(poly.holes)) poly.holes.forEach((h, i) => rings.push([`${at}.holes[${i}]`, h]))
  }
  for (const v of doc.views ?? []) rings.push([`views/${v.id}.bounds`, v.bounds])
  for (const l of doc.levels ?? []) rings.push([`levels/${l.id}.footprint`, l.footprint])
  for (const s of doc.shapes ?? []) if (s.kind === 'polygon') polygon(`shapes/${s.id}`, s)
  for (const a of doc.areas ?? []) polygon(`areas/${a.id}.polygon`, a.polygon)
  for (const f of doc.floorOpenings ?? []) polygon(`floorOpenings/${f.id}.polygon`, f.polygon)
  for (const w of doc.worktops ?? []) polygon(`worktops/${w.id}.polygon`, w.polygon)
  for (const r of doc.rooms ?? []) polygon(`rooms/${r.id}.derived.polygon`, r.derived?.polygon)

  const eq = (a, b) => a[0] === b[0] && a[1] === b[1]
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const within = (p, a, b) => Math.min(a[0], b[0]) <= p[0] && p[0] <= Math.max(a[0], b[0]) &&
    Math.min(a[1], b[1]) <= p[1] && p[1] <= Math.max(a[1], b[1])
  const meet = (a, b, c, d) => {
    const d1 = cross(c, d, a)
    const d2 = cross(c, d, b)
    const d3 = cross(a, b, c)
    const d4 = cross(a, b, d)
    if (d1 * d2 < 0 && d3 * d4 < 0) return true
    return (d1 === 0 && within(a, c, d)) || (d2 === 0 && within(b, c, d)) ||
      (d3 === 0 && within(c, a, b)) || (d4 === 0 && within(d, a, b))
  }
  for (const [at, ring] of rings) {
    if (!isRing(ring)) continue
    const n = ring.length
    if (eq(ring[0], ring[n - 1])) {
      issues.push({ issue: 'ring-closed', detail: `${at} repeats its first point at the end` })
      continue
    }
    if (ring.some((p, i) => i + 1 < n && eq(p, ring[i + 1]))) {
      issues.push({ issue: 'ring-duplicate-point', detail: `${at} has two consecutive equal points` })
      continue
    }
    let bad = false
    for (let i = 0; i < n && !bad; i++) {
      const a = ring[i]
      const b = ring[(i + 1) % n]
      const c = ring[(i + 2) % n]
      // The next edge doubles back along this one.
      if (cross(a, b, c) === 0 && (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) < 0) bad = true
      // Any edge not next to this one meets it.
      for (let j = i + 2; j < n && !bad; j++) {
        if (i === 0 && j === n - 1) continue
        if (meet(a, b, ring[j], ring[(j + 1) % n])) bad = true
      }
    }
    if (bad) issues.push({ issue: 'ring-self-intersection', detail: `${at} crosses or touches itself` })
  }
  return issues
}

// Warnings (spec section 20.4). Returns a list of strings.
function warnings (doc) {
  const out = []
  const num = v => typeof v === 'number' && Number.isFinite(v)
  const pt = v => Array.isArray(v) && v.length === 2 && v.every(num)
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
  const units = '; written in millimetres or centimetres?'
  for (const list of ['walls', 'separators']) {
    for (const w of doc[list] ?? []) {
      if (pt(w.start) && pt(w.end) && len(w.start, w.end) > 200) {
        out.push(`${list}/${w.id} is ${len(w.start, w.end).toFixed(1)} m long, more than 200 m`)
      }
    }
  }
  for (const w of doc.walls ?? []) {
    if (num(w.leftWidth) && num(w.rightWidth) && w.leftWidth + w.rightWidth > 2) {
      out.push(`walls/${w.id} is ${w.leftWidth + w.rightWidth} m thick${units}`)
    }
    if (num(w.height) && w.height > 20) out.push(`walls/${w.id} is ${w.height} m high${units}`)
  }
  for (const i of doc.items ?? []) {
    for (const k of ['width', 'depth']) {
      if (num(i[k]) && i[k] > 10) out.push(`items/${i.id} ${k} is ${i[k]} m, more than 10 m${i[k] > 100 ? units : ''}`)
    }
    if (num(i.height) && i.height > 20) out.push(`items/${i.id} is ${i.height} m high${units}`)
  }
  for (const o of doc.openings ?? []) {
    if (num(o.width) && o.width > 10) out.push(`openings/${o.id} is ${o.width} m wide${units}`)
    for (const k of ['height', 'sillHeight']) {
      if (num(o[k]) && o[k] > 20) out.push(`openings/${o.id} ${k} is ${o[k]} m${units}`)
    }
  }
  const levels = doc.levels ?? []
  for (const l of levels) {
    for (const k of ['height', 'cutHeight']) {
      if (num(l[k]) && l[k] > 20) out.push(`levels/${l.id} ${k} is ${l[k]} m${units}`)
    }
  }
  for (let i = 1; i < levels.length; i++) {
    const a = levels[i - 1].elevation ?? 0
    const b = levels[i].elevation ?? 0
    if (num(a) && num(b) && b < a) {
      out.push(`levels are not in ascending order of elevation: "${levels[i].id}" (${b}) follows "${levels[i - 1].id}" (${a})`)
      break
    }
  }
  return out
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
  const warned = []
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
    const rings = ringIssues(doc)
    if (rings.length === 0) pass(`examples/${name}: rings well formed`)
    else fail(`examples/${name}: ${rings.map(i => i.detail).join('; ')}`)
    for (const w of warnings(doc)) warned.push(`examples/${name}: ${w}`)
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
  console.log(`\nWarnings (not counted as passed or failed): ${warned.length}`)
  for (const w of warned) console.log(`WARN  ${w}`)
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
