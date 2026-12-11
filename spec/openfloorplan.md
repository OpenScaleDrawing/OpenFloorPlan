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
6. [Tags, views and drawing order](#6-tags-views-and-drawing-order) *(drawing layer)*
7. [Shapes](#7-shapes) *(drawing layer)*
8. [Labels](#8-labels) *(drawing layer)*
9. [Dimensions](#9-dimensions) *(drawing layer)*
10. [Images](#10-images) *(drawing layer)*
11. [Compasses and scale bars](#11-compasses-and-scale-bars) *(drawing layer)*
12. [Extensions](#12-extensions) *(drawing layer)*
13. [Levels](#13-levels) *(floor plan layer)*
14. [Walls and separators](#14-walls-and-separators) *(floor plan layer)*
15. [Openings](#15-openings) *(floor plan layer)*
16. [Rooms and areas](#16-rooms-and-areas) *(floor plan layer)*
17. [Stairs and floor openings](#17-stairs-and-floor-openings) *(floor plan layer)*
18. [Items](#18-items) *(floor plan layer)*
19. [Materials](#19-materials) *(floor plan layer)*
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
  coordinates, identifiers, metadata, shapes, text labels, dimensions,
  compasses, scale bars, 2D styling, tags, views, drawing order, images and
  extensions. A file that uses only the drawing layer is a valid OFP file (for
  example, a measured sketch of a garden).
- The **floor plan layer** adds building elements on top: levels, walls,
  invisible separators, openings, rooms, areas, stairs, floor openings, items
  and materials.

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

Field names are written in `code`. Field names use US spelling (`color`), to
match CSS, SVG and glTF. Prose uses British spelling.

JSON types follow [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259). "Number"
means a JSON number. "Integer" means a JSON number with no fractional part.

### 2.1 Terms

- **File**: one OFP JSON document.
- **Element**: an object in one of the element lists (section 3.2), such as a
  wall, a room or a label. Every element has an `id`.
- **Reader**: any software that reads an OFP file: a viewer, an editor, or a
  converter to another format.
- **Writer**: any software that writes an OFP file.
- **Source data**: the properties that define an element.
- **Derived data**: values that can be computed from source data, such as a
  room's area. They are stored only as hints (section 5.6).
- **Level**: one storey of a building, or part of one, with its own floor
  height (section 13).
- **Cut plane**: the horizontal plane, a set height above a level's floor, at
  which that level's plan is drawn as if sliced through (section 13.4).
- **Reference line**: the straight line from a wall's `start` to its `end`.
  It defines the wall, and the wall's thickness is measured from it (section
  14.1).
- **Separator**: an invisible line that bounds an open-plan room where there
  is no wall, for example between a kitchen and a living area (section 14.6).
- **Host, hosted**: an opening, or an item fixed to a wall, is **hosted** by
  that wall, and moves with it. The wall is its **host**.
- **Tag**: a string on an element, used to group and select elements (section
  6.1).
- **View**: a named set of rules saying which elements are shown and which are
  locked, with an optional area and origin (section 6.2).
- **Sheet**: the drawing itself, independent of levels. A drawing-layer
  element with no level, such as a title or a scale bar, is on the sheet and
  appears on every plan (section 13.3).

## 3. The file

*Drawing layer.*

### 3.1 Encoding

An OFP file is a single JSON object, encoded as UTF-8, as RFC 8259 requires
for JSON exchanged between systems.

Any text in a file, such as a name or a label, may contain any Unicode
character. A renderer that lacks a glyph for a character MUST show a fallback
character in its place rather than drop the text.

The canonical form is this plain JSON file. Assets such as images MAY be
referenced by URL, or carried in a package (section 3.5).

### 3.2 Top-level properties

| Property | Type | Required | Meaning |
|---|---|---|---|
| `openfloorplan` | string | yes | The OFP version the file follows. For this version, `"0.0.1"`. |
| `metadata` | object | no | About the file (section 3.3). |
| `displayUnits` | string | no | The unit the author prefers lengths to be shown in: `"m"`, `"cm"`, `"mm"`, `"ft"`, `"in"` or `"ftIn"` (feet and inches). For display only: storage is always in metres (section 4.1). |
| `views` | array | no | Views (section 6.2). |
| `defaultView` | string | no | The `id` of the view to show when the file is opened (section 6.2). |
| `levels` | array | no | Levels (section 13). |
| `shapes` | array | no | Shapes (section 7). |
| `labels` | array | no | Text labels (section 8). |
| `dimensions` | array | no | Dimensions (section 9). |
| `images` | array | no | Images (section 10). |
| `compasses` | array | no | Compass roses (section 11.1). |
| `scaleBars` | array | no | Scale bars (section 11.2). |
| `walls` | array | no | Walls (section 14). |
| `separators` | array | no | Invisible separators (section 14.6). |
| `openings` | array | no | Doors, windows and doorways (section 15). |
| `rooms` | array | no | Rooms (section 16.1). |
| `areas` | array | no | Areas that are not rooms (section 16.3). |
| `stairs` | array | no | Staircases (section 17.1). |
| `floorOpenings` | array | no | Holes in a floor (section 17.2). |
| `items` | array | no | Furniture, fittings and fixtures (section 18). |
| `extensions` | object | no | File-level extension data (section 12). |

The smallest valid file is:

```json
{ "openfloorplan": "0.0.1" }
```

### 3.3 Metadata

| Property | Type | Meaning |
|---|---|---|
| `name` | string | The drawing's name. |
| `description` | string | A description. |
| `author` | string | Who drew the drawing. |
| `client` | string | Who the drawing is for. |
| `project` | string | The project the drawing belongs to. |
| `revision` | string | The drawing's revision, for example `"B"` or `"3"`. |
| `created` | string | When the drawing was created, as an [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339) date-time. |
| `modified` | string | When the drawing was last changed, as an RFC 3339 date-time. |
| `generator` | object | The software that wrote the file: `tool` (string, its name), `version` (string), and `model` (string, the AI model used, if any). |
| `location` | object | Where the drawing's subject is: `latitude` and `longitude`, in decimal degrees (WGS 84). |
| `northAngle` | number | The direction of geographic north on the drawing, as an angle (section 4.3). Absent means unknown. |

`location` and `northAngle` together describe how the drawing sits in the
real world.

A plan of a home together with its location is sensitive. A writer MUST NOT
add `location` unless the person has chosen to include it. A writer that
copies a file for someone else SHOULD offer to remove it.

How these values are laid out on a printed sheet, as a title block, is
presentation and is not part of this version (section 22).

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
exactly 0.0254 m. `displayUnits` records the unit the author works in, so that
a reader can show the plan the same way.

**Precision.** Readers MUST accept any JSON number. Writers SHOULD round
lengths to 0.0001 m (0.1 mm) and angles to 0.001 degrees, so that files do not
carry floating-point noise such as `2.9999999` or `3.0000001`. The schema does
not enforce this, because a decimal `multipleOf` check suffers the same
floating-point problem; a validator MAY warn about it.

### 4.2 Coordinates

The drawing is a flat plane with x increasing to the right and **y increasing
up** the page.

The format fixes no origin and no bounds. Coordinates may take any value,
positive or negative, and the point (0, 0) has no special meaning. The area of
the drawing that is shown, exported or printed, and the point shown as (0, 0)
on rulers, are presentation: a file states them in a view (section 6.2).
Sheet sizes and other export settings are left to the shared `render`
extension, deferred to a later version (section 12).

A file is **always y up**. A tool that shows y increasing down the page
converts when it reads and writes, and MAY keep that display preference in its
own extension.

### 4.3 Angles

Angles are measured in degrees **clockwise from 12 o'clock**, where 12 o'clock
is the drawing's own positive y direction. So 0 points up the page, 90 points
right, 180 down and 270 left.

This is not a compass bearing. Angles never refer to geographic north. North
is a separate, optional property (`metadata.northAngle`, section 3.3), which
uses the same convention: `"northAngle": 30` means north is 30 degrees
clockwise from the top of the drawing.

A direction at angle θ is the unit vector `[sin θ, cos θ]`. Rotating an
object by θ turns it clockwise by θ about its stated centre.

Readers SHOULD accept any angle and reduce it modulo 360.

### 4.4 Geometry

A **point** is an array of two numbers, `[x, y]`.

A **ring** is an array of at least three points forming a closed outline. The
last point joins the first; the first point MUST NOT be repeated at the end.

A **polygon** is an object with an `outer` ring and an optional `holes` array
of rings. Holes MUST lie inside the outer ring and MUST NOT overlap each other.

```json
{ "outer": [[0, 0], [4, 0], [4, 3], [0, 3]],
  "holes": [[[1, 1], [2, 1], [2, 2], [1, 2]]] }
```

## 5. Common element properties

*Drawing layer.*

Every element, in every element list, MAY carry these properties. Only `id`
is required.

| Property | Type | Meaning |
|---|---|---|
| `id` | string | Identifier, unique within the file (section 5.1). Required. |
| `name` | string | A human-readable name. |
| `level` | string | The `id` of the level the element is on (section 13.3). |
| `tags` | array of strings | Tags, for grouping and selection (section 6.1). |
| `order` | number | Drawing order override (section 6.3). |
| `style` | object | 2D styling (section 5.2). |
| `confidence` | number | Measurement confidence, in metres (section 5.3). |
| `derived` | object | Derived-data hints (section 5.6). |
| `extensions` | object | Extension data (section 12). |

Openings and hosted items may also carry `inheritTags` (section 6.1).

### 5.1 Identifiers

An `id` is a non-empty string. It MUST be unique among all elements, levels
and views in the file. It is otherwise unconstrained: it may contain spaces
and any characters.

Identifiers are keys for machines: other elements refer to them, and tools
often use them in URLs or selectors. Text meant for people goes in `name`,
which every element, level and view may have. For example
`"id": "wall-north", "name": "North wall"`.

Elements refer to each other by `id`. A reference to an `id` that does not
exist is a **dangling reference** (section 20.2).

### 5.2 2D styling

`style` sets how an element is drawn in 2D. All properties are optional. A
reader MAY ignore `style` and draw with its own styling.

| Property | Type | Meaning |
|---|---|---|
| `stroke` | string | Outline colour. |
| `fill` | string | Fill colour. Absent means no fill. For a label, the text colour. |
| `width` | number | The drawn width of the outline, in metres on the drawing. Absent means the renderer's default hairline. |
| `dash` | string | Outline pattern, from the table below. Default `"solid"`. |

A colour is a string of the form `#rrggbb` in hexadecimal, in sRGB, for
example `"#8a6d4b"`.

Each dash pattern is a repeating sequence of lengths: dash, gap, dash, gap and
so on. The lengths are multiples of the line's drawn width (`width`), and the
pattern's period is their sum. Where `width` is absent, the pattern uses the
renderer's default line width.

| `dash` | Pattern |
|---|---|
| `solid` | `[]` (a continuous line) |
| `dotted` | `[1, 2]` |
| `dashed` | `[4, 3]` |
| `longDash` | `[8, 4]` |
| `dashDot` | `[6, 3, 1, 3]` |
| `dashDotDot` | `[6, 3, 1, 3, 1, 3]` |
| `sparseDotted` | `[1, 5]` |
| `longDashShortDash` | `[8, 3, 2, 3]` |

For example, a `dashed` line with `width` 0.01 has dashes 0.04 m long and gaps
0.03 m long.

Richer styling (hatching, fonts, opacity) belongs in a tool's own extension.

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

See section 13.3.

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

## 6. Tags, views and drawing order

*Drawing layer.*

### 6.1 Tags

`tags` is an array of strings. An element may have any number of tags. Tags
group elements, so that they can be selected together, and so that views can
show, hide or lock them together (section 6.2). Tag names are free, and may
contain spaces.

```json
{ "id": "item-7", "type": "sofa", "tags": ["Phase 2", "client choice"] }
```

**Reserved namespaces.** A tag of the form `namespace:value`, where
`namespace` is a reserved namespace, has a meaning defined by this
specification. An element has **at most one value in each reserved
namespace**. This version reserves one namespace, `status`. Later versions may
reserve more.

**Construction status.** The `status:` tags mark an element in a renovation
plan:

| Tag | Meaning |
|---|---|
| `status:existing` | Exists and is kept. |
| `status:new` | To be built or installed. |
| `status:demolish` | Exists and is to be removed. |

An element with no `status:` tag has no stated status. A converter maps
`status:` tags to the status conventions of the target format, such as DXF
layer naming conventions and IFC's element status. Renderers MAY style
elements by status, for example existing in grey, new solid, and demolition
dashed. A converter MUST NOT infer status from colour.

> **Open (D59):** the status values are to be checked against IFC's element
> status list before 0.1.

**Inheritance.** An opening, and an item hosted on a wall, inherit the tags
of their host wall by default. The element's own tags are added to the
inherited ones, except that an element's own value in a reserved namespace
**replaces** the inherited value in that namespace. For example, a door with
`status:new` in a wall tagged `status:existing` has status `new`, and keeps the
wall's other tags.

`inheritTags: false` on an opening or hosted item turns inheritance off: the
element has only its own tags. Default `true`.

An element's **effective tags** are its own tags together with any it
inherits. Views (section 6.2) select by effective tags.

**DXF.** A DXF layer imports as a tag. On DXF export, a converter chooses one
tag per element to use as its DXF layer, for example the first tag, or a tag
the person picks.

### 6.2 Views

A view is a named way of looking at the drawing: which elements are shown,
which are locked, and what area and origin are presented. Views are listed in
the top-level `views` array.

| Property | Type | Required | Meaning |
|---|---|---|---|
| `id` | string | yes | Identifier (section 5.1). |
| `name` | string | no | A human-readable name, for example `"Existing"`. |
| `rules` | array | no | Rules, applied in order (below). |
| `bounds` | polygon | no | The area of the drawing the view shows, exports and prints (section 4.4). A rectangle is a polygon with four points. Absent means the whole drawing. |
| `origin` | point | no | The point shown as (0, 0) on rulers and coordinate read-outs. Absent means the drawing's own (0, 0). Stored coordinates are unchanged. |
| `extensions` | object | no | Extension data (section 12). |

`bounds` and `origin` are in drawing coordinates, after each level's
`offset` has been applied (section 13.2).

**Rules.** Each rule selects elements and applies an effect to them.

| Property | Type | Meaning |
|---|---|---|
| `tag` | string | Selects elements whose effective tags (section 6.1) include this tag. |
| `elementType` | string | Selects elements in this element list: `"walls"`, `"separators"`, `"openings"`, `"rooms"`, `"areas"`, `"stairs"`, `"floorOpenings"`, `"items"`, `"shapes"`, `"labels"`, `"dimensions"`, `"images"`, `"compasses"` or `"scaleBars"`. |
| `itemCategory` | string | Selects items whose type is in this category (section 18.1): `"furniture"`, `"fixture"`, `"appliance"`, `"decor"` or `"other"`. |
| `visible` | boolean | Shows (`true`) or hides (`false`) the selected elements. |
| `lock` | string | Locks the selected elements: `"none"`, `"viewer"` or `"all"` (below). |

The selectors may be combined; an element is selected only if it matches every
selector the rule states. A rule that states no selector selects every
element. A rule MUST state at least one of `visible` and `lock`.

Lock values:

| `lock` | Meaning |
|---|---|
| `none` | Editable in every tool. |
| `viewer` | Fixed in viewing tools, but editable in editors. |
| `all` | Fixed in every tool until it is unlocked. |

**Resolving rules.** Before any rule applies, every element is visible with
lock `"none"`. The rules are then applied in order, and **later rules win**:
for each element, its visibility is set by the last rule that selects it and
states `visible`, and its lock by the last rule that selects it and states
`lock`. The two effects are independent, so a rule that states only `lock`
does not change visibility.

A rule that selects a wall also applies to the openings and items hosted on
it, so hiding walls hides what is in them, however the rule selects. A later
rule may still select a hosted element directly and change it. Selecting by
tag reaches hosted elements through tag inheritance as well (section 6.1).

```json
"views": [
  { "id": "view-existing", "name": "Existing",
    "rules": [ { "tag": "status:new", "visible": false } ] },
  { "id": "view-proposed", "name": "Proposed",
    "rules": [ { "tag": "status:demolish", "visible": false },
               { "tag": "status:existing", "lock": "all" } ] },
  { "id": "view-empty", "name": "Without furniture",
    "rules": [ { "itemCategory": "furniture", "visible": false } ] }
],
"defaultView": "view-proposed"
```

**Default view.** `defaultView` names the view a reader shows when it opens
the file. If the file has no views, or does not name a default view, every
element is shown and nothing is locked.

A reader that does not support views MUST draw every element.

### 6.3 Drawing order

In 2D, elements are drawn in this order, later elements on top:

1. Each element's `order` number, lowest first. An element without `order`
   counts as 0. `order` may be any number, negative included, so an element
   can be put below everything else without renumbering the rest.
2. Where `order` is equal, by category, in this order: images; areas and
   rooms; shapes with a fill; floor openings; stairs; walls, separators and
   openings; items; shapes without a fill; dimensions; compasses and scale
   bars; labels.
3. Where both are equal, earlier in its list first.

`order` is for exceptions, for example a rug drawn under a table. Writers
SHOULD write plain numbers and SHOULD NOT write `order` where the default
gives the right result.

Tags and views have no effect on drawing order.

## 7. Shapes

*Drawing layer.*

Shapes are free drawing: lines, outlines and curves that are not walls or
other building elements. They keep notes, markings and details a tool does not
understand, and let a person draw something no item type matches.

Every shape has a `kind`. The kinds are:

| `kind` | Properties | Meaning |
|---|---|---|
| `polyline` | `points`: at least 2 points | An open line through the points in order. |
| `polygon` | `outer`, optional `holes` (section 4.4) | A closed outline, optionally with holes. |
| `ellipse` | `center`: point; `radiusX`, `radiusY`: numbers; optional `rotation`; optional `startAngle` and `sweep` | An ellipse, or an arc of one (section 7.1). A circle has equal radii. `radiusX` runs along the x axis before rotation. |
| `curve` | `points`: at least 2 curve points; optional `closed` (default `false`) | A smooth curve (section 7.2). |

A shape's outline is drawn with its `style.stroke`. A closed shape (polygon,
whole ellipse, closed curve) is filled with `style.fill` if present.

```json
{ "id": "path-1", "kind": "polyline", "points": [[0, 0], [2, 0.5], [4, 0.5]],
  "style": { "stroke": "#7f7f7f", "dash": "dashed" } }
```

### 7.1 Ellipses and arcs

An ellipse with `startAngle` and `sweep` is an **open arc** of that ellipse:
it runs from `startAngle`, turning clockwise by `sweep` degrees (negative for
anticlockwise). Angles follow section 4.3, measured about the centre in the
ellipse's own frame, before `rotation` is applied. The point at angle θ is
`center + [radiusX × sin θ, radiusY × cos θ]`, then rotated by `rotation`
about the centre. When `radiusX` equals `radiusY` the arc is circular, and θ
is the true direction from the centre.

`startAngle` and `sweep` MUST appear together. An arc is open, so it is not
filled. Without them, the shape is the whole ellipse.

```json
{ "id": "gate-swing", "kind": "ellipse", "center": [6.5, -2.4],
  "radiusX": 0.9, "radiusY": 0.9, "startAngle": 270, "sweep": 90 }
```

### 7.2 Curves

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
PDF, SVG (except elliptical arcs, which map to section 7.1) and DXF cubic
splines convert without loss.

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
| `follows` | string | `"position"` (default): the label moves with the element and keeps its own rotation. `"positionAndRotation"`: the label also turns with the element. |

With `"position"`, the offset does not turn when the element rotates. With
`"positionAndRotation"`, the offset and the label's `rotation` both turn with
the element, as measured from the element's rotation of 0.

An element's **centre** is: for an item, its position; for an opening, the
centre of its span on the wall's reference line; for a wall or separator, the
midpoint of its reference line; for a room, its `point`; for a compass or
scale bar, its `position`; for a shape, area, image or floor opening, the
centre of its bounding box.

A writer SHOULD store the label's resolved position as `derived.position`, so
a reader that does not support attachment can still place it.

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

`of` measures the length of a wall or separator (an invisible room boundary,
section 14.6):

| Property | Type | Meaning |
|---|---|---|
| `element` | string | The `id` of a wall or separator. Required. |
| `edge` | string | Which line to measure: `"reference"` (default), `"left"` or `"right"` face. Separators have only `"reference"`. |

For an attached dimension, `from` and `to` are the start and end of the
measured edge. A writer SHOULD store them as `derived.from` and `derived.to`.

Dimensions in this version are only these explicit ones. Some tools also show
contextual measurements computed from geometry, such as the intervals between
elements along a wall or the gaps between items. Those are display settings
on the elements they measure, and in this version they go in the tool's own
extension. Dimension chains are deferred (section 22).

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

## 11. Compasses and scale bars

*Drawing layer.*

Compass roses and scale bars are symbols placed on the drawing. Each has its
own list, `compasses` and `scaleBars`. Like any element, they may name a
`level` (section 13.3) and carry `style` and `tags`.

### 11.1 Compass roses

A compass rose shows which way north is.

| Property | Type | Required | Meaning |
|---|---|---|---|
| `position` | point | yes | The centre of the compass rose. |
| `size` | number | yes | Its diameter, in metres on the drawing. |

A compass rose has no direction of its own: it points to
`metadata.northAngle` (section 3.3), so it cannot disagree with it. If
`northAngle` is absent, a reader draws the compass rose pointing to 12
o'clock, and SHOULD indicate that north is unknown.

```json
{ "id": "compass-1", "position": [7.5, 2.5], "size": 0.8 }
```

### 11.2 Scale bars

A scale bar is a bar of known length, divided into equal parts and labelled,
drawn horizontally (along the x axis).

| Property | Type | Required | Meaning |
|---|---|---|---|
| `position` | point | yes | The centre of the bar. |
| `length` | number | yes | The bar's length, in metres. |
| `divisions` | integer | no | The number of equal parts the bar is divided into, 1 or more. Default 4. |
| `units` | string | no | The unit its labels are shown in, with the same values as `displayUnits` (section 3.2). Default: the file's `displayUnits`, or the reader's choice if that is absent. |

```json
{ "id": "scale-1", "position": [1.5, -4.0], "length": 2, "divisions": 4 }
```

## 12. Extensions

*Drawing layer.*

An `extensions` object MAY appear at the top level and on any element, level
or view. Its keys are **namespaces**; each value is an object whose contents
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

## 13. Levels

*Floor plan layer.*

### 13.1 Level properties

A level is one storey, or part of one: a ground floor, a mezzanine, a split
level.

| Property | Type | Default | Meaning |
|---|---|---|---|
| `id` | string | | Required. |
| `name` | string | | For example `"Ground floor"`. |
| `elevation` | number | 0 | Height of the level's floor above the drawing's datum, in metres, for 3D. |
| `height` | number | 2.4 | The default height of walls on this level, floor to ceiling, in metres. |
| `cutHeight` | number | 1.2 | Height of the level's cut plane above its floor, in metres (section 13.4). |
| `offset` | point | `[0, 0]` | Where the level's origin is placed on the 2D drawing (section 13.2). |
| `footprint` | ring | | The outer edge of the level's floor, in the level's coordinates (section 13.4). A ring, so it has no holes: a hole in a floor is always a floor opening (section 17.2). Absent means the level covers the whole drawing. |
| `extensions` | object | | Extension data. |

`height` is floor to ceiling. The floor-to-floor height follows from the next
level's `elevation`, so it is not stored.

Levels are a flat list. They do not contain elements; elements name their
level.

**Levels are ordered by elevation.** There is no separate ordering field, and
no level numbers. A mezzanine or split level is a level whose elevation lies
between two others. How a tool numbers or names levels for display (for
example "Level 1", or counting from the ground floor) is its own choice.

A level that covers only part of the building, such as a mezzanine at one end,
gives a `footprint`:

```json
{ "id": "mezzanine", "name": "Mezzanine", "elevation": 2.7, "height": 2.2,
  "footprint": [[0, 0], [3, 0], [3, 6], [0, 6]] }
```

### 13.2 Coordinates on a level

The coordinates of an element on a level are measured from the level's own
origin. Every level's origin is at the same place in the building, so a point
`[x, y]` on one level lies directly above or below `[x, y]` on any other.

To place a level on the 2D drawing, a reader adds the level's `offset`. This
lets a writer lay out several levels side by side on one sheet while keeping
each level's walls aligned with the walls above and below. The result is the
level's position in **drawing coordinates**.

### 13.3 Which elements carry a level

- If the file has no levels, no element has a `level`. Everything is on one
  implied level with elevation 0, height 2.4 and cut height 1.2.
- If the file has levels, a **floor plan element** (wall, separator, room,
  area, floor opening, item) MAY name its level. One that omits `level` is on
  the file's first level, the first in the `levels` list.
- A **drawing-layer element** (shape, label, dimension, image, compass, scale
  bar) MAY name a level, and is then drawn on that level's plan, in that
  level's coordinates. One that omits `level` is on the **sheet**: it is drawn
  on every plan, in drawing coordinates, with no level offset. Titles, north
  arrows, scale bars and notes usually sit on the sheet.
- An opening, and an item hosted on a wall, take their level from their wall
  and MUST NOT carry `level`: a second value could contradict the wall's.
- A staircase names its levels with `from` and `to` instead (section 17.1),
  and MUST NOT carry `level`.

### 13.4 What a level's plan shows

Each level has a **cut plane**: a horizontal plane `cutHeight` above the
level's floor, at which its plan is drawn as if sliced through.

- **Walls, separators and the openings in them** appear on a level's plan if
  their vertical extent crosses that level's cut plane: if the bottom is at or
  below the cut plane and the top is above it. A wall's vertical extent runs
  from its level's elevation up by its height. A wall may be taller than its
  level's height, for example in a double-height room, so one wall can appear
  on the plans of several levels. A separator has no height of its own, so its
  extent is that of a wall of its level's `height`. An opening appears on
  every plan its wall appears on.
- **Every other floor plan element** (items, rooms, areas, stairs, floor
  openings) appears only on the plan of the level it is on, whatever its
  height. Drawing-layer elements appear on their level's plan, or on every
  plan if they are on the sheet (section 13.3).
- If a level has a `footprint`, its plan shows only what lies within the
  footprint. This applies to the cut-plane rule too: a wall that crosses the
  cut plane but lies outside the footprint is not shown.

A wall from another level is drawn at its own coordinates, which are the same
on every level (section 13.2), placed on the drawing with the offset of the
level being shown.

A window in a double-height room, or on a stair landing, is an opening in a
tall wall with a high sill. It is shown on whichever plans the cut-plane rule
selects for its wall.

Renderers MAY style elements that lie above the cut plane differently, for
example wall cabinets drawn dashed, as they choose.

**Derived hint.** A writer SHOULD store the levels whose plans show a wall or
separator as `derived.levels`, an array of level `id`s. The rules on derived
data apply (section 5.6): readers MAY use it, and a writer MUST recompute it
when levels, heights, cut heights or footprints change. A minimal reader can
draw a level's plan from the elements that are on that level, plus the walls
and separators whose `derived.levels` include it, with their openings.

## 14. Walls and separators

*Floor plan layer.*

### 14.1 The reference line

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

### 14.2 Wall properties

| Property | Type | Required | Meaning |
|---|---|---|---|
| `start`, `end` | point | yes | The reference line. They MUST differ. |
| `leftWidth`, `rightWidth` | number | yes | Widths either side of the reference line, in metres, 0 or more. |
| `height` | number | no | Wall height, in metres. Default: the level's `height`. |
| `construction` | string | no | `"solid"` (default) or `"open"` (section 14.3). |
| `material` | object | no | What the wall is made of (section 19). |
| `leftFinish`, `rightFinish` | object | no | The finish on each face (section 19). |
| `connections` | array | no | Joins to other walls (section 14.5). |

A wall's base is at its level's elevation. In v0.0.1 a wall's top is level:
one height for its whole length.

Derived key: `levels` (section 13.4).

### 14.3 Solid and open walls

An **open** wall is a railing, balustrade or banister: it bounds a space but
can be seen through. Its `material` says what it is made of (for example
glass for a glass balustrade). A low wall is a wall with a lower `height`. A
glass wall is a solid wall whose material is glass.

Open walls can host openings (a gate in railings) and items, like any wall.

### 14.4 Rooms and walls

Every wall and separator bounds rooms (section 16.1). Whether a wall is
internal or external is not stored: a wall is external when one of its sides
faces no room.

### 14.5 Connections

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

### 14.6 Invisible separators

A separator marks the boundary of a room where there is no wall, for example
between the kitchen and living areas of an open-plan room. It is drawn, if at
all, as a light dashed line, and is not built in 3D.

| Property | Type | Required | Meaning |
|---|---|---|---|
| `start`, `end` | point | yes | The line. They MUST differ. |
| `connections` | array | no | As for walls. |

A separator has no thickness, height or material, and hosts nothing.

Derived key: `levels` (section 13.4).

## 15. Openings

*Floor plan layer.*

An opening is a door, window or doorway in a wall. Openings are kept in their
own list and name their wall. An opening takes its level from its wall
(section 13.3) and inherits its wall's tags (section 6.1).

### 15.1 Position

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
| `inheritTags` | boolean | no | Whether the opening inherits its wall's tags (section 6.1). Default `true`. |

Measuring to the centre avoids the question of which edge is meant. Measuring
from a wall end, rather than as a fraction of the wall, keeps an opening at a
fixed distance from a corner when the wall is resized, as builders dimension
it.

An opening SHOULD lie within its wall: `position - width / 2 >= 0` and
`position + width / 2 <=` the wall's length.

### 15.2 Outline

| Property | Type | Meaning |
|---|---|---|
| `shape` | string | `"rectangle"` (default) or `"arched"`. |
| `archRise` | number | For `"arched"`: the height of the arch above its springing line, in metres. Default `width / 2` (a semicircle). Included in `height`. |

### 15.3 Operation and leaves

| Property | Type | Default | Meaning |
|---|---|---|---|
| `operation` | string | see below | How the leaf moves. |
| `leaves` | integer | 1 | For a door or gate, the number of leaves. For a window, the number of equal-width panes it is divided into (below). |
| `glazed` | boolean | `false` | Whether a door's leaves are glazed. |
| `leafConstruction` | string | `"solid"` for doors, `"open"` for gates | `"solid"` or `"open"` (bars or railings you can see through), so a gate in railings draws as railings. Doors and gates only. |
| `hingeEnd` | string | `"start"` | Which wall end the leaf is hinged on, slides towards, or folds towards when opening. |
| `swingSide` | string | `"left"` | Which side of the wall the leaf opens into (swing, folding), or is on (sliding, pocket, vertical sliding). For a window, the side it opens towards. |
| `openAngle` | number | 0 | For `"swing"`: how far the leaf is open, in degrees from closed. |
| `openFraction` | number | 0 | For every other operation: how far open, from 0 (closed) to 1 (fully open). |

**Window panes.** A window is divided across its width into `leaves`
panes of equal width, separated by mullions or uprights. Its `operation`
applies to every pane. Windows with panes of unequal width, or with panes that
open in different ways, are deferred (section 22).

`glazed` is a simple yes or no that any reader can draw. Glazing patterns,
such as half-glazed doors, glazed panels and sidelights, belong to the
opening-detail extension deferred to a later version (section 22).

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

### 15.4 Finishes

| Property | Type | Meaning |
|---|---|---|
| `finish` | object | The finish of the leaves and frame (section 19). |
| `revealFinish` | object | The finish of the reveals: the head and jambs of the hole in the wall around the opening (section 19). |

A sill is a trim, like skirting and architraves, and is deferred with them
(section 22).

### 15.5 Example

```json
{ "id": "door-1", "wall": "w1", "kind": "door", "anchor": "start",
  "position": 0.6, "width": 0.9, "operation": "swing",
  "hingeEnd": "start", "swingSide": "left", "openAngle": 90 }
```

## 16. Rooms and areas

*Floor plan layer.*

### 16.1 Rooms

A room is a space entirely enclosed by walls and separators on one level. Its
outline is not stored as source data: it is found from the walls and
separators around a point inside it.

| Property | Type | Required | Meaning |
|---|---|---|---|
| `point` | point | yes | A point inside the room. Also where its label is drawn. |
| `name` | string | no | The room's name, always shown, for example `"Kitchen"` or `"Ana's room"`. |
| `use` | string | no | What the room is for, from the list below. |
| `floorFinish` | object | no | The floor finish (section 19). |

The room's outline follows the faces of the walls around it (the inner faces,
as seen from the room) and the lines of separators.

Derived keys: `polygon` (the outline, a polygon) and `area` (its area, in
square metres, measured to the wall faces). Areas can be measured in several
ways: to the inner wall faces (net internal), to the outer faces (gross
external), or by a standard such as ANSI Z765. A reader that shows an area it
computed itself SHOULD say which, for example "12.4 m² (internal)".

A room whose point is not enclosed is an error that a reader repairs (section
20.2).

### 16.2 Room uses

`name` is free text. `use` lets any tool act on the room without
understanding its name, in any language: a schedule counting bedrooms, an
estimator pricing a bathroom. A tool with its own list maps onto this one,
and uses `"other"` for anything that does not fit.

`bedroom`, `living`, `dining`, `kitchen`, `bathroom`, `toilet`, `utility`,
`hall`, `landing`, `study`, `storage`, `garage`, `conservatory`, `other`.

### 16.3 Areas

An area is a space that is not a room, such as a terrace, a patio or a
garden bed. Unlike a room, it is defined by its own outline, which may or may
not follow walls.

| Property | Type | Required | Meaning |
|---|---|---|---|
| `polygon` | polygon | yes | The outline (section 4.4). |
| `floorFinish` | object | no | The surface finish (section 19). |

Derived key: `area`.

## 17. Stairs and floor openings

*Floor plan layer.*

### 17.1 Staircases

A staircase is one object, however many flights and turns it has.

| Property | Type | Required | Meaning |
|---|---|---|---|
| `from` | string or object | no | Where the staircase starts: the `id` of a level, or a landing of another staircase (below). Default: the file's first level. |
| `to` | string | no | The `id` of the level it arrives at. |
| `rise` | number | no | The total rise, in metres, for when the levels cannot give it (below). |
| `baseHeight` | number | no | The height of the bottom of the staircase above its `from` level's floor, in metres. Default 0. |
| `start` | point | yes | The centre of the bottom edge of the first segment, in level coordinates (section 13.2). |
| `direction` | number | yes | The direction of travel up the first segment (section 4.3). |
| `width` | number | yes | The width of the stair, in metres: the default for segments that do not state their own. |
| `segments` | array | yes | The parts of the stair, bottom to top (below). |

**Heights.** The staircase starts at its **starting height**: the `from`
level's elevation plus `baseHeight`, or, if `from` is a landing, that
landing's height (and `baseHeight` does not apply). Its total rise is:

- if `to` is given, the `to` level's elevation minus the starting height;
- otherwise `rise`, if given;
- otherwise unknown, and a 3D reader chooses one.

If both `to` and `rise` are given, readers use `to`; a writer SHOULD give only
one. `rise` is for files where the levels cannot give the rise, for example a
file with no levels, or a short flight between two parts of one level.

The total rise is shared equally between all risers. The height of a landing
is the starting height plus the rise of all the risers before it.

**Starting on a landing.** `from` may instead be an object naming a landing of
another staircase:

| Property | Type | Meaning |
|---|---|---|
| `stair` | string | The `id` of the other staircase. Required. |
| `segment` | integer | The index of the landing in that staircase's `segments`, counting from 0. Required. |

The named segment MUST exist and MUST be a landing, and staircases MUST NOT
start on landings in a loop. This is how a branching staircase is written: an
imperial staircase, with a central flight up to a half-landing and a flight
from each side of it to the floor above, is three staircases, the two upper
ones starting on the landing of the first.

```json
{ "id": "stair-left", "from": { "stair": "stair-main", "segment": 1 }, "to": "first",
  "start": [2.0, 4.1], "direction": 270, "width": 1.0,
  "segments": [ { "type": "flight", "risers": 8, "length": 2.0 } ] }
```

One staircase with several segments is the preferred way to write a stair.
Separate single-flight staircases joined by landings are also allowed, and are
how a tool whose stair objects are single flights converts its stairs without
loss.

A staircase is on its `from` level (section 13.4); one that starts on a
landing is on the level of the staircase that landing belongs to.

**Segments.** Each segment has a `type`, and MAY have a `width`, in metres;
a segment without one takes the staircase's `width`.

| `type` | Properties | Meaning |
|---|---|---|
| `flight` | `risers` (integer, 1 or more); `length` (number) | A straight flight, `length` metres long on plan. |
| `landing` | `turn`: `"none"` (default), `"left"` or `"right"`; `length` (number, for `"none"`) | A flat landing. A turning landing is a square of side equal to its width and turns the direction of travel 90 degrees. A half-turn is two turning landings in a row. |
| `winder` | `turn`: `"left"` or `"right"`; `risers` (integer, 1 or more) | A turn of 90 degrees made with tapered steps, within a square of side equal to its width. |

The handedness of the stair follows from its turns.

```json
{ "id": "stair-1", "from": "ground", "to": "first",
  "start": [0.45, 0.2], "direction": 0, "width": 0.9,
  "segments": [ { "type": "flight", "risers": 14, "length": 3.25 } ] }
```

### 17.2 Floor openings

A floor opening is a hole in a floor: for a staircase, a trapdoor, or a
double-height space. Every hole in a floor is written this way; a level's
`footprint` gives only the floor's outer edge (section 13.1). It is a separate element, so it can be larger or smaller
than the stair below it, or exist with no stair at all.

| Property | Type | Required | Meaning |
|---|---|---|---|
| `polygon` | polygon | yes | The hole's outline, on its level. |
| `stair` | string | no | The `id` of the staircase it is for. |

A floor opening is on the level whose floor it cuts (for a stair, the upper
level).

## 18. Items

*Floor plan layer.*

An item is furniture, a fitting or a fixture: a bed, a kitchen cabinet, a
radiator.

### 18.1 Identity

| Property | Type | Required | Meaning |
|---|---|---|---|
| `type` | string | yes | A generic type from the table below. |
| `vendor` | string | no | The vendor of a specific product, for example a tool's or a manufacturer's name. |
| `catalogId` | string | no | The vendor's identifier for the product. |

Every reader understands `type`. A reader that knows the vendor can use
`catalogId` to show the exact product; one that does not draws a labelled
rectangle of the item's size.

Each item type belongs to a **category**, so that a view can select, for
example, all furniture (section 6.2) without every item being tagged.

| Category | Item types |
|---|---|
| `furniture` | `armchair`, `barStool`, `bed`, `bedsideTable`, `bookcase`, `chestOfDrawers`, `coffeeTable`, `cotBed`, `cupboard`, `desk`, `deskChair`, `diningChair`, `diningTable`, `doubleBed`, `filingCabinet`, `floorLamp`, `gardenTable`, `kingBed`, `ottoman`, `shelves`, `sideTable`, `sideboard`, `singleBed`, `sofa`, `tvUnit`, `twoSeatSofa`, `uprightPiano`, `wardrobe` |
| `fixture` | `basin`, `bath`, `kitchenCabinet`, `kitchenIsland`, `kitchenSink`, `radiator`, `shower`, `showerTray`, `toilet`, `wallCabinet`, `wallShelf` |
| `appliance` | `dishwasher`, `extractorHood`, `fridge`, `fridgeFreezer`, `oven`, `rangeCooker`, `stovetop`, `tumbleDryer`, `tv`, `tvStand`, `washingMachine` |
| `decor` | `mirror`, `picture`, `plant`, `rug` |
| `other` | `other` |

Fixtures are fitted to the building: sanitary ware, built-in kitchen units,
radiators. Appliances are powered equipment. Decor is pictures, mirrors,
plants, rugs and the like.

`tv` is a wall-mounted television; `tvStand` a television on a stand.
`shelves` is a free-standing shelving unit; `wallShelf` a shelf fixed to a
wall. `other` is for anything that fits no type; give it a `name`.

### 18.2 Geometry

| Property | Type | Required | Meaning |
|---|---|---|---|
| `position` | point | see below | The centre of the item on plan. |
| `width` | number | yes | Size across, in metres. |
| `depth` | number | yes | Size front to back, in metres. |
| `height` | number | no | Height, in metres. Absent means the reader chooses one for the type. |
| `elevation` | number | no | Height of the item's base above the level's floor. Default 0. |
| `rotation` | number | no | Angle (section 4.3) about the centre. Default 0. |
| `mirror` | boolean | no | Whether the item is mirrored left to right, for asymmetric items such as a corner sofa. Default `false`. |
| `finish` | object | no | The item's material and colour (section 19). |

At `rotation` 0, the item's width runs along the x axis, its back faces 12
o'clock and its front faces 6 o'clock. `mirror` reflects the item across the
line from its back to its front, through its centre, before rotation.

`width` and `depth` are required even when an item has a `catalogId` that
fixes its size. A reader that does not know the vendor's catalogue must still
draw the item at the right size. A reader that does know it MAY use the
catalogue's sizes.

### 18.3 Items hosted on walls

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
`elevation`, as for any item. It takes its level from its wall and MUST NOT
carry `level` (section 13.3). It inherits its wall's tags unless it has
`inheritTags: false` (section 6.1).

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

## 19. Materials

*Floor plan layer.*

A **finish** object names a material and, optionally, a colour:

| Property | Type | Meaning |
|---|---|---|
| `material` | string | A material name from the list below. |
| `color` | string | A colour (section 5.2). |

At least one of the two MUST be present. Finishes appear as a wall's
`material`, `leftFinish` and `rightFinish`; an opening's `finish` and
`revealFinish`; a room's or area's `floorFinish`; and an item's `finish`.

A material name says what family of surface it is, by how it looks; the colour
says what colour it is. So white plaster and white paint on plaster are both
`plaster` with a white colour. Names are visual families, not products: a
product such as laminate, vinyl or LVT takes the name of the family it looks
like, such as `wood`, `tile` or `stone`.

Material names:

`brick`, `stone`, `concrete`, `plaster`, `wood`, `tile`, `carpet`, `glass`,
`metal`, `other`.

The spec says what each material name means, not how it looks. Each reader
supplies its own appearance for each name. A finish's `color` **tints** that
appearance: it multiplies it, as glTF's base colour factor multiplies a
texture. So white (`#ffffff`) leaves the reader's appearance unchanged. A
finish with a colour and no material is a plain surface of that colour. A
reader that does not know a name treats it as `other`, using the colour if
there is one.

```json
"leftFinish": { "material": "tile", "color": "#e8e4dc" }
```

> **Open (D58):** the contents of the material list.

A finer description of a material (substance such as oak, pattern such as
herringbone, product type, unit size, joints) is deferred to a later
extension. A name valid in this version will stay valid when that detail
arrives.

## 20. Reading and writing

### 20.1 Writers

A writer:

- MUST write a file that is valid against the JSON Schema for its version;
- MUST give every element, level and view a unique `id`, and MUST NOT write
  dangling references;
- MUST follow the rules on derived data (section 5.6) and on extensions
  (section 12);
- SHOULD give exactly equal coordinates where walls meet;
- SHOULD round lengths and angles as section 4.1 describes;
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
| A tag in a reserved namespace with a value the reader does not know | Ignore the tag. |
| An element with more than one tag in the same reserved namespace | Keep the first of them; ignore the others. |
| Two elements, levels or views with the same `id` | Keep the first under its `id`; give each later one a new `id`. References resolve to the first. |
| An opening or hosted item whose wall is missing | Drop it. A hosted item MAY instead be placed at `derived.position`. |
| A staircase whose `from` names a missing staircase, a segment that does not exist or is not a landing, or starts a loop of landings | Treat its `from` as absent. |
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
  dimensions, images, compasses and scale bars;
- place each level using its `offset`, show on each level's plan what section
  13.4 says it shows, and let the person choose which levels to show;
- apply the visibility rules of the view it shows (section 6.2), starting
  with the default view.

It MAY ignore heights, elevations, materials and finishes, except as section
13.4 needs them.

### 21.2 3D reader

A 3D reader builds a simple 3D view. It MUST:

- place each level at its elevation;
- build walls to their heights, cutting openings at their sill heights and
  heights;
- build items, at least as boxes, at their elevations;
- build stairs from their segments, levels and rises, and cut floor openings;
- give walls, openings, floors and items an appearance for their material
  names, or a plain one.

### 21.3 Full

A full implementation is both a 2D reader and a 3D reader, writes OFP, and
preserves extension data as section 12 requires.

## 22. Not in this version

Deferred to a later version, or left to extensions:

- curved walls;
- sloped or stepped wall tops (wall height readings along a wall);
- ceilings, including ceiling forms, and skylights;
- circular opening outlines;
- window subdivision with unequal or mixed panes (in the `openingDetail`
  extension);
- 3D extrusions and forms for shapes;
- shared extensions: `render` (2D and 3D rendering, cameras, time of day,
  sheet sizes and export preferences), `finishes` (skirting, dado rails,
  cornices, coping), `openingDetail` (linings, frames, architraves, sills,
  glazing bars, glazing patterns) and `symbols` (electrical, plumbing and
  other symbols);
- title block layout (in the `render` extension);
- dimension chains, and contextual measurements computed from geometry;
- material detail (substance, pattern, product type, unit size, joints);
- patterned finishes such as wallpaper, and texture images with real-world
  tile sizes (with the glTF material model);
- glTF-based material definitions for unusual materials;
- a published format for vendor item catalogues;
- chained hosting (an item hosted on another item);
- spiral staircases;
- per-face reveal finishes;
- a design brief (requirements rather than geometry);
- trims: skirting, architraves, dado rails, picture rails and sills.
