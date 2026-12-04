# Performance

**What this is.** What the elements cost in requests, rendering and bundle size, and how to keep pages fast.
**When to use it.** Pages with many elements or much traffic.

Quick example, one request instead of three:

```html
<!-- three elements, three requests -->
<exp-node node-id="868"><template><h1 data-exp-field="name"></h1></template></exp-node>
<exp-node node-id="868" fields="owner { name }"><template><p data-exp-field="owner.name"></p></template></exp-node>
<!-- one element, one request -->
<exp-node node-id="868" fields="owner { name }"><template><h1 data-exp-field="name"></h1><p data-exp-field="owner.name"></p></template></exp-node>
```

## Requests

| Action | Requests |
|---|---|
| an `<exp-node>` connected | 1 |
| several attributes changed together | 1 |
| an attribute set to its current value | 0 |
| `reload()` | 1 |
| moved in the DOM | 1 (the old one is aborted) |
| `<exp-richtext>`, `<exp-image>` | 0: they render what you give them |

Each request is an ad-hoc query: the server answers it uncached (about 50 ms on a typical installation; persisted
queries would be ~1 ms, but `<exp-node>` does not use them). Anonymous visitors share `RateLimitAnonymous` (120 per
minute per IP address).

## Keeping it fast

1. One `<exp-node>` per node, with all the `fields` the page needs.
2. Ask only for fields you show; small image alias lists.
3. For high-traffic pages, render on a server and cache the HTML ([rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md)).
4. Define the elements once, early; elements upgrade in place without layout work beyond their content.
5. `<exp-image>` uses `loading="lazy"` and `decoding="async"`; set `loading="eager"` for the image above the fold.

## Rendering

- `<exp-node>` clones one template per answer and writes `textContent`: cheap.
- `<exp-richtext>` parses XML and sets `innerHTML` on every change; parse once and set `document` when the same text
  is shown in several places.
- `<exp-image>` re-renders on every observed attribute change; set attributes before `image` when you build an element
  in script.

## Bundle size

The module is small; its peers (`client`, `query`, `richtext`) are the bulk. All are ESM and tree-shakable.
