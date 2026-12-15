# OpenFloorPlan

> **Draft 0.0.1. Unstable.** This is a working draft, published for comment.
> Expect breaking changes before version 0.1, the first announced version.
> Feedback is welcome: please [open a GitHub issue](../../issues).

Open formats for scale drawings: plans that carry real dimensions, heights and
materials, from 2D to 3D.

OpenFloorPlan (OFP) is an open, vendor-neutral JSON format for floor plans.
It is for:

- **Moving plans between tools.** Most floor plan tools keep plans in their
  own formats, and export only pictures (PNG, PDF, SVG, DXF) that lose what
  the plan means. An OFP file says which lines are walls, which gaps are doors
  and windows, what each room is called and what furniture is where, so
  another tool can open the plan and keep editing it.
- **A neutral target for generated plans.** A tool that turns a photo or a
  sketch into a plan, including an AI tool, can write OFP. Any OFP tool can
  then check, correct and edit the result.

OFP has two layers. A general **drawing layer** covers units, coordinates,
shapes, labels, dimensions, compasses, scale bars, styling, tags and views,
and is enough on its own for any scale drawing. A **floor plan layer** adds
levels, walls, openings, rooms, stairs, items and materials.

## Start here

- The specification: [`spec/openfloorplan.md`](spec/openfloorplan.md)
- The JSON Schema: [`schema/openfloorplan-0.0.1.schema.json`](schema/openfloorplan-0.0.1.schema.json)
- Examples: [`examples/`](examples/)

The smallest valid file is:

```json
{ "openfloorplan": "0.0.1" }
```

## Repository layout

| Path | Contents |
|---|---|
| `spec/` | The specification, in Markdown. |
| `schema/` | The JSON Schema (draft 2020-12). |
| `examples/` | Small, valid example files. |
| `conformance/` | Broken files, with what a reader must do with each. |
| `scripts/` | `validate.mjs`, which checks the examples and conformance files against the schema, checks ids, references and rings, and prints warnings (spec section 20.4) separately from the results. The checks themselves are in `checks.mjs`, which other tools can import as `openfloorplan-spec/checks`. `checks-core.mjs` (`openfloorplan-spec/checks-core`) is the same checks without file access, for browsers: pass it the schema, imported as `openfloorplan-spec/schema`. `npm test` also runs `test-checks-core.mjs`, which checks that the two agree. |

To run the checks (Node.js 18 or later):

```sh
npm install
npm test
```

## Licences

- The specification text, the JSON Schema, the examples and the conformance
  files are licensed under
  [Creative Commons Attribution 4.0 International](LICENSE) (CC BY 4.0).
- Scripts and other code are licensed under the [MIT licence](LICENSE-CODE).

Copyright 2026 Lexi Creative Ltd.
