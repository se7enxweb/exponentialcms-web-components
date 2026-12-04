# Styling

**What this is.** How to style the three elements: their display, `data-state`, the rendered templates, rich text in
the light DOM and in a shadow root, and images. **When to use it.** Making the elements look like your site.

Quick example:

```css
exp-node, exp-richtext, exp-image { display: block; }
exp-node[data-state="loading"] { opacity: .5; transition: opacity .2s; }
exp-image:empty { aspect-ratio: 3 / 2; background: #eee; }
```

## Defaults

Custom elements are `display: inline` until you say otherwise. Set `display: block` (or `contents`) for the ones that
hold blocks.

## States of `<exp-node>`

| Selector | Matches |
|---|---|
| `exp-node:not([data-state])` | before the first request (also: elements not defined yet) |
| `exp-node[data-state="loading"]` | a request on its way |
| `exp-node[data-state="loaded"]` | a node is shown |
| `exp-node[data-state="missing"]` | no node, or not readable |
| `exp-node[data-state="error"]` | a failure |
| `exp-node:not(:defined)` | the elements are not defined yet (the module did not load) |

## Templates

The rendered copy is ordinary light DOM: your page's CSS styles it. The `<template>` itself is never displayed.

## Rich text

In the light DOM, page CSS applies (`exp-richtext p { ... }`). In a shadow root it does not: add a stylesheet into the
root yourself after the element rendered, or use CSS custom properties, which do inherit into shadow roots:

```css
exp-richtext { --text-color: #222; color: var(--text-color); }
```

## Images

```css
exp-image img { max-width: 100%; height: auto; }
```

`width` and `height` on the `<img>` let the browser reserve space before the image loads.

## Prefixes

With `prefix: 'shop'` the selectors are `shop-node`, `shop-richtext`, `shop-image`.
