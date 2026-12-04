# Getting started

**What this is.** A guided first hour with `@exponentialcms/web-components`: from an empty page to a node in a
template, rich text, an image, states, events and two sites on one page. **When to use it.** You want Exponential
content in a page without a framework, or inside any framework that renders HTML.

Quick example, the whole idea:

```html
<exp-node url-alias="about"><template><h1 data-exp-field="name"></h1></template></exp-node>
<script type="module">
  import { createClient } from '@exponentialcms/client';
  import { defineExponentialElements } from '@exponentialcms/web-components';
  defineExponentialElements({ client: createClient({ url: 'https://www.example.com' }) });
</script>
```

## Before you start

| You need | Why | Check |
|---|---|---|
| An Exponential 6 site with the GraphQL API on in a siteaccess | the elements query `/api/graphql` | `curl -s https://<host>/api/graphql -H 'Content-Type: application/json' -d '{"query":"{siteaccess{name}}"}'` |
| CORS for your page's origin, if the page is on another host | browsers refuse other origins otherwise | [exponential-background.md](exponential-background.md#cors-for-browsers-on-another-host) |
| A bundler, or an import map, or a CDN that serves ES modules | the module imports `@exponentialcms/client`, `query` and `richtext` | |

No site yet? The [examples](../examples/README.md) run against a mock site in Node with linkedom.

## Step 1: install

```bash
npm install @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/web-components
```

The three `@exponentialcms/*` packages are peer dependencies: you install them, so your page has one copy of each.

## Step 2: define the elements, once

```ts
import { createClient } from '@exponentialcms/client';
import { defineExponentialElements } from '@exponentialcms/web-components';

defineExponentialElements({
  client: createClient({ url: 'https://www.example.com', siteaccess: 'site' }),
});
```

- The client is **anonymous**: a page is public, so is everything in it. Never give the elements a personal API key.
- Nothing happens on import; only this call touches the DOM. Elements already in the page are upgraded now.

## Step 3: a node in a template

```html
<exp-node url-alias="about">
  <template>
    <h1 data-exp-field="name"></h1>
    <p>Type: <span data-exp-field="classIdentifier"></span></p>
  </template>
</exp-node>
```

`<exp-node>` asks for the node, clones its first `<template>` child, writes the value at each `data-exp-field` path as
**text**, and appends the result. The fields `id name url remoteId classIdentifier` are always there.

## Step 4: more fields

```html
<exp-node node-id="868" fields="owner { name } ... on ng_article { short_title }">
  <template>
    <h2 data-exp-field="short_title"></h2>
    <p class="by" data-exp-field="owner.name"></p>
  </template>
</exp-node>
```

`fields` is added to the query. Write it in your own markup only (see [security.md](security.md)).

## Step 5: states for your CSS

```css
exp-node[data-state="loading"] { opacity: .5; }
exp-node[data-state="missing"]::after { content: "Not found"; }
exp-node[data-state="error"]::after { content: "Could not load"; }
```

## Step 6: rich text and images from the answer

A template writes text only. For rich text and images, listen to `exp-load` and hand the values to the other two
elements:

```ts
import type { ExpImageElement, ExpLoadDetail, ExpRichTextElement } from '@exponentialcms/web-components';
import type { ImageValueLike } from '@exponentialcms/client';

const article = document.querySelector('exp-node');
article?.addEventListener('exp-load', (event) => {
  const node = (event as CustomEvent<ExpLoadDetail>).detail.node;
  const body = document.querySelector('exp-richtext') as ExpRichTextElement | null;
  const image = document.querySelector('exp-image') as ExpImageElement | null;
  if (body) body.xml = (node?.['intro'] as { xml: string } | undefined)?.xml ?? null;
  if (image) image.image = (node?.['image'] as ImageValueLike | undefined) ?? null;
});
```

```html
<exp-node node-id="868" fields="... on ng_article { intro { xml } image { alt variations(aliases: [&quot;i480&quot;, &quot;i1200&quot;]) { alias url width height } } }">
  <template><h1 data-exp-field="name"></h1></template>
</exp-node>
<exp-image alias="i1200" srcset-aliases="i480 i1200" sizes="100vw"></exp-image>
<exp-richtext></exp-richtext>
```

## Step 7: errors

```ts
document.addEventListener('exp-error', (event) => {
  console.warn('an <exp-node> failed:', (event as CustomEvent<{ error: unknown }>).detail.error);
});
```

## Step 8: links inside rich text

```ts
import { createClient } from '@exponentialcms/client';
import { defineExponentialElements } from '@exponentialcms/web-components';

defineExponentialElements({
  client: createClient({ url: 'https://www.example.com' }),
  resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}` : undefined),
});
```

## Where next

| You want to | Read |
|---|---|
| every attribute, property and event | [elements.md](elements.md), [configuration.md](configuration.md) |
| rich text in a shadow root | [richtext.md](richtext.md), [styling.md](styling.md) |
| images | [images.md](images.md) |
| render on a server | [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md) |
| test without a site | [testing.md](testing.md) |
| every export | [api-reference.md](api-reference.md) |
