# FAQ

**What this is.** Short answers to common questions about `@exponentialcms/web-components`. **When to use it.**
Before opening an issue.

Quick example: *Can I use it in React, Vue or Svelte?* Yes; they render custom elements like any element:

```html
<exp-node url-alias="about"><template><h1 data-exp-field="name"></h1></template></exp-node>
```

**Do I need a framework?** No. That is the point of this package.

**Why does a template write only text?** So that a value from the CMS can never inject markup. Use `exp-load` for
links and the other two elements for rich text and images.

**Can I use my own element names?** Yes: `prefix`. `prefix: 'shop'` gives `<shop-node>` and so on.

**Can two sites share a page?** Yes, one prefix per client.

**Does it cache?** No. See [caching.md](caching.md).

**Can I put an API key in the client?** Only a public read key, or a visitor's own token. Never a personal key.

**Why is `exp-load` fired when nothing was found?** Missing is not a failure: `node` is `null` and `data-state` is
`missing`.

**Does it work with server rendering?** Yes, with a DOM library such as linkedom, and the browser takes the server's
result over without a second request or copy. See [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md).

**Does it support declarative shadow DOM?** Yes: pass `declarativeShadowDom: true` on the server, and `<exp-richtext shadow>` writes a `<template shadowrootmode="open">`.

**What happens with malformed rich text?** Nothing is rendered, `data-state` becomes `error`, and `exp-error` carries
the `XmlParseError` ([richtext.md](richtext.md#broken-input)).

**Which licence?** `(GPL-2.0-or-later OR LGPL-2.1-or-later OR MIT)`, at your choice.
