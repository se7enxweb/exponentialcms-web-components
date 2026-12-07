# @exponentialcms/web-components

[![CI](https://github.com/se7enxweb/exponentialcms-web-components/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-web-components/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-web-components/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-web-components/actions/workflows/live.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md) ![npm: not published yet](https://img.shields.io/badge/npm-not%20published%20yet-lightgrey)

Framework-free custom elements for the [Exponential CMS](https://github.com/se7enxweb/exponential): `<exp-node>`
loads a node and fills a template of yours with its text, `<exp-richtext>` renders rich text safely, and `<exp-image>`
renders an image alias with a srcset. Works in any page, any framework or none. TypeScript, ESM and CommonJS, no
runtime dependencies.

> Status: 1.0.0, not published yet. Peers: `@exponentialcms/client`, `@exponentialcms/query`, `@exponentialcms/richtext`.

> New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md) runs Exponential 6 in a container and puts a typed query on a page.

```sh
npm install @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/web-components
```

## Quick start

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

## Elements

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

## API

| Export | What it does |
|---|---|
| `defineExponentialElements({ client, prefix?, resolveLink?, window? })` | registers the three elements and returns their names; a second call is a no-op, a name taken by another element class throws |
| `fillFields(root, data)` | the template filling of `<exp-node>`: `textContent` of every `[data-exp-field]` |
| `valueAt(data, path)` | the value at a dot path (own properties only) |
| `NODE_SELECTION` | the fields every `<exp-node>` asks for |

## Security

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
- The elements run in the browser: give them an anonymous client. An API key in a page is public.

More in [docs/security.md](docs/security.md) and [docs/guide.md](docs/guide.md).

## Features

- **`<exp-node>`**: a node by id, URL alias or remote id, in a language, with extra fields; fills your `<template>` with
  text; `data-state` for CSS; `exp-load` and `exp-error` events; requests batched, aborted on change and disconnect.
- **`<exp-richtext>`**: stored rich text as safe HTML (`toHtml()`), in the light DOM or a shadow root, with your link
  resolver.
- **`<exp-image>`**: an image alias with srcset, sizes, alt fallback and lazy loading; unsafe addresses never render.
- **Any page**: no framework, no DOM touched on import, a prefix per site, works with linkedom or happy-dom.

## Compatibility

| | Supported | Tested in CI |
|---|---|---|
| Node.js (tests, server rendering with linkedom) | 20, 22, 24 | yes |
| Browsers | current Chrome, Edge, Firefox, Safari | no (standard custom elements) |
| Peers | `@exponentialcms/client`, `query`, `richtext` 1.x | yes |
| Exponential | 6.0 and later, GraphQL API on, CORS for your origin | contract test |
| Module formats | ESM and CommonJS, typed | yes |

## Documentation

Start at **[docs/README.md](docs/README.md)** (reading paths for beginners, front-end developers, operations and
maintainers). Highlights: [getting started](docs/getting-started.md), [configuration](docs/configuration.md),
[`<exp-node>` in depth](docs/elements.md), [rich text](docs/richtext.md), [images](docs/images.md),
[styling](docs/styling.md), [server rendering](docs/rendering-ssr-ssg-edge.md), [security](docs/security.md),
[API reference](docs/api-reference.md), and [8 runnable examples](examples/README.md).

## Development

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
