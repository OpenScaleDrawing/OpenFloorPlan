// Type declarations for checks.mjs, for TypeScript projects that import
// "openfloorplan-spec/checks". Documents are typed as unknown: the checks
// accept any parsed JSON, valid or not.

import type { Ajv2020, ValidateFunction } from 'ajv/dist/2020.js'

/** The element lists of a file, in the order spec section 20.2 gives for resolving duplicate ids. */
export declare const ELEMENT_LISTS: readonly string[]

/**
 * Reads and compiles the schema on the first call, then returns the same
 * instance. Throws an Error if the schema cannot be read, parsed or compiled.
 */
export declare function compileSchema (): { ajv: Ajv2020, validate: ValidateFunction }

/**
 * A validator for the part of the schema at a JSON pointer, written without
 * the leading "#" (for example "/$defs/label/allOf/1/properties/attachment").
 * Throws if the schema has nothing there, or if the pointer ends on something
 * that is not a schema (a keyword's value, or a map such as "/properties").
 * The pointer validates that part on its own: conditions that the enclosing
 * element puts on it (if/then, not, oneOf) are not applied. For an element's
 * own verdict use compileElement.
 */
export declare function compileAt (pointer: string): ValidateFunction

/** A validator for one element kind, by its name under $defs ("wall", "stair"). */
export declare function compileElement (defName: string): ValidateFunction

export interface Issue {
  issue: string
  detail: string
}

/** Identity and reference problems the schema cannot see. */
export declare function referenceIssues (doc: unknown): Issue[]

/** Ring problems the schema cannot see (spec section 4.4). */
export declare function ringIssues (doc: unknown): Issue[]

/** Warnings (spec section 20.4): implausible magnitudes, levels out of order. */
export declare function warnings (doc: unknown): string[]
