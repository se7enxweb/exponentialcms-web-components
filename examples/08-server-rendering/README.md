# 08: Rendering on a server

**Shows:** the elements in a server-side DOM (linkedom): one DOM per request, waiting for `<exp-node>`, and the
filled HTML as a string. Also how `exp-node`, `exp-richtext` and `exp-image` work together.

```bash
npm run build && npm run examples -- 08
```

The package has no declarative shadow DOM output: the HTML string holds the light-DOM result only. Use `shadow` on
`<exp-richtext>` only in the browser.

**Hydration is not supported.** The filled copy is appended next to the `<template>`, which stays in the page. If
the browser defines the elements again, `<exp-node>` loads again and appends a **second** copy: it does not know the
server's. Either send the server's HTML to pages that do not load the module, or remove the server's copy (everything
after the `<template>`) before calling `defineExponentialElements()`. See [docs/rendering-ssr-ssg-edge.md](../../docs/rendering-ssr-ssg-edge.md).
