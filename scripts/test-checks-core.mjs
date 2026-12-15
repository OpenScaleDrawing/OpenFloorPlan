// Tests that checks-core.mjs, the checks without file access, gives the same
// results as the Node entry checks.mjs, and that it needs nothing but Ajv.
//
// Three outcomes, as an exit code: 0 when every check ran and passed; 1 when
// any check failed; 2 when the checks could not run. Anything but 0 is a
// failure.

import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import * as core from './checks-core.mjs'
import * as node from './checks.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')

let passed = 0
let failed = 0
const check = (ok, msg) => {
  if (ok) { passed++; console.log(`PASS  ${msg}`) } else { failed++; console.log(`FAIL  ${msg}`) }
}
const throws = (fn, pattern, msg) => {
  try {
    fn()
    check(false, `${msg}: did not throw`)
  } catch (e) {
    check(pattern.test(e.message), `${msg}${pattern.test(e.message) ? '' : `: threw "${e.message}"`}`)
  }
}
const readJson = path => JSON.parse(readFileSync(path, 'utf8'))

function main () {
  // The core imports nothing but Ajv, so it bundles for a browser.
  const source = readFileSync(join(here, 'checks-core.mjs'), 'utf8')
  const imports = [...source.matchAll(/^\s*(?:import|export)\b[^'"]*\bfrom\s+['"]([^'"]+)['"]/gm)].map(m => m[1])
  if (imports.length === 0) throw new Error('found no imports in checks-core.mjs')
  check(imports.every(s => s === 'ajv/dist/2020.js' || s === 'ajv-formats'),
    `checks-core.mjs imports only Ajv (${imports.join(', ')})`)
  check(!/\bimport\s*\(|\brequire\s*\(|\bprocess\.|\bBuffer\b/.test(source),
    'checks-core.mjs uses no dynamic import, require, process or Buffer')

  // The Node entry re-exports the core's checks rather than copying them.
  for (const name of ['ELEMENT_LISTS', 'referenceIssues', 'ringIssues', 'warnings']) {
    check(node[name] === core[name], `checks.mjs re-exports ${name} from checks-core.mjs`)
  }

  const schema = readJson(join(root, 'schema', 'openfloorplan-0.0.1.schema.json'))
  const c = core.createChecks(schema)
  const n = node.compileSchema()
  check(core.createChecks(schema) === c, 'createChecks returns the same instance for the same schema object')
  check(core.createChecks(structuredClone(schema)) !== c, 'createChecks compiles a different schema object separately')
  throws(() => core.createChecks(null), /parsed JSON Schema object/, 'createChecks refuses null')
  throws(() => core.createChecks([]), /parsed JSON Schema object/, 'createChecks refuses an array')
  throws(() => core.createChecks({ type: 'nonsense' }), /schema does not compile/, 'createChecks reports a schema that does not compile')

  // Same verdicts and the same error lists on every example and conformance file.
  const files = []
  for (const dir of ['examples', 'conformance']) {
    for (const name of readdirSync(join(root, dir)).filter(f => f.endsWith('.json') && f !== 'manifest.json').sort()) {
      files.push([`${dir}/${name}`, readJson(join(root, dir, name))])
    }
  }
  if (files.length === 0) throw new Error('found no example or conformance files')
  for (const [at, doc] of files) {
    const a = c.validate(doc)
    const aErrors = structuredClone(c.validate.errors)
    const b = n.validate(doc)
    const bErrors = structuredClone(n.validate.errors)
    check(a === b && isDeepStrictEqual(aErrors, bErrors), `${at}: core and Node entry give the same schema verdict (${a ? 'valid' : 'invalid'})`)
  }

  // The core's own verdicts against what the manifest expects, independent of
  // the Node entry: every example valid and clean, every conformance case as listed.
  const manifest = readJson(join(root, 'conformance', 'manifest.json'))
  if (!Array.isArray(manifest.cases) || manifest.cases.length === 0) throw new Error('conformance/manifest.json lists no cases')
  for (const [at, doc] of files.filter(([at]) => at.startsWith('examples/'))) {
    check(c.validate(doc) && core.referenceIssues(doc).length === 0 && core.ringIssues(doc).length === 0,
      `${at}: valid, references resolve and rings well formed by the core alone`)
  }
  for (const k of manifest.cases) {
    const doc = files.find(([at]) => at === `conformance/${k.file}`)?.[1]
    if (doc === undefined) throw new Error(`manifest lists ${k.file}, which is missing`)
    const valid = c.validate(doc)
    check(valid === (k.schema === 'valid'), `conformance/${k.file}: core gives schema ${valid ? 'valid' : 'invalid'}, manifest expects ${k.schema}`)
    if (k.issue) {
      check(core.referenceIssues(doc).some(i => i.issue === k.issue), `conformance/${k.file}: core detects ${k.issue}`)
    }
  }

  // Stair loops: the same verdicts as a plain walk, and a long chain in linear time.
  const stair = (id, from) => ({ id, from })
  const loops = doc => core.referenceIssues(doc).filter(i => i.issue === 'stair-loop').map(i => i.detail)
  check(isDeepStrictEqual(loops({ stairs: [stair('a', { stair: 'b', segment: 0 }), stair('b', { stair: 'a', segment: 0 }), stair('c', { stair: 'a', segment: 0 }), stair('d', 'ground')] }),
    ['stairs/a starts on a loop of landings', 'stairs/b starts on a loop of landings', 'stairs/c starts on a loop of landings']),
  'stair-loop: both stairs of a loop and a stair leading into it, not a stair on a level')
  check(loops({ stairs: [stair('s', { stair: 's', segment: 0 })] }).length === 1, 'stair-loop: a stair on its own landing')
  {
    const n = 20000
    const chain = { stairs: Array.from({ length: n }, (_, i) => stair(`s${i}`, i + 1 < n ? { stair: `s${i + 1}`, segment: 0 } : 'ground')) }
    const t0 = performance.now()
    const found = loops(chain).length
    const ms = performance.now() - t0
    check(found === 0 && ms < 2000, `stair-loop: a chain of ${n} stairs is checked in ${Math.round(ms)} ms (limit 2000) with no loop`)
  }

  // Parts of the schema.
  const wall = files.find(([at]) => at === 'examples/01-single-room.json')?.[1]?.walls?.[0]
  if (!wall) throw new Error('examples/01-single-room.json has no wall')
  check(c.compileElement('wall')(wall) === true, 'compileElement("wall") accepts an example wall')
  check(c.compileElement('wall')({ ...wall, leftWidth: 'thick' }) === false, 'compileElement("wall") rejects a wall with a string width')
  check(typeof c.compileAt('/$defs/stair/allOf/1/properties/from') === 'function', 'compileAt reaches a property inside allOf')
  check(node.compileAt('/$defs/wall')(wall) === true && node.compileAt('/$defs/wall')({ ...wall, leftWidth: 'thick' }) === false,
    'compileAt through the Node entry gives the same verdicts on a wall')
  throws(() => c.compileAt('/properties'), /not a schema/, 'compileAt refuses a pointer to a map of schemas')
  throws(() => c.compileAt('/$defs/wall/allOf/1/required'), /not a schema/, 'compileAt refuses a pointer to a keyword\'s value')
  throws(() => c.compileAt('/$defs/no%such'), /nothing at/, 'compileAt reports a pointer with "%" that reaches nothing')
  throws(() => c.compileAt('#/$defs/wall'), /not a JSON pointer/, 'compileAt refuses a pointer written with "#"')

  console.log(`\n${passed} passed, ${failed} failed`)
  if (passed === 0) throw new Error('no checks ran')
  return failed === 0 ? 0 : 1
}

try {
  process.exitCode = main()
} catch (e) {
  console.log(`DID NOT RUN  ${e.stack ?? e.message}`)
  process.exitCode = 2
}
