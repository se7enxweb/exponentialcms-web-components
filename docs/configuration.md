# Configuration reference

**What this is.** Every option of `defineExponentialElements()` and every attribute, property and event of the three
elements, with type, default and an example. **When to use it.** Whenever you set something and want to know
exactly what it does.

Quick example, every option:

```ts
import { createClient } from '@exponentialcms/client';
import { defineExponentialElements } from '@exponentialcms/web-components';

defineExponentialElements({
  client: createClient({ url: 'https://www.example.com', siteaccess: 'site' }), // required
  prefix: 'exp',                                                                 // element names
  resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}` : undefined),    // rich text links
  window: globalThis as never,                                                   // another DOM
  declarativeShadowDom: false,                                                   // true on a server only
});
```

## `defineExponentialElements(options)` (`DefineOptions`)

| Option | Type | Default | Description |
|---|---|---|---|
| `client` | `QueryClient` (an object with `execute()`) | (required) | The client of every `<exp-node>` of this prefix. Anonymous in a browser. |
| `prefix` | `string` | `exp` | The element names are `<prefix>-node`, `<prefix>-richtext`, `<prefix>-image`. Lower-case letters and digits, starting with a letter, dashes between words (`^[a-z][a-z0-9]*(-[a-z0-9]+)*$`); anything else throws `TypeError`. |
| `resolveLink` | `(link) => string \| undefined` | none | The address of a link into the site in rich text (`url_id`, `node_id`, `object_id`). `undefined` renders the link's text without a link. |
| `declarativeShadowDom` | `boolean` | `false` | Server rendering: `<exp-richtext shadow>` writes its content as a `<template shadowrootmode="open">` child instead of attaching a shadow root, so it is serialized. Leave it off in the browser. |
| `window` | `WindowLike` | `globalThis` | A window with `customElements`, `HTMLElement` and optionally `CustomEvent` (linkedom, happy-dom, an iframe's window). Without `customElements` or `HTMLElement`: `TypeError`. |

Returns `{ node, richtext, image }`, the three names. Calling it again with a prefix already defined by this package
is a no-op (the first client stays). A name defined by another class throws `Error`, and none of the three is defined.

## `<exp-node>`

### Attributes

| Attribute | Type | Default | Description |
|---|---|---|---|
| `node-id` | integer 1 to 2147483647 (at most 10 digits) | | the node (location) id |
| `url-alias` | string | | the URL alias (`about/company`); `""` is the root of the siteaccess |
| `remote-id` | string | | the location's remote id |
| `language` | Exponential locale (`ger-DE`) | the siteaccess's | the translation to read; empty means the default |
| `fields` | GraphQL selection | none | added after `NODE_SELECTION`; checked by `checkSelection()` (balanced braces, no comments, no block strings, no operation) |
| `data-state` | set by the element | | `loading`, `loaded`, `missing`, `error` |
| `data-exp-key`, `data-exp-node`, `data-exp-cache-tags` | set by the element after a load | | the attributes the result was loaded for, the node and its cache tags as JSON: what a browser needs to take a server's result over ([rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md#hydration)) |

Exactly one of `node-id`, `url-alias` and `remote-id`. Changing any observed attribute (`node-id`, `url-alias`,
`remote-id`, `language`, `fields`) aborts the request on its way and schedules a new one; several changes in one task
are one request.

```html
<exp-node url-alias="" language="ger-DE" fields="owner { name }"></exp-node>
```

### Properties and methods

| Member | Type | Description |
|---|---|---|
| `node` | `Record<string, unknown> \| null` (read-only) | the node of the latest answer; `null` before, when missing, and after an error |
| `cacheTags` | `string[]` (read-only) | the cache tags of the latest answer; `[]` after an error |
| `reload()` | `() => void` | aborts and loads again |

### Events

| Event | `detail` | Bubbles | When |
|---|---|---|---|
| `exp-load` | `{ node, cacheTags, hydrated? }` (`ExpLoadDetail`) | yes | an answer arrived (`node` may be `null`); `hydrated: true` when a server's result was taken over instead |
| `exp-error` | `{ error }` (`ExpErrorDetail`) | yes | the request failed, or the attributes or `fields` are invalid |

## `<exp-richtext>`

| Attribute / property | Type | Default | Description |
|---|---|---|---|
| `xml` (attribute) | string | none | stored rich text; used when the property is not set |
| `xml` (property) | `string \| null` | the attribute | wins over the attribute; setting it clears `document` |
| `document` (property) | `RichTextDocument \| null` | `null` | a parsed tree; wins over `xml` |
| `shadow` (attribute) | boolean attribute | absent | render into an open shadow root (once created, it stays; an existing declarative one is used); with `declarativeShadowDom`, a `<template shadowrootmode="open">` child instead |
| `data-state` | set by the element | | `error` while the XML is malformed; removed by the next valid content |

| Event | `detail` | Bubbles | Composed | When |
|---|---|---|---|---|
| `exp-error` | `{ error }` (`ExpErrorDetail`), an `XmlParseError` | yes | yes | the XML is not well-formed; nothing is rendered |

Until `xml` or `document` is set (or an `xml` attribute is present), the element leaves its content as it is, for
example a server's rendering.

## `<exp-image>`

| Attribute / property | Type | Default | Description |
|---|---|---|---|
| `image` (property) | `ImageValueLike \| null` | `null` | the `Image` value with `alt` and `variations` |
| `alias` | string | `''` | the alias for `src`; missing alias or unsafe URL renders nothing |
| `srcset-aliases` | space- or comma-separated aliases | none | aliases for the `srcset` (each with its width) |
| `sizes` | string | none | the `sizes` attribute, only with a `srcset` |
| `alt` | string | none | the fallback for an image without (or with an empty) `alt` |
| `loading` | `eager` or anything else | `lazy` | the `<img>` `loading`; `decoding` is always `async` |

## Functions

| Export | Parameters | Description |
|---|---|---|
| `fillFields(root, data)` | `ParentNode`, `unknown` | writes the value at each `data-exp-field` path as text |
| `valueAt(data, path)` | `unknown`, dot path | the value at the path, own properties only |
| `NODE_SELECTION` | | `'id name url remoteId classIdentifier'` |

## What is not configurable

- the event names (`exp-load`, `exp-error`) and the `data-state` values;
- the fixed selection `NODE_SELECTION`;
- retries, timeouts, siteaccess and credentials: those are the client's options (`createClient()`).
