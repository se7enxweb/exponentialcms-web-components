# Server rendering, static builds and the edge

**What this is.** Where the elements can run besides the browser, what the output looks like there, and the one big
limit: no hydration. **When to use it.** Rendering pages with the elements ahead of time or per request.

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

- `<exp-node>`: the `<template>` (unchanged) followed by the filled copy, and `data-state`.
- `<exp-richtext>`: the HTML of `toHtml()` in the light DOM. With `shadow`, the content is in a shadow root, which
  serializes to nothing: the package writes no declarative shadow DOM (`<template shadowrootmode>`).
- `<exp-image>`: the `<img>`.

## No hydration

The elements do not take over server-rendered output. If the browser loads the module and calls
`defineExponentialElements()` on a page whose `<exp-node>` was filled on the server, the element loads again and
appends a **second** filled copy (it removes only the copies it appended itself). Choose one:

| Approach | How |
|---|---|
| server only | do not load the module in the page; the HTML is final |
| browser only | serve the elements unfilled; they load in the browser |
| both | before `defineExponentialElements()`, remove what follows each `<template>` of a server-filled `<exp-node>` |

```ts
for (const element of Array.from(document.querySelectorAll('exp-node[data-state]'))) {
  const template = element.querySelector(':scope > template');
  while (template?.nextSibling) template.nextSibling.remove();
}
```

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
