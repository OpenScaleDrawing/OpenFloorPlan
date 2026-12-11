# OpenFloorPlan 0.0.1

**Status: draft 0.0.1. Unstable.** Anything in this document may change before
version 0.1, including in ways that break files written today. Feedback is
welcome through GitHub issues.

- JSON Schema: [`../schema/openfloorplan-0.0.1.schema.json`](../schema/openfloorplan-0.0.1.schema.json)
  (`$id` `https://openfloorplan.net/schema/0.0.1/openfloorplan.schema.json`)
- Examples: [`../examples/`](../examples/)
- Reader test cases: [`../conformance/`](../conformance/)

## Contents

1. [Introduction](#1-introduction)
2. [Conventions](#2-conventions)
3. [The file](#3-the-file) *(drawing layer)*
4. [Units, coordinates and angles](#4-units-coordinates-and-angles) *(drawing layer)*
5. [Common element properties](#5-common-element-properties) *(drawing layer)*
6. [Layers and drawing order](#6-layers-and-drawing-order) *(drawing layer)*
7. [Shapes](#7-shapes) *(drawing layer)*
8. [Labels](#8-labels) *(drawing layer)*
9. [Dimensions](#9-dimensions) *(drawing layer)*
10. [Images](#10-images) *(drawing layer)*
11. [Extensions](#11-extensions) *(drawing layer)*
12. [Levels](#12-levels) *(floor plan layer)*
13. [Walls and separators](#13-walls-and-separators) *(floor plan layer)*
14. [Openings](#14-openings) *(floor plan layer)*
15. [Rooms and areas](#15-rooms-and-areas) *(floor plan layer)*
16. [Stairs and floor openings](#16-stairs-and-floor-openings) *(floor plan layer)*
17. [Items](#17-items) *(floor plan layer)*
18. [Materials](#18-materials) *(floor plan layer)*
19. [Construction status](#19-construction-status) *(floor plan layer)*
20. [Reading and writing](#20-reading-and-writing)
21. [Conformance](#21-conformance)
22. [Not in this version](#22-not-in-this-version)

## 1. Introduction

OpenFloorPlan (OFP) is an open, vendor-neutral file format for floor plans.
Its purposes are:

- to let a person move a plan between floor plan tools without losing what
  the plan means (which line is a wall, which gap is a door, what a room is
  called);
- to give tools that generate plans, including AI tools working from images,
  a neutral target that other tools can check, correct and edit.

OFP is built in two layers:

- The **drawing layer** describes a scale drawing in general: units,
  coordinates, identifiers, metadata, shapes, text labels, dimensions, 2D
  styling, layers, drawing order, images and extensions. A file that uses only
  the drawing layer is a valid OFP file (for example, a measured sketch of a
  garden).
- The **floor plan layer** adds building elements on top: levels, walls,
  invisible separators, openings, rooms, areas, stairs, floor openings, items,
  materials and construction status.

Both layers are published in this one document. Each section heading says
which layer it belongs to.

OFP is plan-first. It carries heights, elevations and materials so that a
reader can build a simple 3D view, but it is not a general 3D model format.

### 1.1 Open questions in this draft

Some parts of this draft are proposals that have not been confirmed. Each is
marked with a callout in this form:

> **Open (D00):** what is undecided, and what would change.

The number refers to the project's decision list. Text near a callout is
written as normal specification text so that it can be read and implemented,
but it may change.

## 2. Conventions

The key words "MUST", "MUST NOT", "REQUIRED", "SHALL", "SHALL NOT", "SHOULD",
"SHOULD NOT", "RECOMMENDED", "NOT RECOMMENDED", "MAY", and "OPTIONAL" in this
document are to be interpreted as described in BCP 14
([RFC 2119](https://www.rfc-editor.org/rfc/rfc2119),
[RFC 8174](https://www.rfc-editor.org/rfc/rfc8174)) when, and only when, they
appear in all capitals, as shown here.

Terms used throughout:

- **File**: one OFP JSON document.
- **Element**: an object in one of the element lists (section 3.2). Every
  element has an `id`.
- **Reader**: any software that reads an OFP file: a viewer, an editor, or a
  converter to another format.
- **Writer**: any software that writes an OFP file.
- **Source data**: the properties that define an element.
- **Derived data**: values that can be computed from source data, stored only
  as hints (section 5.6).

Field names are written in `code`. Field names use US spelling (`color`), to
match CSS, SVG and glTF. Prose uses British spelling.

JSON types follow [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259). "Number"
means a JSON number. "Integer" means a JSON number with no fractional part.

## 3. The file

*Drawing layer.*

### 3.1 Encoding

An OFP file is a single JSON object, encoded as UTF-8.

The canonical form is this plain JSON file. Assets such as images MAY be
referenced by URL, or carried in a package (section 3.5).

### 3.2 Top-level properties

| Property | Type | Required | Meaning |
|---|---|---|---|
| `openfloorplan` | string | yes | The OFP version the file follows. For this version, `"0.0.1"`. |
| `metadata` | object | no | About the file (section 3.3). |
| `displayUnits` | string | no | `"metric"` or `"imperial"`. How the author prefers lengths to be shown. Storage is always in metres (section 4.1). //!! what about choices between mm, cm, m, ft, ft + in? |
| `northAngle` | number | no | The direction of geographic north, as an angle (section 4.3). Absent means unknown. //!! Why here, not (a) in Metadata, with location or (b) with an indication of where on the drawing to render a compass rose? |
| `layers` | array | no | Layers (section 6.1). |
| `levels` | array | no | Levels (section 12). |
| `shapes` | array | no | Shapes (section 7). |
| `labels` | array | no | Text labels (section 8). |
| `dimensions` | array | no | Dimensions (section 9). |
| `images` | array | no | Images (section 10). |
| `walls` | array | no | Walls (section 13). |
| `separators` | array | no | Invisible separators (section 13.6). |
| `openings` | array | no | Doors, windows and doorways (section 14). |
| `rooms` | array | no | Rooms (section 15.1). |
| `areas` | array | no | Areas that are not rooms (section 15.3). |
| `stairs` | array | no | Staircases (section 16.1). |
| `floorOpenings` | array | no | Holes in a floor (section 16.2). |
| `items` | array | no | Furniture, fittings and fixtures (section 17). |
| `extensions` | object | no | File-level extension data (section 11). |

//** (northAngle) Agreed it sits better with location: proposed `metadata.northAngle`, beside `metadata.location`, since both describe how the drawing sits in the real world. A drawn compass rose is a separate thing: a symbol placed on the drawing with a position and size, which reads `northAngle` for its direction. Proposed: defer a core compass element to 0.2 and keep SimpleDraw's in its extension for now. Not applied yet.

//** (displayUnits) Proposed: widen it to the unit actually shown: `"m"`, `"cm"`, `"mm"`, `"ft"`, `"in"` and `"ftIn"` (feet and inches). Still display-only; storage stays metres. SimpleDraw offers m, cm, mm, ft and in today. Not applied yet.

The smallest valid file is:

```json
{ "openfloorplan": "0.0.1" }
```

### 3.3 Metadata

| Property | Type | Meaning |
|---|---|---|
| `name` | string | The drawing's name. |
| `description` | string | A description. |
| `created` | string | When the drawing was created, as an [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339) date-time. |
| `modified` | string | When the drawing was last changed, as an RFC 3339 date-time. |
| `generator` | object | The software that wrote the file: `tool` (string, its name), `version` (string), and `model` (string, the AI model used, if any). |
| `location` | object | Where the drawing's subject is: `latitude` and `longitude`, in decimal degrees (WGS 84). |

A plan of a home together with its location is sensitive. A writer MUST NOT
add `location` unless the person has chosen to include it. A writer that
copies a file for someone else SHOULD offer to remove it.

### 3.4 Versions

OFP versions follow [Semantic Versioning](https://semver.org/). Versions
0.0.x are working drafts. Version 0.1 will be the first announced version.
Before 1.0, any version may change the format in ways that break existing
files.

A reader that meets a version it does not know SHOULD still try to read the
file, and MUST report that it did so (section 20.3).

### 3.5 Assets and packages

An image or other asset is referenced by a string `src`, which is either:

- an absolute URL; or
- a relative path inside a package.

A **package** is a ZIP archive holding the OFP file as `plan.json` at its root,
and assets under an `assets/` folder. Relative paths are resolved from the
archive root, for example `"assets/ground-floor.png"`.

A URL may be private, or may stop working. A reader MUST be able to open a file
whose assets cannot be fetched, and SHOULD tell the person which assets are
missing. A writer that hands a file to another person SHOULD offer to embed
its assets in a package.

## 4. Units, coordinates and angles

*Drawing layer.*

### 4.1 Units

- Lengths are in **metres**.
- Areas are in **square metres**.
- Angles are in **degrees**.

There is no unit field. An imperial length is stored in metres: an inch is
exactly 0.0254 m. `displayUnits` records whether the author works in metric or
imperial, so that a reader can show the plan the same way.

//!! Something about precision needed.  JS is prone to FP errors and numbers ending 99999 or 0000001.  Should such numbers be permitted in the file, or should everything be rounded to some specific level of precision - e.g. 0.1mm?
//** Proposed for §4.1: readers MUST accept any JSON number; writers SHOULD round lengths to 0.0001 m (0.1 mm) and angles to 0.001°. That removes 2.9999999 / 3.0000001 noise without losing anything a plan is drawn to. It can't be enforced in the schema (`multipleOf` with decimals suffers the same floating-point problem), so it is writer guidance, and the validator can warn. This is the D12 rounding proposal, which was never written into the draft. Not applied yet.

### 4.2 Coordinates

The drawing is a flat plane with x increasing to the right and **y increasing
up** the page. The origin may be anywhere.  //!! what does that mean?  Does the drawing have any bounds?  Defined print/export area?
//** It means the format fixes no origin and no bounds: coordinates may be any value, positive or negative, and (0, 0) has no special meaning. Sheet size, print and export area are presentation, so they belong in the shared `render` extension (deferred to 0.2); SimpleDraw keeps its export settings in its own extension meanwhile. Proposed: say exactly that in §4.2. Not applied yet.

//!! For tools that allow user to configure y up vs y down conventions, does this get encoded into an OFP file?
//** No. The file is always y up. A tool that shows y down converts on reading and writing, and may keep its display preference in its own extension. Encoding the convention in the file would make every reader handle both. Proposed: one sentence saying so in §4.2. Not applied yet.

A **point** is an array of two numbers, `[x, y]`.

A **ring** is an array of at least three points forming a closed outline. The
last point joins the first; the first point MUST NOT be repeated at the end. //!! odd to define ring/polygon here - not really co-ordinates?
//** Agreed. Proposed: move point, ring and polygon into their own subsection, "4.4 Geometry", after coordinates. Editorial only. Not applied yet.

A **polygon** is an object with an `outer` ring and an optional `holes` array
of rings. Holes MUST lie inside the outer ring and MUST NOT overlap each other.

```json
{ "outer": [[0, 0], [4, 0], [4, 3], [0, 3]],
  "holes": [[[1, 1], [2, 1], [2, 2], [1, 2]]] }
```

### 4.3 Angles

Angles are measured in degrees **clockwise from 12 o'clock**, where 12 o'clock
is the drawing's own positive y direction. So 0 points up the page, 90 points
right, 180 down and 270 left.

This is not a compass bearing. Angles never refer to geographic north. North
is a separate, optional property (`northAngle`), which uses the same
convention: `"northAngle": 30` means north is 30 degrees clockwise from the
top of the drawing.

A direction at angle θ is the unit vector `[sin θ, cos θ]`. Rotating an
object by θ turns it clockwise by θ about its stated centre.

Readers SHOULD accept any angle and reduce it modulo 360.

## 5. Common element properties

*Drawing layer.*

Every element, in every element list, MAY carry these properties. Only `id`
is required.

| Property | Type | Meaning |
|---|---|---|
| `id` | string | Identifier, unique within the file (section 5.1). Required. |
| `name` | string | A human-readable name. |
| `level` | string | The `id` of the level the element is on (section 12). |
| `layer` | string | The `id` of the layer the element belongs to (section 6.1). |
| `tags` | array of strings | Free labels for grouping and selection (section 6.2). |
| `order` | number | Drawing order override (section 6.3). |
| `style` | object | 2D styling (section 5.2). |
| `confidence` | number | Measurement confidence, in metres (section 5.3). |
| `status` | string | Construction status (section 19). |
| `derived` | object | Derived-data hints (section 5.6). |
| `extensions` | object | Extension data (section 11). |

### 5.1 Identifiers

An `id` is a non-empty string. It MUST be unique among all elements, levels
and layers in the file. It is otherwise unconstrained. Readable identifiers
such as `"wall-north"` are encouraged.  //!! Example suggests use of space is discouraged.  Is that true?  Why not "North wall" which reads more naturally than wall-north?
//** Spaces are allowed: an id is any non-empty string. The example used `wall-north` only because ids are machine keys (used in references, and often in URLs or selectors by tools). Text for people goes in `name`, which every element has, so `"name": "North wall"`. Proposed: say spaces are allowed, and point to `name` for display text. Not applied yet.

Elements refer to each other by `id`. A reference to an `id` that does not
exist is a **dangling reference** (section 20.2).

### 5.2 2D styling

`style` sets how an element is drawn in 2D. All properties are optional. A
reader MAY ignore `style` and draw with its own styling.

| Property | Type | Meaning |
|---|---|---|
| `stroke` | string | Outline colour. |
| `fill` | string | Fill colour. Absent means no fill. For a label, the text colour. |
| `dash` | string | Outline pattern: `"solid"` (default), `"dashed"`, `"dotted"` or `"dashDot"`. |

A colour is a string of the form `#rrggbb` in hexadecimal, in sRGB, for
example `"#8a6d4b"`.

Richer styling (line weights, hatching, fonts, opacity) belongs in a tool's
own extension.  //!! How long is a dash or a dot?  Why only 4 patterns when SD has 8?
//** The draft left dash lengths to the renderer, which is a gap. Proposed: adopt SimpleDraw's eight patterns, defined the way SimpleDraw defines them, as multiples of the line's drawn width: solid; dotted [1, 2]; dashed [4, 3]; longDash [8, 4]; dashDot [6, 3, 1, 3]; dashDotDot [6, 3, 1, 3, 1, 3]; sparseDotted [1, 5]; longDashShortDash [8, 3, 2, 3]. That needs a line width in core style (currently missing), so this proposal adds `style.width` too. Not applied yet.

### 5.3 Confidence

`confidence` says how sure the writer is of the element's real-world size and
position. It is a length in metres: the real values are expected to lie
within plus or minus this amount of the stated values, with 95% probability.
For example, `"confidence": 0.01` means within 10 mm.

Absent means 0: the element is stated as exact. Most plans state their
measurements without caveats, so a writer SHOULD only include `confidence`
where it has reason to doubt a value, for example a dimension estimated from a
photograph.

### 5.4 Levels on elements

See section 12.3.

### 5.5 Unknown properties

A reader MUST ignore properties it does not recognise, at any depth, and MUST
NOT reject a file because of them. This lets later versions add properties.

### 5.6 Derived data

Some values can be computed from source data: a room's outline from its
walls, or a hosted item's position from its wall. Such values MAY be stored in
the element's `derived` object, so that a reader that cannot compute them can
still show something.

```json
{ "id": "room-1", "name": "Kitchen", "point": [2, 1.5],
  "derived": { "area": 11.2, "polygon": { "outer": [[0, 0], [4, 0], [4, 2.8], [0, 2.8]] } } }
```

Rules:

- `derived` holds hints only. Source data always wins. A reader MAY use
  derived values, and MAY ignore them.
- A writer that changes an element, or anything an element's derived values
  depend on, MUST recompute that element's derived values or remove them.
- A writer MUST NOT put source data only in `derived`.

Keys defined by this version are listed with each element type. Other keys
MAY appear and MUST be ignored by readers that do not know them.

## 6. Layers and drawing order

*Drawing layer.*

### 6.1 Layers

A layer groups elements so they can be hidden, shown or locked together, for
example "Electrics" or "Furniture". A DXF layer maps to an OFP layer.

| Property | Type | Default | Meaning |
|---|---|---|---|
| `id` | string | | Required. |
| `name` | string | | A human-readable name. |
| `visible` | boolean | `true` | Whether the layer's elements are shown. |
| `locked` | boolean | `false` | Whether editors should prevent changes to the layer's elements. |
| `extensions` | object | | Extension data. |

An element belongs to at most one layer, named by its `layer` property. An
element with no `layer` is always visible and never locked.

//!! On locking, I have been thinking about a locking model where elements can be (a) locked in the editor (b) locked in the viewer but not the editor or (c) unlocked in both the viewer and the editor.
//** Proposed: replace the boolean `locked` with `lock`: `"none"` (default), `"viewer"` (fixed in viewing tools, editable in editors) or `"all"` (fixed everywhere until unlocked). Where it lives depends on the layers/tags/views question below. Not applied yet.

**Layers do not stack.** Unlike layers in image editors, the order of the
`layers` list has no effect on which elements are drawn on top. Drawing order
is separate (section 6.3).

A reader that does not support layers MUST draw every element, including
those on hidden layers.

> **Open (D47):** whether an element may belong to only one layer. The
> proposal keeps one layer per element, so an element can never be both hidden
> and shown, and puts many-per-element grouping in tags (section 6.2).
> Diarmid has noted that some tools allow several tags per element.
> //!! If layers are the only control for visibility, I can see a potential need for multiple layers: e.g. current vs proposed and walls vs furniture vs. electrics.  We also have the "status" field - again not clear to me why this couldn't be a layer or a tag.  Does it need to be a 1st class concept in the data model?
>
> //** See the combined answer after the next two comments.
>
> //!! flexible naming for layers invites all sorts of use cases like construction stage etc.  Same is true for tags...  But if we allow multiple layers not even clear we need tags as well.  And if we allow multiple tags, not clear we need layers?
>
> //** See the combined answer after the next comment.
>
> //!! Can we hide/show based on status?  Or is that a property of a view of the drawing, rather than the drawing?  Where are these "views" stored?
>
> //** Combined answer (layers, tags, status, views). Your comments point to one simpler model, proposed: (1) **Tags only, no layers.** An element has any number of tags. Free names, plus reserved namespaced ones, e.g. `status:existing`, `status:new`, `status:demolish`. (2) **Status becomes a reserved tag vocabulary**, not its own property: the fixed values are what DXF/IFC converters and renderer conventions need, and a reserved namespace gives that without a separate concept. (3) **Visibility and locking belong to views, not elements.** A file holds a `views` list; each view is a named set of rules over tags (hide, show, lock), e.g. "Existing" hides `status:new`, "Proposed" hides `status:demolish`, "No furniture" hides `furniture`. One view is the default. Rule order resolves conflicts (later rules win), so "both hidden and shown" stops being a contradiction. (4) DXF layers import as tags; on export a tool picks one tag per element as its DXF layer. This replaces §6.1, §6.2 and §19. Not applied: it is the biggest change in this review and needs your call.

> **Open (D47, hosting):** whether hiding a wall's layer also hides the
> openings and items it hosts, when those are on a different layer. This draft
> does not say.
> //!! 2 separate questions perhaps (a) are they (implicitly) part of the same layer (b) does the visibility setting cascade to children?  Could be (a) by default, but then you have the option to explicitly set an override.  Can you explicitly override with ""?  Then (b) could apply directly to all children (like the Object3D model in THREE.js, or solely by virtue of the cascading layer property.  Not sure. )
>
> //** Under the tags-and-views model above: (a) a hosted element (opening, hosted item) inherits its host wall's tags by default, and adds its own; an explicit `inheritTags: false` turns inheritance off for that element. (b) Visibility then needs no separate cascade: a view rule hiding a tag hides every element carrying it, inherited or not. That is the THREE.js parent/child behaviour you describe, achieved through the tags rather than through a second mechanism. Not applied yet.

### 6.2 Tags

`tags` is an array of strings. An element may have any number of tags. Tags
are for grouping, filtering and selection. They have no effect on visibility,
locking or drawing order.

```json
{ "id": "item-7", "type": "sofa", "tags": ["phase-2", "client-choice"] }
```

> **Open (D47):** whether tags are in 0.1 or deferred to 0.2. The recommended
> option is to defer them. If deferred, this section and the `tags` property
> will be removed.
>
> //!! per above, tags, layers and status are all potentially overlapping in intent.  I expect controlling visiblity by tags could be useful.  I don't know if we have clear enough separation of the different concepts.
>
> //** Agreed, and the tags-and-views proposal above is the answer: one grouping mechanism, with visibility controlled per view by tag.

### 6.3 Drawing order

In 2D, elements are drawn in this order, later elements on top:

1. Each element's `order` number, lowest first. An element without `order`
   counts as 0. //!! are negative numbers permitted?
//** Yes. Proposed: `order` is any number, negative included, so an element can go below everything without renumbering the rest. Not applied yet.
2. Where `order` is equal, by category, in this order: images; areas and
   rooms; shapes with a fill; floor openings; stairs; walls, separators and
   openings; items; shapes without a fill; dimensions; labels.
3. Where both are equal, earlier in its list first.

`order` is for exceptions, for example a rug drawn under a table. Writers
SHOULD write plain numbers and SHOULD NOT write `order` where the default
gives the right result.

## 7. Shapes

*Drawing layer.*

Shapes are free drawing: lines, outlines and curves that are not walls or
other building elements. They keep notes, markings and details a tool does not
understand, and let a person draw something no item type matches.

Every shape has a `kind`. The kinds are:

| `kind` | Properties | Meaning |
|---|---|---|
| `polyline` | `points`: at least 2 points | An open line through the points in order. |
| `polygon` | `outer`, optional `holes` (section 4.2) | A closed outline, optionally with holes. |
| `ellipse` | `center`: point; `radiusX`, `radiusY`: numbers; optional `rotation` | An ellipse. A circle has equal radii. `radiusX` runs along the x axis before rotation. |
| `arc` | `center`: point; `radius`: number; `startAngle`, `sweep`: numbers | Part of a circle, from `startAngle`, turning clockwise by `sweep` degrees (negative for anticlockwise). |
| `curve` | `points`: at least 2 curve points; optional `closed` (default `false`) | A smooth curve (section 7.1). |

A shape's outline is drawn with its `style.stroke`. A closed shape (polygon,
ellipse, closed curve) is filled with `style.fill` if present.

```json
{ "id": "path-1", "kind": "polyline", "points": [[0, 0], [2, 0.5], [4, 0.5]],
  "style": { "stroke": "#7f7f7f", "dash": "dashed" } }
```

//!! why exclude elliptic arcs?  2 different ways to draw a circle (arc or ellipse) and none to draw an elliptic arc?  WHy not just one item elliptic arc that does everything?
//** Agreed. Proposed: drop the separate `arc` and give `ellipse` an optional `startAngle` and `sweep`. One element then draws a circle, an ellipse, a circular arc or an elliptical arc, and SimpleDraw's ellipse arcs (which the round-trip check found had no home) map directly. Not applied yet.

### 7.1 Curves

A curve is a chain of cubic Bézier segments through its points. Each curve
point is an object:

| Property | Type | Meaning |
|---|---|---|
| `at` | point | Where the curve passes. Required. |
| `in` | `[dx, dy]` | The incoming tangent handle, as an offset from `at`. |
| `out` | `[dx, dy]` | The outgoing tangent handle, as an offset from `at`. |

The segment from point A to point B has Bézier control points `A.at`,
`A.at + A.out`, `B.at + B.in` and `B.at`. A missing handle is `[0, 0]`. If
`closed` is `true`, a final segment joins the last point to the first.

This form is exactly equivalent to a chain of cubic Béziers, so curves from
PDF, SVG (except elliptical arcs) and DXF cubic splines convert without loss.

## 8. Labels

*Drawing layer.*

A label is text placed on the drawing.

| Property | Type | Required | Meaning |
|---|---|---|---|
| `text` | string | yes | The text, shown exactly as written (section 8.2). |
| `size` | number | yes | The text height, in metres on the drawing. |
| `position` | point | see below | The centre of the text. |
| `rotation` | number | no | Angle (section 4.3). Default 0, reading left to right. |
| `attachment` | object | see below | What the label moves with (section 8.1). |

A label MUST have exactly one of `position` and `attachment`. Its colour is
`style.fill`.

### 8.1 Attachment

An attached label moves with an element. `attachment` has:

| Property | Type | Meaning |
|---|---|---|
| `element` | string | The `id` of the element. Required. |
| `offset` | `[dx, dy]` | The label's centre, as an offset from the element's centre along the drawing's axes. Default `[0, 0]`. |

The offset does not turn when the element rotates.

An element's **centre** is: for an item, its position; for an opening, the
centre of its span on the wall's reference line; for a wall or separator, the
midpoint of its reference line; for a room, its `point`; for a shape, area,
image or floor opening, the centre of its bounding box.

A writer SHOULD store the label's resolved position as `derived.position`, so
a reader that does not support attachment can still place it.

//!! SD also has controls for whether text rotates with object, or stays at its current rotation?
//** SimpleDraw's attachment type defines three modes: `movement`, `movementAndSwing` and `everything` (its code notes only `movement` is built so far). Proposed: add `follows` to core attachment, values `"position"` (default; the label moves with the element and keeps its own rotation) and `"positionAndRotation"` (it also turns with the element). SimpleDraw's swing mode stays in its extension until its meaning settles. Not applied yet.

### 8.2 Text is literal

A label's `text` is shown exactly as written. This version has no
placeholders that fill text from an element's values. A tool that has them
writes the text as it currently resolves, and MAY keep its template in its
own extension, so it can restore the live label when it reads the file back:

```json
{ "id": "label-1", "text": "Base 3.00 m × 2.40 m", "size": 0.15,
  "position": [1.5, -0.4],
  "extensions": { "exampletool": { "template": "Base {w} × {l}", "source": "base" } } }
```

If another tool changes the element, the text does not update until a tool
that understands the template rewrites it.

//!! text must support full UTF-8 character set.  Maybe implicit, but worth stating?  I guess some renderers may fail to render some character sets?
//** Agreed, worth stating. Proposed for §3: an OFP file is UTF-8 JSON (as RFC 8259 requires for interchange), and any text may contain any Unicode character. A renderer lacking a glyph MUST show a fallback character rather than drop the text. Not applied yet.

## 9. Dimensions

*Drawing layer.*

A dimension shows a measured distance on the drawing. It is either free,
between two points, or attached to an element, so that it follows the
element when it changes.

| Property | Type | Meaning |
|---|---|---|
| `from`, `to` | point | The two ends of a free dimension. |
| `of` | object | An attached dimension (below). |
| `offset` | number | Distance from the measured line to the dimension line, in metres. Positive is to the left of the direction from `from` to `to`. Default 0. |

A dimension MUST have either both `from` and `to`, or `of`.

`of` measures the length of a wall or separator: //!! what is a separator?
//** An invisible line that bounds an open-plan room where there is no wall (§13.6). It is used before it is defined. Proposed: a short "Terms" section near the start defining the words used throughout (element, reference line, separator, host, derived), and a forward reference here. Not applied yet.

| Property | Type | Meaning |
|---|---|---|
| `element` | string | The `id` of a wall or separator. Required. |
| `edge` | string | Which line to measure: `"reference"` (default), `"left"` or `"right"` face. Separators have only `"reference"`. |

For an attached dimension, `from` and `to` are the start and end of the
measured edge. A writer SHOULD store them as `derived.from` and `derived.to`.

//!! How do SD interval measurements, gap measurements etc. map to these dimension objects?
//** In 0.0.1 they go in the `simpledraw` extension: they are display settings on elements, computed from geometry, which is how D44 placed SimpleDraw's per-element measurement settings. Core dimensions are only the explicit ones (two points, or a wall's length). Gap and interval measurements could become a core "dimension chain" later, and that should be designed against `claude/MEASUREMENTS-VISION.md` in the SimpleDraw workspace, not improvised here. Proposed: say this in §9 and list dimension chains as deferred. Not applied yet.

## 10. Images

*Drawing layer.*

An image is a picture placed at scale on the drawing, such as a plan being
traced or a site photograph.

| Property | Type | Required | Meaning |
|---|---|---|---|
| `src` | string | yes | URL or package path (section 3.5). |
| `position` | point | yes | The centre of the image. |
| `width`, `height` | number | yes | The image's size on the drawing, in metres. |
| `rotation` | number | no | Angle (section 4.3). Default 0. |

An image on a level is that level's background. An image may be large and
private; see section 3.5.

## 11. Extensions

*Drawing layer.*

An `extensions` object MAY appear at the top level and on any element, level
or layer. Its keys are **namespaces**; each value is an object whose contents
the namespace's owner defines.

```json
"extensions": {
  "exampletool": { "gridSpacing": 0.5, "lastView": "3d" }
}
```

- A namespace is a string of lowercase letters, digits and hyphens, starting
  with a letter. A tool SHOULD use its own name.
- The namespaces `render`, `finishes`, `openingDetail` and `symbols` are
  reserved for shared extensions defined alongside OFP in later versions.
- Tool state that is not part of the drawing, such as zoom, selection or
  export settings, belongs in the tool's own extension, not in the core.
- Extension data SHOULD NOT change the meaning of core data. A reader that
  ignores every extension must still see a correct, if plainer, drawing.
- Readers MUST ignore namespaces they do not recognise.
- A writer SHOULD preserve extension data, including namespaces it does not
  recognise, on elements it did not change.

## 12. Levels

*Floor plan layer.*

### 12.1 Level properties

A level is one storey, or part of one: a ground floor, a mezzanine, a split
level.

| Property | Type | Default | Meaning |
|---|---|---|---|
| `id` | string | | Required. |
| `name` | string | | For example `"Ground floor"`. |
| `elevation` | number | 0 | Height of the level's floor above the drawing's datum, in metres, for 3D. |
| `height` | number | 2.4 | Default wall height on this level, in metres. //!! Is this the height to the base of the ceiling, or to the next level's floor level?  I guess the former?  Latter is captured by the next floor's elevation? |
| `offset` | point | `[0, 0]` | Where the level's origin is placed on the 2D drawing. |
| `extensions` | object | | Extension data. |

//** The former: the default height of walls on the level, floor to ceiling. Floor-to-floor follows from the next level's `elevation`, so it isn't stored. Proposed: say so in the table. Not applied yet.

Levels are a flat list. They do not contain elements; elements name their
level. Split levels and mezzanines are levels with their own elevations.

### 12.2 Coordinates on a level

The coordinates of an element on a level are measured from the level's own
origin. To place a level on the 2D drawing, a reader adds the level's
`offset`. This lets a writer lay out several levels side by side on one sheet
while keeping each level's walls aligned with the walls above and below.

### 12.3 Which elements carry a level

- If the file has no levels, no element has a `level`. Everything is on one
  implied level with elevation 0 and height 2.4.
- If the file has levels, every wall, separator, room, area, floor opening and
  item MUST name one. A staircase names its levels with `from` and `to`
  instead (section 16.1). An opening takes its level from its wall and MUST
  NOT carry `level`.  //!! why should level not be defaultable?  Do doors and windows inherit level from their walls?  How do we handle multi-level windows (e.g. in a double height room, a window could span multiple levels; same is true on a window half way up a staircase)
//** Openings and hosted items do inherit their wall's level; that is why they must not state one (a second value could contradict it). Proposed on defaulting: an element that omits `level` is on the file's first level, so single-level files and simple writers can leave it out. On multi-level windows: a window's heights are measured from its wall's level, and a wall may be taller than its level's default height. So a window in a double-height room or on a stair landing is a window on a tall ground-floor wall with a high sill. No spanning construct is needed. Proposed: add both to §12.3. Not applied yet.
- Drawing-layer elements (shapes, labels, dimensions, images) MAY name a
  level. One without a level is drawn on the sheet, in sheet coordinates,
  whatever level is shown.

## 13. Walls and separators

*Floor plan layer.*

### 13.1 The reference line

A wall is defined by a straight **reference line** from `start` to `end`. The
line gives the wall a direction. "Left" and "right" always mean left and
right for someone walking along the reference line from `start` to `end`.

The wall's thickness is two widths: `leftWidth` measured from the reference
line to the left face, and `rightWidth` to the right face. Either may be 0.
The reference line can therefore be a face, the centre line, or anywhere
between.

Example: an external wall traced along its interior face, with the room on the
left, has `leftWidth: 0` and `rightWidth` equal to the full thickness.

Both widths are required and have no default. Only the writer reliably knows
which side of a wall is outside; a reader inferring it from geometry would
fail on gaps and unfinished plans, and two readers could draw the same file
differently.

Guidance for writers (not a conformance requirement):

- Draw a wall's reference line where people measure: the interior face of an
  external wall, so the whole thickness lies on the outside.
- Centre the thickness only on internal walls, where both sides are rooms and
  neither face is the obvious one to measure. Some internal walls are still
  measured from a face, for example one that continues the line of an
  external wall from a corner.
- Check the direction: with `start` to `end` running clockwise round a
  building (y up), the outside is on the left.

A validator SHOULD warn when an external wall's thickness lies inside the
building outline, which usually means its direction or widths are reversed.

### 13.2 Wall properties

| Property | Type | Required | Meaning |
|---|---|---|---|
| `start`, `end` | point | yes | The reference line. They MUST differ. |
| `leftWidth`, `rightWidth` | number | yes | Widths either side of the reference line, in metres, 0 or more. |
| `height` | number | no | Wall height, in metres. Default: the level's `height`. |
| `construction` | string | no | `"solid"` (default) or `"open"` (section 13.3). |
| `material` | object | no | What the wall is made of (section 18). |
| `leftFinish`, `rightFinish` | object | no | The finish on each face (section 18). |
| `connections` | array | no | Joins to other walls (section 13.5). |

A wall's base is at its level's elevation. In v0.0.1 a wall's top is level:
one height for its whole length.

### 13.3 Solid and open walls

An **open** wall is a railing, balustrade or banister: it bounds a space but
can be seen through. Its `material` says what it is made of (for example
glass for a glass balustrade). A low wall is a wall with a lower `height`. A
glass wall is a solid wall whose material is glass.

Open walls can host openings (a gate in railings) and items, like any wall.

### 13.4 Rooms and walls

Every wall and separator bounds rooms (section 15.1). Whether a wall is
internal or external is not stored: a wall is external when one of its sides
faces no room.

### 13.5 Connections

Walls are self-contained: each states its own coordinates. Where walls meet,
writers SHOULD give exactly equal coordinates at the shared point, and MAY
state the join explicitly so that readers need not guess it within a
tolerance.

Each connection is an object:

| Property | Type | Meaning |
|---|---|---|
| `at` | string | `"start"` or `"end"`: which end of this wall. Required. |
| `to` | string | The `id` of the other wall or separator. Required. |
| `toEnd` | string | `"start"` or `"end"` of the other wall, for a corner. Absent means a T-junction: this end meets the other wall part-way along its reference line. |

A connection SHOULD be stated on one of the two walls only. A reader MUST
treat it as applying to both.

```json
{ "id": "w2", "start": [4, 0], "end": [4, 3], "leftWidth": 0, "rightWidth": 0.3,
  "connections": [{ "at": "start", "to": "w1", "toEnd": "end" }] }
```

### 13.6 Invisible separators

A separator marks the boundary of a room where there is no wall, for example
between the kitchen and living areas of an open-plan room. It is drawn, if at
all, as a light dashed line, and is not built in 3D.

| Property | Type | Required | Meaning |
|---|---|---|---|
| `start`, `end` | point | yes | The line. They MUST differ. |
| `connections` | array | no | As for walls. |

A separator has no thickness, height or material, and hosts nothing.

## 14. Openings

*Floor plan layer.*

An opening is a door, window or doorway in a wall. Openings are kept in their
own list and name their wall.

### 14.1 Position

| Property | Type | Required | Meaning |
|---|---|---|---|
| `wall` | string | yes | The `id` of the host wall. MUST be a wall, not a separator. |
| `kind` | string | yes | `"door"`, `"gate"`, `"window"` or `"doorway"` (an opening with no leaf). A gate is a door in a fence, railing or garden wall; it takes the same properties and operations as a door. |
| `anchor` | string | no | `"start"` (default) or `"end"`: the wall end the position is measured from. |
| `position` | number | yes | Distance along the reference line from the `anchor` end to the **centre** of the opening, in metres. |
| `width` | number | yes | The structural opening: the width of the hole in the wall, in metres. |
| `height` | number | no | The structural height, in metres. Default 2.0 for doors, gates and doorways, 1.2 for windows. |
| `sillHeight` | number | no | Height of the bottom of the opening above the level's floor. Default 0 for doors, gates and doorways, 0.9 for windows. |
| `inset` | number | no | Where the frame (or, without a frame, the leaf) sits in the wall's thickness: the distance from the face named by `insetFace` to the nearest face of the frame. Default 0. |
| `insetFace` | string | no | `"left"` (default) or `"right"`. |

Measuring to the centre avoids the question of which edge is meant. Measuring
from a wall end, rather than as a fraction of the wall, keeps an opening at a
fixed distance from a corner when the wall is resized, as builders dimension
it.

An opening SHOULD lie within its wall: `position - width / 2 >= 0` and
`position + width / 2 <=` the wall's length.

### 14.2 Outline

| Property | Type | Meaning |
|---|---|---|
| `shape` | string | `"rectangle"` (default) or `"arched"`. |
| `archRise` | number | For `"arched"`: the height of the arch above its springing line, in metres. Default `width / 2` (a semicircle). Included in `height`. |

### 14.3 Operation and leaves

| Property | Type | Default | Meaning |
|---|---|---|---|
| `operation` | string | see below | How the leaf moves. |
| `leaves` | integer | 1 | Number of leaves (for a window, opening panes). |
| `glazed` | boolean | `false` | Whether a door's leaves are glazed. //!! various partial glazing options - will be a future extension? |
| `leafConstruction` | string | `"solid"` for doors, `"open"` for gates | `"solid"` or `"open"` (bars or railings you can see through), so a gate in railings draws as railings. Doors and gates only. |
| `hingeEnd` | string | `"start"` | Which wall end the leaf is hinged on, slides towards, or folds towards when opening. |
| `swingSide` | string | `"left"` | Which side of the wall the leaf opens into (swing, folding), or is on (sliding, pocket, vertical sliding). For a window, the side it opens towards. |
| `openAngle` | number | 0 | For `"swing"`: how far the leaf is open, in degrees from closed. |
| `openFraction` | number | 0 | For every other operation: how far open, from 0 (closed) to 1 (fully open). |

//** Yes: glazing patterns (half-glazed, glazed panels, sidelights) belong in the opening-detail extension deferred to 0.2. `glazed` is the simple yes/no that any reader can draw.

`hingeEnd` and `swingSide` are relative to the wall's direction, so they have
one meaning whichever side the reader stands on. For a double swing door,
`hingeEnd` is ignored.

Door and gate operations (default `"swing"`):

| `operation` | Meaning |
|---|---|
| `swing` | Hinged leaves that swing open to one side. |
| `doubleActing` | Hinged leaves that swing both ways (for example a kitchen or café door). `swingSide` gives the side drawn. |
| `pocket` | Leaves that slide into the wall. |
| `sliding` | Leaves that slide past each other within the opening. |
| `slidingFace` | Leaves that slide across the face of the wall (barn door). |
| `folding` | Leaves that fold against each other (bifold). |
| `verticalSliding` | A leaf that slides up in one piece or in sections (for example an up-and-over or sectional garage door). |
| `rollUp` | A leaf that rolls up into a coil above the opening (roller door or shutter). |
| `revolving` | Leaves that turn about a central axis inside a drum. `leaves` is the number of wings; `hingeEnd` and `swingSide` do not apply. |

Window operations (default `"fixed"`):

| `operation` | Meaning |
|---|---|
| `fixed` | Does not open. |
| `sideHung` | Casement hinged at one side. |
| `topHung` | Hinged at the top. |
| `bottomHung` | Hinged at the bottom. |
| `tiltAndTurn` | Opens both side-hung and bottom-hung. |
| `pivot` | Turns about a central axis. |
| `sliding` | Slides horizontally. |
| `verticalSliding` | Slides vertically (sash window). |

A doorway has no leaf, so `operation`, `leaves`, `glazed`, `leafConstruction`, `hingeEnd`,
`swingSide`, `openAngle` and `openFraction` do not apply to it.

//!! not sure about separation of window and panes.  E.g. a fairly classic window would be a single opening, with 2 x even width panes, but one of the two of those panes in 2 sections, only one part of which opens.
//** See the answer after your next comment.
//!! same can happen with doors - e.g. the door within a door of a palace.  But this kind of setup is much more common for windows.  Do I think we need multiple subdivisions of windows from day 1.
//** A real need, but SimpleDraw doesn't model subdivided windows, so nothing in the round-trip test requires it in 0.0.1. Two options: (a) defer to the opening-detail extension, keeping `leaves` as the simple count; (b) add a `panes` list now, each pane with a relative width, an operation, and an optional horizontal split into an opening and a fixed part (covering a top-hung fanlight over a fixed pane, or a wicket door within a gate). Recommended: (a) for 0.0.x, but shape `leaves` so it can grow into (b) without breaking files. Your call.

### 14.4 Finishes

| Property | Type | Meaning |
|---|---|---|
| `finish` | object | The finish of the leaves and frame (section 18). |
| `revealFinish` | object | The finish of the reveals: the faces of the hole in the wall around the opening (section 18). Applies to all of them. |

> **Open (D23):** the reveal finish was proposed so that reveal colours can be
> stated. Per-face reveal finishes (head, jambs and sill separately) are
> deferred. //!! I think it makes sense to separate out head+jambs from sill as 2 different properties.  That said, sills arguably belong alongside skirting, architraves, dado rails and picture rails, and maybe we don't want to bite off all of that in v0.1?
>
> //** Agreed with both halves. Proposed: `revealFinish` covers head and jambs; the sill belongs with the trims (skirting, architraves, dado and picture rails), which you added to the deferred list. Not applied yet.

### 14.5 Example

```json
{ "id": "door-1", "wall": "w1", "kind": "door", "anchor": "start",
  "position": 0.6, "width": 0.9, "operation": "swing",
  "hingeEnd": "start", "swingSide": "left", "openAngle": 90 }
```

## 15. Rooms and areas

*Floor plan layer.*

### 15.1 Rooms

A room is a space entirely enclosed by walls and separators on one level. Its
outline is not stored as source data: it is found from the walls and
separators around a point inside it.

| Property | Type | Required | Meaning |
|---|---|---|---|
| `point` | point | yes | A point inside the room. Also where its label is drawn. |
| `name` | string | no | The room's name, always shown, for example `"Kitchen"` or `"Ana's room"`. |
| `use` | string | no | What the room is for, from the list below. |
| `floorFinish` | object | no | The floor finish (section 18). |

The room's outline follows the faces of the walls around it (the inner faces,
as seen from the room) and the lines of separators.

Derived keys: `polygon` (the outline, a polygon) and `area` (its area, in
square metres, measured to the wall faces). A reader that computes an area
itself SHOULD say how it measured it. //!! Not clear what this means - what's an example of this?
//** Areas can be measured several ways: to the inner wall faces (net internal), to the outer faces (gross external), or by a standard such as ANSI Z765, which treats wall thickness its own way. Example: a tool showing "12.4 m² (internal)". Proposed: replace the sentence with that example. Not applied yet.

A room whose point is not enclosed is an error that a reader repairs (section
20.2).

### 15.2 Room uses

`name` is free text. `use` lets any tool act on the room without
understanding its name, in any language: a schedule counting bedrooms, an
estimator pricing a bathroom. A tool with its own list maps onto this one,
and uses `"other"` for anything that does not fit.

`bedroom`, `living`, `dining`, `kitchen`, `bathroom`, `toilet`, `utility`,
`hall`, `landing`, `study`, `storage`, `garage`, `conservatory`, `other`.

### 15.3 Areas

An area is a space that is not a room, such as a terrace, a patio or a
garden bed. Unlike a room, it is defined by its own outline, which may or may
not follow walls.

| Property | Type | Required | Meaning |
|---|---|---|---|
| `polygon` | polygon | yes | The outline (section 4.2). |
| `floorFinish` | object | no | The surface finish (section 18). |

Derived key: `area`.

## 16. Stairs and floor openings

*Floor plan layer.*

### 16.1 Staircases

A staircase is one object, however many flights and turns it has.

| Property | Type | Required | Meaning |
|---|---|---|---|
| `from` | string | see below | The `id` of the level the staircase starts on. |
| `to` | string | no | The `id` of the level it arrives at. |
| `start` | point | yes | The centre of the bottom edge of the first segment, in the `from` level's coordinates. |
| `direction` | number | yes | The direction of travel up the first segment (section 4.3). |
| `width` | number | yes | The width of the stair, in metres. |
| `segments` | array | yes | The parts of the stair, bottom to top (below). |

If the file has levels, `from` is required. The total rise is the difference
between the two levels' elevations, shared equally between all risers. If `to`
is absent, the rise is unknown and a 3D reader chooses one.

Each segment has a `type`:

| `type` | Properties | Meaning |
|---|---|---|
| `flight` | `risers` (integer, 1 or more); `length` (number) | A straight flight, `length` metres long on plan. |
| `landing` | `turn`: `"none"` (default), `"left"` or `"right"`; `length` (number, for `"none"`) | A flat landing. A turning landing is a square of side `width` and turns the direction of travel 90 degrees. A half-turn is two turning landings in a row. |
| `winder` | `turn`: `"left"` or `"right"`; `risers` (integer, 1 or more) | A turn of 90 degrees made with tapered steps, within a square of side `width`. |

The handedness of the stair follows from its turns.

```json
{ "id": "stair-1", "from": "ground", "to": "first",
  "start": [0.45, 0.2], "direction": 0, "width": 0.9,
  "segments": [ { "type": "flight", "risers": 14, "length": 3.25 } ] }
```

//!! for a staircase that turns 90 degrees, segments could easily have differing widths.  I think width should be on the segment not the staircase?
//** Agreed. Proposed: `width` on each segment, with the staircase's `width` as the default for segments that don't state one. Not applied yet.

//!! What about staircases that split - central flight up to a half-landing, and then segments left and right?
//** Not covered: segments are one chain. Proposed: defer branching staircases (a landing with more than one onward flight) to a later version and add them to "Not in this version". Representable later by letting a landing list its onward segments. Not applied yet.

### 16.2 Floor openings

A floor opening is a hole in a floor: for a staircase, a trapdoor, or a
double-height space. It is a separate element, so it can be larger or smaller
than the stair below it, or exist with no stair at all.

| Property | Type | Required | Meaning |
|---|---|---|---|
| `polygon` | polygon | yes | The hole's outline, on its level. |
| `stair` | string | no | The `id` of the staircase it is for. |

A floor opening is on the level whose floor it cuts (for a stair, the upper
level).

## 17. Items

*Floor plan layer.*

An item is furniture, a fitting or a fixture: a bed, a kitchen cabinet, a
radiator.

### 17.1 Identity

| Property | Type | Required | Meaning |
|---|---|---|---|
| `type` | string | yes | A generic type from the list below. |
| `vendor` | string | no | The vendor of a specific product, for example a tool's or a manufacturer's name. |
| `catalogId` | string | no | The vendor's identifier for the product. |

Every reader understands `type`. A reader that knows the vendor can use
`catalogId` to show the exact product; one that does not draws a labelled
rectangle of the item's size.

Item types:

`armchair`, `barStool`, `basin`, `bath`, `bed`, `bedsideTable`, `bookcase`,
`chestOfDrawers`, `coffeeTable`, `cotBed`, `cupboard`, `desk`, `deskChair`,
`diningChair`, `diningTable`, `dishwasher`, `doubleBed`, `extractorHood`,
`filingCabinet`, `floorLamp`, `fridge`, `fridgeFreezer`, `gardenTable`,
`kingBed`, `kitchenCabinet`, `kitchenIsland`, `kitchenSink`, `mirror`, `oven`,
`ottoman`, `picture`, `plant`, `radiator`, `rangeCooker`, `rug`, `shelves`,
`shower`, `showerTray`, `sideTable`, `sideboard`, `singleBed`, `sofa`,
`stovetop`, `toilet`, `tumbleDryer`, `tv`, `tvStand`, `tvUnit`, `twoSeatSofa`,
`uprightPiano`, `wallCabinet`, `wallShelf`, `wardrobe`, `washingMachine`,
`other`.

`tv` is a wall-mounted television; `tvStand` a television on a stand.
`shelves` is a free-standing shelving unit; `wallShelf` a shelf fixed to a
wall. `other` is for anything that fits no type; give it a `name`.

### 17.2 Geometry

| Property | Type | Required | Meaning |
|---|---|---|---|
| `position` | point | see below | The centre of the item on plan. |
| `width` | number | yes | Size across, in metres. |
| `depth` | number | yes | Size front to back, in metres. |
| `height` | number | no | Height, in metres. Absent means the reader chooses one for the type. |
| `elevation` | number | no | Height of the item's base above the level's floor. Default 0. |
| `rotation` | number | no | Angle (section 4.3) about the centre. Default 0. |
| `mirror` | boolean | no | Whether the item is mirrored left to right, for asymmetric items such as a corner sofa. Default `false`. |
| `finish` | object | no | The item's material and colour (section 18). |

At `rotation` 0, the item's width runs along the x axis, its back faces 12
o'clock and its front faces 6 o'clock. `mirror` reflects the item across the
line from its back to its front, through its centre, before rotation.

//!! for some items the width/depth/height will be fixed based on the catalog id.  In these cases are width/depth optional?
//** Recommended: keep width and depth required even with a catalogue id. A reader that doesn't know the vendor's catalogue must still draw the item at the right size, which is the portability point of D38. A tool that knows the catalogue can ignore them. Your call.

### 17.3 Items hosted on walls

An item MAY be hosted on a wall, so that it moves with the wall. An item MUST
have exactly one of `position` and `host`.

| `host` property | Type | Required | Meaning |
|---|---|---|---|
| `wall` | string | yes | The `id` of the host wall. MUST be a wall, not a separator. |
| `anchor` | string | no | `"start"` (default) or `"end"`, as for openings. |
| `position` | number | yes | Distance along the reference line from the anchor end to the item's centre. |
| `face` | string | yes | `"left"` or `"right"`: the face the item is against. |
| `distance` | number | no | Gap between that face and the item's back, in metres. Default 0. |

A hosted item's back faces the wall, so its `rotation` is set by the wall and
any stated `rotation` is ignored. Its height off the floor is its
`elevation`, as for any item.

A writer SHOULD store the hosted item's resolved centre and rotation as
`derived.position` and `derived.rotation`, so that a reader that does not
support hosting can still place it.

Hosting does not chain: an item cannot be hosted on another item.

```json
{ "id": "radiator-1", "type": "radiator", "width": 1.0, "depth": 0.1,
  "height": 0.6, "elevation": 0.15,
  "host": { "wall": "w3", "anchor": "start", "position": 1.5, "face": "left", "distance": 0.05 },
  "derived": { "position": [4.5, 3.9], "rotation": 0 } }
```

## 18. Materials

*Floor plan layer.*

A **finish** object names a material and, optionally, a colour:

| Property | Type | Meaning |
|---|---|---|
| `material` | string | A material name from the list below. |
| `color` | string | A colour (section 5.2). |

At least one of the two MUST be present. Finishes appear as a wall's
`material`, `leftFinish` and `rightFinish`; an opening's `finish` and
`revealFinish`; a room's or area's `floorFinish`; and an item's `finish`.

The spec says what each material name means, not how it looks. Each reader
supplies its own appearance for each name. A reader that does not know a name
treats it as `other`, using the colour if there is one.

Material names:

`brick`, `block`, `concrete`, `stone`, `render`, `plaster`, `paint`,
`wallpaper`, `tile`, `wood`, `laminate`, `vinyl`, `carpet`, `metal`, `glass`,
`other`.

```json
"leftFinish": { "material": "tile", "color": "#e8e4dc" }
```

> **Open (D58):** the contents of the material list.

> **Open (D58, colour):** whether a finish's colour tints the reader's default
> appearance for the material, or replaces it.

A finer description of a material (substance such as oak, pattern such as
herringbone, unit size, joints) is deferred to a later extension. A name valid
in this version will stay valid when that detail arrives.

//!! not sure about this - what's the difference beteen a white plaster wall and a white painted wall?  I a painted block wall block+color or paint?  Just not sure paint earns a place vs. being implicit from color.  How does wallpaper work without an image for the pattern?  SImilarly laminate/vinyl?
//** Fair challenge. Proposed principle: a material name says what the surface looks like as a family (its texture), and colour says its colour. So drop `paint` (white plaster and white paint are both "plaster" in white). Name visual families, not products: laminate and vinyl look like wood, tile or stone, so they'd be `wood` or `tile` here, with the product type in the later detail extension. Patterned finishes (wallpaper, printed vinyl) need an image, which arrives with the glTF fallback in 0.2; until then they are `wallpaper` plus a colour. Revised starting list: brick, stone, concrete, plaster, wood, tile, carpet, wallpaper, glass, metal, other. Not applied yet.

## 19. Construction status

*Floor plan layer.*

`status` marks an element in a renovation plan:

| Value | Meaning |
|---|---|
| `existing` | Exists and is kept. |
| `new` | To be built or installed. |
| `demolish` | Exists and is to be removed. |

Absent means unspecified. `status` MAY appear on any element. Readers choose
the appearance, for example existing in grey, new solid, and demolition
dashed. A converter MUST NOT infer status from colour.

//!! not sure why this is not a tag?
//** See the tags-and-views proposal in §6: status becomes the reserved `status:` tag vocabulary.

> **Open (D59):** the values are to be checked against IFC's element status
> list before 0.1.

## 20. Reading and writing

### 20.1 Writers

A writer:

- MUST write a file that is valid against the JSON Schema for its version;
- MUST give every element, level and layer a unique `id`, and MUST NOT write
  dangling references;
- MUST follow the rules on derived data (section 5.6) and on extensions
  (section 11);
- SHOULD give exactly equal coordinates where walls meet;
- SHOULD omit properties whose value is the default.

### 20.2 Reading tolerantly

Files will often be slightly wrong, particularly those written by AI tools. A
reader SHOULD repair what it can and MUST tell the person, or report in its
output, what it repaired. It rejects a file only when nothing sensible can be
read.

A reader MUST reject:

- data that is not a JSON object;
- a file with no `openfloorplan` version string.

A reader SHOULD repair, and MUST report, at least these:

| Problem | Repair |
|---|---|
| An element that is missing a required property, or has one of the wrong type | Drop the element. |
| A property with an enumerated value the reader does not know | Treat the property as absent. |
| Two elements, levels or layers with the same `id` | Keep the first under its `id`; give each later one a new `id`. References resolve to the first. |
| An opening or hosted item whose wall is missing | Drop it. A hosted item MAY instead be placed at `derived.position`. |
| Any other dangling reference | Treat the reference as absent. |
| A room whose point is not enclosed | Keep the room; treat its outline and area as unknown. |

### 20.3 Reporting what could not be represented

A reader that cannot represent everything in a file MUST report what it could
not represent:

- an editor tells the person when it opens the file;
- a converter lists it in a report alongside the converted file.

An editor MAY drop elements it cannot represent when it saves, but only after
telling the person that it will.

## 21. Conformance

There are three conformance classes for readers. Each also requires the rules
in section 20.

### 21.1 2D reader

A 2D reader draws the plan. It MUST:

- draw walls with their widths, and openings in them, showing each door's
  leaf and swing or slide direction in plan;
- draw rooms' names (or, without a name, their use) at their points;
- draw areas, stairs (footprint and direction of travel), floor openings,
  items (at least as rectangles labelled with name or type), shapes, labels,
  dimensions and images;
- place each level using its `offset`, and let the person choose which
  levels to show;
- respect layer visibility.

It MAY ignore heights, elevations, materials and finishes.

### 21.2 3D reader

A 3D reader builds a simple 3D view. It MUST:

- place each level at its elevation;
- build walls to their heights, cutting openings at their sill heights and
  heights;
- build items, at least as boxes, at their elevations;
- build stairs from their segments and levels, and cut floor openings;
- give walls, openings, floors and items an appearance for their material
  names, or a plain one.

### 21.3 Full

A full implementation is both a 2D reader and a 3D reader, writes OFP, and
preserves extension data as section 11 requires.

## 22. Not in this version

Deferred to a later version, or left to extensions:

- curved walls;
- sloped or stepped wall tops (wall height readings along a wall);
- ceilings, including ceiling forms, and skylights;
- circular opening outlines;
- 3D extrusions and forms for shapes;
- shared extensions: `render` (2D and 3D rendering, cameras, time of day,
  export preferences), `finishes` (skirting, dado rails, cornices, coping),
  `openingDetail` (linings, frames, architraves, sills, glazing bars) and
  `symbols` (electrical, plumbing and other symbols);
- material detail (substance, pattern, unit size, joints);
- glTF-based material definitions for unusual materials;
- a published format for vendor item catalogues;
- chained hosting (an item hosted on another item);
- spiral staircases;
- per-face reveal finishes;
- a design brief (requirements rather than geometry);
- trims: skirting, architraves, dado rails, picture rails and sills.

//!! Drawings often have a table showing various info about the drawing: author, info etc.  Often that's data from metadata.  But is the layout of this somehow stored as part of the drawing.
//** The content (author, client, project, date, revision, scale) belongs in metadata; the draft has name, description and dates but not author, client or revision. The layout of the title block is presentation, so the render extension (0.2). Proposed: add optional `author`, `client`, `project` and `revision` to metadata now, title-block layout deferred. Not applied yet.
