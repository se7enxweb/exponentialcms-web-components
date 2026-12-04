# 08: Rendering on a server

**Shows:** the elements in a server-side DOM (linkedom): one DOM per request, waiting for `<exp-node>`, and the
filled HTML as a string. Also how `exp-node`, `exp-richtext` and `exp-image` work together.

```bash
npm run build && npm run examples -- 08
```

**Hydration.** After each load `<exp-node>` puts its copy between `<!--exp-rendered-->` comments and writes
`data-exp-key`, `data-exp-node` and `data-exp-cache-tags`. When the browser defines the elements again on that HTML,
the element takes the server's result over: no request, no second copy, `node` and `cacheTags` filled, and an
`exp-load` with `hydrated: true`. It asks the site again only when its attributes differ from those the server
rendered for, or when you call `reload()`.

**Declarative shadow DOM.** With `declarativeShadowDom: true` in `defineExponentialElements()` (server side),
`<exp-richtext shadow>` writes a `<template shadowrootmode="open">` child, which the browser turns into the shadow
root while parsing; the element then keeps rendering into that root. See
[docs/rendering-ssr-ssg-edge.md](../../docs/rendering-ssr-ssg-edge.md).
