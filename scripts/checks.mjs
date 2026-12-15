// The OpenFloorPlan checks, importable: validation against the JSON Schema,
// identity and reference problems, ring problems and warnings. Used by
// validate.mjs, and by any tool that wants the same checks without copying
// them (package export "openfloorplan-spec/checks").
//
// This is the Node entry: it reads this package's schema from disk. The checks
// themselves are in checks-core.mjs, which needs no file access and runs in a
// browser too (package export "openfloorplan-spec/checks-core").
//
// Nothing is read or compiled while this module loads. The schema is read and
// compiled on the first call of compileSchema, compileAt or compileElement, and
// the compiled instance is then shared by all three.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createChecks } from './checks-core.mjs'

export { ELEMENT_LISTS, referenceIssues, ringIssues, warnings } from './checks-core.mjs'

const SCHEMA_URL = new URL('../schema/openfloorplan-0.0.1.schema.json', import.meta.url)

let checks

function load () {
  if (checks) return checks
  const path = fileURLToPath(SCHEMA_URL)
  let text
  try {
    text = readFileSync(path, 'utf8')
  } catch (e) {
    throw new Error(`cannot read ${path}: ${e.message}`)
  }
  let schema
  try {
    schema = JSON.parse(text)
  } catch (e) {
    throw new Error(`cannot parse ${path} as JSON: ${e.message}`)
  }
  checks = createChecks(schema)
  return checks
}

// Reads and compiles the schema, once. Returns { ajv, validate }: the Ajv
// instance (for errorsText, and for compiling parts of the schema) and the
// validator for a whole file. Throws an Error whose message says why if the
// schema cannot be read, parsed or compiled; a failed attempt is not cached.
export function compileSchema () {
  const { ajv, validate } = load()
  return { ajv, validate }
}

// A validator for the part of the schema at a JSON pointer, written without
// the leading "#": "/$defs/wall", or "/$defs/label/allOf/1/properties/attachment"
// for a property or sub-object that has no definition of its own. Throws if
// the schema has nothing at the pointer, or if the pointer ends on something
// that is not a schema (a keyword's value such as a number, a boolean, a string
// or an array, or a map such as "/properties").
//
// The pointer validates that part on its own: conditions that the enclosing
// element puts on it (if/then, not, oneOf) are not applied. For an element's
// own verdict use compileElement.
export function compileAt (pointer) {
  if (typeof pointer !== 'string' || (pointer !== '' && !pointer.startsWith('/'))) {
    throw new Error(`not a JSON pointer: ${JSON.stringify(pointer)} (write it without "#")`)
  }
  return load().compileAt(pointer)
}

// A validator for one element kind, by its name under $defs ("wall", "stair").
export function compileElement (defName) {
  return compileAt(`/$defs/${defName}`)
}
