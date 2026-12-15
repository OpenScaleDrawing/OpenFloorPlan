// The OpenFloorPlan checks without any file access, so they run in a browser
// as well as on Node (package export "openfloorplan-spec/checks-core"). The
// caller supplies the schema as data, for example by importing
// "openfloorplan-spec/schema". checks.mjs is the Node entry: it reads the
// schema from this package and calls the same code.
//
// Nothing is compiled while this module loads. createChecks compiles a schema
// on its first call for that schema object and returns the same instance for
// later calls with the same object.

import Ajv2020 from 'ajv/dist/2020.js'
import addFormats from 'ajv-formats'

const instances = new WeakMap()

// Compiles a parsed schema, once per schema object. Returns { ajv, validate,
// compileAt, compileElement }: the Ajv instance (for errorsText, and for
// compiling parts of the schema), the validator for a whole file, and
// validators for parts of the schema (see compileAt below). Throws an Error
// whose message says why if the schema does not compile; a failed attempt is
// not cached.
export function createChecks (schema) {
  if (schema === null || typeof schema !== 'object' || Array.isArray(schema)) {
    throw new Error('the schema must be a parsed JSON Schema object')
  }
  const cached = instances.get(schema)
  if (cached) return cached
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictTypes: false, strictRequired: false })
  addFormats(ajv)
  let validate
  try {
    validate = ajv.compile(schema)
  } catch (e) {
    throw new Error(`schema does not compile: ${e.message}`)
  }
  const schemaId = schema.$id

  // A validator for the part of the schema at a JSON pointer, written without
  // the leading "#": "/$defs/wall", or "/$defs/label/allOf/1/properties/attachment"
  // for a property or sub-object that has no definition of its own. Throws if
  // the schema has nothing at the pointer, or if the pointer ends on something
  // that is not a schema (a keyword's value such as a number, a boolean, a
  // string or an array, or a map such as "/properties").
  //
  // The pointer validates that part on its own: conditions that the enclosing
  // element puts on it (if/then, not, oneOf) are not applied. For an element's
  // own verdict use compileElement.
  const compileAt = pointer => {
    if (typeof pointer !== 'string' || (pointer !== '' && !pointer.startsWith('/'))) {
      throw new Error(`not a JSON pointer: ${JSON.stringify(pointer)} (write it without "#")`)
    }
    requireSchemaAt(pointer, schema)
    // Ajv reads the fragment as a URI, so a literal "%" is written as "%25".
    const v = ajv.getSchema(`${schemaId}#${pointer.replace(/%/g, '%25')}`)
    if (!v) throw new Error(`the schema has nothing at ${pointer}`)
    return v
  }

  // A validator for one element kind, by its name under $defs ("wall", "stair").
  const compileElement = defName => compileAt(`/$defs/${defName}`)

  const checks = Object.freeze({ ajv, validate, compileAt, compileElement })
  instances.set(schema, checks)
  return checks
}

// Keywords whose value is one subschema, a map of name to subschema, or an
// array of subschemas. Any other keyword's value (const, enum, minimum,
// required, ...) is data, not a schema.
const SCHEMA_KEYWORDS = new Set(['not', 'if', 'then', 'else', 'items', 'additionalItems', 'additionalProperties',
  'contains', 'propertyNames', 'unevaluatedItems', 'unevaluatedProperties', 'contentSchema'])
// `dependencies` is the pre-2020 spelling that Ajv2020 still compiles: an entry is a
// subschema, or an array of property names (which is data, not a schema).
const MAP_KEYWORDS = new Set(['properties', 'patternProperties', '$defs', 'definitions', 'dependentSchemas', 'dependencies'])
const ARRAY_KEYWORDS = new Set(['allOf', 'anyOf', 'oneOf', 'prefixItems'])

// Throws unless the pointer, read with only ~0 and ~1 decoded, ends on a
// subschema of the schema document.
function requireSchemaAt (pointer, doc) {
  const fail = () => new Error(`not a schema at ${pointer || '""'}`)
  const tokens = pointer === '' ? [] : pointer.slice(1).split('/').map(t => t.replace(/~1/g, '/').replace(/~0/g, '~'))
  let node = doc
  let kind = 'schema' // what `node` is: a schema, a map of schemas, or an array of schemas
  for (const t of tokens) {
    if (kind === 'schema') {
      if (node === null || typeof node !== 'object' || Array.isArray(node) || !Object.hasOwn(node, t)) {
        throw new Error(`the schema has nothing at ${pointer}`)
      }
      kind = SCHEMA_KEYWORDS.has(t) ? 'schema' : MAP_KEYWORDS.has(t) ? 'map' : ARRAY_KEYWORDS.has(t) ? 'array' : 'data'
      node = node[t]
    } else if (kind === 'map' || kind === 'array') {
      if (node === null || typeof node !== 'object' || !Object.hasOwn(node, t)) {
        throw new Error(`the schema has nothing at ${pointer}`)
      }
      node = node[t]
      kind = 'schema'
    } else {
      throw fail()
    }
  }
  if (kind !== 'schema' || (typeof node !== 'boolean' && (node === null || typeof node !== 'object' || Array.isArray(node)))) {
    throw fail()
  }
}

// In the order spec section 20.2 gives for resolving duplicate ids.
export const ELEMENT_LISTS = Object.freeze(['walls', 'separators', 'openings', 'rooms', 'areas', 'stairs', 'floorOpenings',
  'items', 'worktops', 'shapes', 'labels', 'dimensions', 'images', 'compasses', 'scaleBars'])

// Identity and reference problems the schema cannot see (spec sections 5.1,
// 6.2, 13, 14, 15, 17, 18, 20.2). Returns a list of { issue, detail }.
export function referenceIssues (doc) {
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
  // Loops of staircases starting on each other's landings: a staircase whose
  // chain of landings reaches a loop. Each staircase's answer is remembered,
  // so a long chain is walked once, not once per staircase on it.
  const reachesLoop = new Map()
  const startsOnLoop = start => {
    const path = []
    const onPath = new Set()
    let cur = start
    let result
    for (;;) {
      if (reachesLoop.has(cur)) { result = reachesLoop.get(cur); break }
      if (onPath.has(cur)) { result = true; break }
      onPath.add(cur)
      path.push(cur)
      const next = cur !== null && typeof cur === 'object' && cur.from !== null && typeof cur.from === 'object'
        ? stairById.get(cur.from.stair)
        : undefined
      if (!next) { result = false; break }
      cur = next
    }
    for (const n of path) reachesLoop.set(n, result)
    return result
  }
  for (const s of doc.stairs ?? []) {
    if (s !== null && typeof s === 'object' && startsOnLoop(s)) add('stair-loop', `stairs/${s.id} starts on a loop of landings`)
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
export function ringIssues (doc) {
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
export function warnings (doc) {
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

