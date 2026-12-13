# Conformance cases

Small files that are broken on purpose, with what a reader must do with each.
The rules are in section 20.2 of the spec. `manifest.json` records the same
expectations in a form `scripts/validate.mjs` checks.

"Repair" always means repair **and report**: the reader tells the person, or
lists in its output, what it changed.

| File | Problem | Schema | A reader must |
|---|---|---|---|
| `reject-missing-version.json` | No `openfloorplan` version string. | invalid | Reject the file. |
| `repair-dangling-default-view.json` | `defaultView` names `view-proposed`, which does not exist. | valid | Treat `defaultView` as absent (show everything, nothing locked), and report it. |
| `repair-dangling-wall.json` | `door-2` names wall `w9`, which does not exist. | valid | Drop `door-2`, keep the rest, and report it. |
| `repair-duplicate-id.json` | Two walls share the id `w1`. | valid | Keep the first wall as `w1`, give the second a new id, resolve `window-1` to the first wall, and report it. |
| `repair-id-characters.json` | Wall id `south wall` contains a space, which ids may not. | invalid | Read the wall as `south_wall`, so that `door-1`'s reference to it still resolves, and report it. |
| `repair-element-missing-property.json` | Wall `w2` has no `end`. | invalid | Drop `w2`, keep `w1`, and report it. |
| `repair-stair-from-not-landing.json` | `stair-left` starts on segment 0 of `stair-main`, which is a flight, not a landing. | valid | Treat `stair-left`'s `from` as absent (so it starts on the first level), and report it. |
| `repair-two-status-tags.json` | Wall `w1` has two tags in the reserved `status` namespace. | invalid | Keep `status:existing`, ignore `status:demolish`, and report it. |
| `repair-two-layer-tags.json` | Wall `w1` has two tags in the reserved `layer` namespace. | invalid | Keep `layer:Walls`, ignore `layer:Electrical`, and report it. |
| `repair-unknown-enum.json` | `door-1` has `operation: "telescopicSliding"`, and `item-1` has `type: "hotTub"`, neither of which this version defines (a later version might). | invalid | Keep the door, drawn with a closed leaf and no movement symbol (not as a swing door, the default operation); keep the item, read as type `other` (a rectangle labelled "Hot tub"); and report both. |

Four of the cases are schema-valid. A schema checks the shape of each object,
not whether references between them resolve, so a reader cannot rely on
schema validation alone.
