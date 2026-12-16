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
//
// The checks themselves are in checks.mjs, which other tools import.

import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileSchema, referenceIssues, ringIssues, warnings } from './checks.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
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

function main () {
  let ajv, validate
  try {
    ({ ajv, validate } = compileSchema())
  } catch (e) {
    throw new DidNotRun(e.message)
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
