# Server rendering, static builds and the edge

**What this is.** Where the elements can run besides the browser, what the output looks like there, and how the
browser takes a server's result over (hydration). **When to use it.** Rendering pages with the elements ahead of time or per request.

Quick example (Node, with linkedom):

```ts
import { parseHTML } from 'linkedom';
import { createClient } from '@exponentialcms/client';
import { defineExponentialElements, type WindowLike } from '@exponentialcms/web-components';

const { window, document } = parseHTML('<!doctype html><html><body><exp-node url-alias="about"><template><h1 data-exp-field="name"></h1></template></exp-node></body></html>');
// listen first: the element loads as soon as the elements are defined
document.querySelector('exp-node')?.addEventListener('exp-load', () => console.log(document.toString()));
defineExponentialElements({ client: createClient({ url: 'https://www.example.com' }), window: window as unknown as WindowLike });
```

## Where it runs

| Place | Works | Notes |
|---|---|---|
| browser | yes | the main use |
| Node with linkedom | yes (tested) | one DOM per request; wait for `exp-load`/`exp-error` before serializing |
| Node with happy-dom | expected | any DOM with custom elements, templates and `queueMicrotask` |
| edge runtimes (Workers) | only with a DOM library that runs there | the module itself uses no Node API |
| static builds | yes, as server rendering at build time | |

## What the HTML contains

- `<exp-node>`: the `<template>` (unchanged), then the filled copy between `<!--exp-rendered-->` and
  `<!--/exp-rendered-->`, and the attributes `data-state`, `data-exp-key` (the attributes the result was loaded for),
  `data-exp-node` (the node as JSON) and `data-exp-cache-tags` (its cache tags as JSON).
- `<exp-richtext>`: the HTML of `toHtml()` in the light DOM. With `shadow`, pass `declarativeShadowDom: true` to
  `defineExponentialElements()` on the server: the content is then written as a `<template shadowrootmode="open">`
  child (declarative shadow DOM), which browsers turn into the element's shadow root while parsing. Without the
  option, the server attaches a shadow root, which serializes to nothing.
- `<exp-image>`: the `<img>`.

```ts
import { parseHTML } from 'linkedom';
import { createClient } from '@exponentialcms/client';
import { defineExponentialElements, type WindowLike } from '@exponentialcms/web-components';

const page = parseHTML('<!doctype html><html><body><exp-richtext shadow></exp-richtext></body></html>');
defineExponentialElements({
  client: createClient({ url: 'https://www.example.com' }),
  window: page.window as unknown as WindowLike,
  declarativeShadowDom: true, // server only: the browser keeps the default
});
```

## Hydration

When the browser defines the elements on a page whose `<exp-node>` was filled on the server, each element takes the
server's result over instead of asking the site again:

| The element finds | It does |
|---|---|
| `data-state` `loaded` or `missing`, a `data-exp-key` equal to its current attributes, readable `data-exp-node` and `data-exp-cache-tags`, and (for `loaded`) the `exp-rendered` comments | takes the copy over: no request, no second copy; `node` and `cacheTags` are filled; `exp-load` with `hydrated: true` |
| anything else (no server result, other attributes, a damaged attribute) | loads from the site as usual |

Later changes behave as always: a changed attribute or `reload()` loads again and replaces the server's copy (it is
the element's own copy now). An `<exp-richtext>` whose content was set on the server keeps that content until the
page sets `xml` or `document` (or it has an `xml` attribute); with declarative shadow DOM it renders into the shadow
root the browser made from the template.

The `data-exp-node` attribute holds the node as the visitor's request read it, the same data the copy shows. Do not
put fields into `fields` that the page should not carry.

## Waiting for elements on a server

`<exp-node>` loads asynchronously. Count the elements and wait until each dispatched `exp-load` or `exp-error`, with a
deadline:

```ts
function settled(root: Document, deadlineMs = 5_000): Promise<void> {
  const pending = new Set(Array.from(root.querySelectorAll('exp-node')));
  return new Promise((resolve) => {
    const done = (event: Event) => {
      pending.delete(event.target as Element);
      if (pending.size === 0) resolve();
    };
    root.addEventListener('exp-load', done);
    root.addEventListener('exp-error', done);
    setTimeout(resolve, deadlineMs);
    if (pending.size === 0) resolve();
  });
}
```

## Caching rendered pages

Tag the cached HTML with the `cacheTags` of every `<exp-node>` and purge by webhook (see `@exponentialcms/client`).
Pages for signed-in visitors must not reach a shared cache.
