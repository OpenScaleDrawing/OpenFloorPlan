# Conformance cases

Small files that are broken on purpose, with what a reader must do with each.
The rules are in section 20.2 of the spec. `manifest.json` records the same
expectations in a form `scripts/validate.mjs` checks.

"Repair" always means repair **and report**: the reader tells the person, or
lists in its output, what it changed.

| File | Problem | Schema | A reader must |
|---|---|---|---|
| `reject-missing-version.json` | No `openfloorplan` version string. | invalid | Reject the file. |
| `repair-dangling-wall.json` | `door-2` names wall `w9`, which does not exist. | valid | Drop `door-2`, keep the rest, and report it. |
| `repair-duplicate-id.json` | Two walls share the id `w1`. | valid | Keep the first wall as `w1`, give the second a new id, resolve `window-1` to the first wall, and report it. |
| `repair-element-missing-property.json` | Wall `w2` has no `end`. | invalid | Drop `w2`, keep `w1`, and report it. |
| `repair-unknown-enum.json` | `door-1` has `operation: "telescopicSliding"`, which this version does not define (a later version might). | invalid | Keep the door, treat `operation` as absent (so a swing door), and report it. |

Two of the cases are schema-valid. A schema checks the shape of each object,
not whether references between them resolve, so a reader cannot rely on
schema validation alone.
