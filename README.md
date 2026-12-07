# @exponentialcms/web-components

[![CI](https://github.com/se7enxweb/exponentialcms-web-components/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-web-components/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-web-components/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-web-components/actions/workflows/live.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md)

Framework-free custom elements for the [Exponential CMS](https://github.com/se7enxweb/exponential), for anyone who
wants content of an Exponential site in a page without a framework (or inside any framework): `<exp-node>` loads a
node and fills a template of yours with its text, `<exp-richtext>` renders rich text safely, and `<exp-image>` renders
an image alias with a srcset. TypeScript, ESM and CommonJS, no runtime dependencies.

## Install

```bash
npm i @exponentialcms/web-components @exponentialcms/client @exponentialcms/query @exponentialcms/richtext
```

> Not on npm yet: until the first release, install from GitHub instead:
> `npm i github:se7enxweb/exponentialcms-web-components github:se7enxweb/exponentialcms-client github:se7enxweb/exponentialcms-query github:se7enxweb/exponentialcms-richtext`.

Peer dependencies: `@exponentialcms/client` ^1.0.0, `@exponentialcms/query` ^1.0.0, `@exponentialcms/richtext`
^1.0.0. Exponential 6.0 or later with the GraphQL API switched on and CORS open for your origin. More:
[docs/installation.md](docs/installation.md).

New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md)
runs Exponential 6 in a container and puts a typed query on a page.

## Quick start

Register the elements once, in your page's script:

```ts
import { createClient } from '@exponentialcms/client';
import { defineExponentialElements, type ExpRichTextElement } from '@exponentialcms/web-components';

defineExponentialElements({
  client: createClient({ url: 'https://www.example.com' }),
  resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : undefined),
  headingOffset: 1,
});

document.querySelector('exp-node')?.addEventListener('exp-load', (event) => {
  const node = (event as CustomEvent<{ node: { intro?: { xml: string | null } } | null }>).detail.node;
  const body = document.querySelector('exp-richtext') as ExpRichTextElement | null;
  if (body) body.xml = node?.intro?.xml ?? null;
});
```

and use them in the markup:

```html
<exp-node url-alias="about" fields="... on ng_article { intro { xml } }">
  <template>
    <h1 data-exp-field="name"></h1>
    <p>Type: <span data-exp-field="classIdentifier"></span></p>
  </template>
</exp-node>

<exp-image alias="i1200" srcset-aliases="i480 i1200" sizes="100vw"></exp-image>
<exp-richtext></exp-richtext>

<script type="module">
  import { createClient } from '@exponentialcms/client';
  import { defineExponentialElements } from '@exponentialcms/web-components';

  defineExponentialElements({
    client: createClient({ url: 'https://www.example.com' }),
    resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : undefined),
  });

  document.querySelector('exp-node').addEventListener('exp-load', (event) => {
    document.querySelector('exp-richtext').xml = event.detail.node?.intro?.xml ?? null;
  });
</script>
```

### Elements

| Element | Attributes | Properties | Events |
|---|---|---|---|
| `<exp-node>` | exactly one of `node-id` (1 to 2147483647), `url-alias` (`""` is the root), `remote-id`; `language`; `fields` (more fields, checked) | `node`, `cacheTags`, `reload()` | `exp-load` (`detail: { node, cacheTags }`), `exp-error` (`detail: { error }`) |
| `<exp-richtext>` | `xml`, `shadow` (render into an open shadow root) | `xml`, `document` | |
| `<exp-image>` | `alias`, `srcset-aliases` (space or comma separated), `sizes`, `alt`, `loading` | `image` | |

`<exp-node>` always asks for `id name url remoteId classIdentifier` (`NODE_SELECTION`). It clones its first `<template>`
child, sets the text of every element with `data-exp-field="<path>"` (dot paths: `owner.name`) and appends the result;
a later answer replaces it, and an error removes it. Its `data-state` attribute is `loading`, `loaded`, `missing` or
`error`, for your CSS. Properties (`xml`, `document`, `image`) set before `defineExponentialElements()` ran are picked
up when the element is upgraded.

## Features

- **`<exp-node>`**: a node by id, URL alias or remote id, in a language, with extra fields; fills your `<template>` with
  text; `data-state` for CSS; `exp-load` and `exp-error` events; requests batched, aborted on change and disconnect.
- **`<exp-richtext>`**: stored rich text as safe HTML (`toHtml()`), in the light DOM or a shadow root, with your link
  resolver, embed and custom tag renderers and a heading offset.
- **`<exp-image>`**: an image alias with srcset, sizes, alt fallback and lazy loading; unsafe addresses never render.
- **Any page**: no framework, no DOM touched on import, a prefix per site, works with linkedom or happy-dom.

### Rich text and images

`<exp-richtext>` and `<exp-image>` are this package's form of the `RichText` and `ExpImage` components of the
framework packages (`@exponentialcms/react`, `solid`, `qwik`; `richText()` and `expImage()` in `@exponentialcms/lit`):
the same rich text model and the same image attributes, as custom elements. They work inside any framework's markup.

## API reference

Every export with its signature and an example: [docs/api-reference.md](docs/api-reference.md) (generated from the
TSDoc of the source by `npm run docs:api`).

| Export | What it does |
|---|---|
| `defineExponentialElements({ client, prefix?, resolveLink?, renderEmbed?, renderCustom?, headingOffset?, window?, declarativeShadowDom? })` | registers the three elements and returns their names; a second call is a no-op, a name taken by another element class throws |
| `fillFields(root, data)` | the template filling of `<exp-node>`: `textContent` of every `[data-exp-field]` |
| `valueAt(data, path)` | the value at a dot path (own properties only) |
| `NODE_SELECTION` | the fields every `<exp-node>` asks for |

## Configuration

The options of `defineExponentialElements()`; more in [docs/configuration.md](docs/configuration.md). The elements
take their per-element settings as attributes (see Elements above).

| Option | Type | Default |
|---|---|---|
| `client` | `QueryClient` (an anonymous `ExponentialClient` in the browser) | (required) |
| `prefix` | `string` (lower-case letters and digits) | `exp` |
| `resolveLink` | `(attributes: LinkAttributes) => string \| null \| undefined` | the stored `href` |
| `renderEmbed` | `(attributes: EmbedAttributes, inline: boolean) => string \| null \| undefined` | embeds render nothing |
| `renderCustom` | `(name, attributes, childrenHtml, inline) => string` | a `div` or `span` with `data-custom` |
| `headingOffset` | `number` | `0` |
| `window` | `WindowLike` | `globalThis` |
| `declarativeShadowDom` | `boolean` | `false` |

## Errors

The package defines no error classes of its own.

| Error | When | Where |
|---|---|---|
| `TypeError` | a bad `prefix`, no custom elements in the window, a name taken by another element class | thrown by `defineExponentialElements()` (nothing is defined then) |
| bad attributes of `<exp-node>` (two ids, a `node-id` out of range, a `fields` that does not pass `checkSelection()`) | when the element runs | an `exp-error` event, `data-state="error"` |
| client errors (`ExponentialError` subclasses) | the request failed | an `exp-error` event (`detail.error`) |
| `XmlParseError` (of `@exponentialcms/richtext`) | `<exp-richtext>` got XML that does not parse | an `exp-error` event; the element renders nothing |

## Runtime compatibility

| Runtime | Supported | Tested in CI |
|---|---|---|
| Node.js 20, 22, 24 (tests, server rendering with linkedom) | yes | yes |
| Browsers (current Chrome, Edge, Firefox, Safari) | yes | not tested in CI: standard custom elements; the tests run them in linkedom |
| Exponential | 6.0 and later, GraphQL API on, CORS for your origin | a contract test and a daily live job |
| Module formats | ESM and CommonJS, typed | yes |

## Security

- **API keys**: the elements run in the browser. Give them an anonymous client; an API key in a page is public and
  belongs on a server only.
- Values of `<exp-node>` become `textContent`, never HTML: markup in a field stays text. Only strings, numbers and
  booleans are written; inherited properties are never read.
- The attributes become GraphQL variables; `fields` is checked with `checkSelection()` (balanced braces, no comments,
  no operation of its own) before anything is sent. `fields` is still a part of the query: write it into your own
  templates, never copy it from untrusted HTML (user content, a CMS field), where it could ask for fields you did not
  mean to show.
- `<exp-richtext>` sets `innerHTML` to the output of `toHtml()`, which escapes every text and attribute and keeps links
  with a safe scheme only.
- `<exp-image>` uses `imageAttributes()`: a `javascript:` or `data:` address renders nothing.
- A changed attribute or a removed element aborts the request on its way; a late answer is dropped.

More in [docs/security.md](docs/security.md) and [docs/guide.md](docs/guide.md).

## Related packages

- [@exponentialcms/client](https://github.com/se7enxweb/exponentialcms-client): the GraphQL client of `<exp-node>`, `imageAttributes()`.
- [@exponentialcms/query](https://github.com/se7enxweb/exponentialcms-query): the request batching and `checkSelection()`.
- [@exponentialcms/richtext](https://github.com/se7enxweb/exponentialcms-richtext): the rich text parser and `toHtml()`.
- [@exponentialcms/lit](https://github.com/se7enxweb/exponentialcms-lit): the same with Lit templates and a query controller.

## Documentation

Start at **[docs/README.md](docs/README.md)** (reading paths for beginners, front-end developers, operations and
maintainers). Highlights: [getting started](docs/getting-started.md), [configuration](docs/configuration.md),
[`<exp-node>` in depth](docs/elements.md), [rich text](docs/richtext.md), [images](docs/images.md),
[styling](docs/styling.md), [server rendering](docs/rendering-ssr-ssg-edge.md), [security](docs/security.md),
[API reference](docs/api-reference.md), and [8 runnable examples](examples/README.md).

Exponential itself: [doc.exponential.earth](https://doc.exponential.earth/) and
[github.com/se7enxweb/exponential](https://github.com/se7enxweb/exponential).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). The checks CI runs:

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run docs:check && npm run examples
```

## License

Available under the MIT License, the GNU Lesser General Public License v2.1 or later, or the GNU General Public
License v2.0 or later, at your choice: `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`.

Copyright (c) 2026 7x (se7enx.com); Copyright (C) Exponential Foundation and 7x. See [LICENSING.md](LICENSING.md)
and the license texts [LICENSE-MIT](LICENSE-MIT), [LICENSE-LGPL-2.1-or-later](LICENSE-LGPL-2.1-or-later) and
[LICENSE-GPL-2.0-or-later](LICENSE-GPL-2.0-or-later).
