# Guide: Exponential with custom elements

**What this is.** A one-page tour of the three elements, from setup to events. **When to use it.** For an overview;
each part has a deep dive: [elements.md](elements.md), [richtext.md](richtext.md), [images.md](images.md),
[styling.md](styling.md), and every option is in [configuration.md](configuration.md).

Quick example:

```html
<exp-node url-alias="about"><template><h1 data-exp-field="name"></h1></template></exp-node>
```

## Setup

Load the module once and define the elements:

```js
import { createClient } from '@exponentialcms/client';
import { defineExponentialElements } from '@exponentialcms/web-components';

defineExponentialElements({
  client: createClient({ url: 'https://www.example.com', siteaccess: 'site' }),
  prefix: 'exp',                       // exp-node, exp-richtext, exp-image
  resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : undefined),
});
```

- The client is anonymous: the page is public, and so would be any key in it.
- Calling `defineExponentialElements()` again (two bundles on one page) leaves the elements of the first call, with
  their client. A name that another element class holds throws, and nothing is defined then; use
  another `prefix` for a second site or siteaccess.
- `window` is for a DOM of your own (tests with linkedom or happy-dom, an iframe).
- Importing the module touches no DOM; nothing happens before `defineExponentialElements()`.

## `<exp-node>`

```html
<exp-node node-id="42" language="eng-GB" fields="owner { name } ... on ng_article { short_title }">
  <template>
    <h2 data-exp-field="name"></h2>
    <p class="by" data-exp-field="owner.name"></p>
    <p data-exp-field="short_title"></p>
  </template>
</exp-node>
```

- Find the node with exactly one of `node-id` (1 to 2147483647, a GraphQL Int), `url-alias` or `remote-id`.
  `url-alias=""` is the root of the siteaccess.
- `fields` adds to the fixed selection (`id name url remoteId classIdentifier`). It is checked before it is sent: braces
  must balance, and comments, block strings and operations are refused. Every value travels as a GraphQL variable.
  The check keeps the query well-formed, not harmless: `fields` belongs in your own markup, never in HTML that comes
  from visitors or editors.
- Several attributes changed at once make one request. A change aborts the request on its way; removing the element
  does too.
- The first `<template>` child is cloned, its `[data-exp-field]` elements get the text of the values, and the clone is
  appended. Markup in a value stays text.
- `data-state` is `loading`, `loaded`, `missing` (no node, or no access) or `error`:

```css
exp-node[data-state="loading"] { opacity: .5; }
```

- `exp-load` and `exp-error` bubble. Use `exp-load` for what a template cannot do (links, rich text, images):

```js
node.addEventListener('exp-load', ({ detail }) => {
  const link = node.querySelector('a.more');
  if (detail.node && link) link.href = new URL(String(detail.node.url)).pathname; // a path of this site only
});
```

Set addresses through properties or `setAttribute()`, never by building HTML.

## `<exp-richtext>`

```js
const body = document.querySelector('exp-richtext');
body.xml = detail.node.body.xml;           // or body.document = parseRichText(xml)
```

The attribute `xml` works too, for server-rendered pages. With `shadow`, the HTML goes into an open shadow root
(page styles do not reach it; add a `<style>` or an adopted stylesheet to `shadowRoot` yourself). The HTML is the output
of `toHtml()`: every text escaped, links with a safe scheme only, links into the site through `resolveLink`.

## `<exp-image>`

```js
const img = document.querySelector('exp-image');
img.image = detail.node.image; // ask for: image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }
```

Attributes: `alias` (the one to show), `srcset-aliases`, `sizes`, `alt` (when the image has none), `loading`
(`lazy` by default). An alias that was not asked for, or whose address is not safe, renders nothing.

## Revalidation

The elements read the API from the browser, so the API's own cache serves them. Pages that embed the elements and are
cached elsewhere need no purge for the element content. If a server renders the same data, tag that page with the
`cacheTags` of the answer and purge it with the webhook receiver of `@exponentialcms/client`.

## Troubleshooting

- Nothing renders: the element has no `<template>` child, or `exp-error` reports why (listen to it).
- "needs exactly one of node-id, url-alias and remote-id": two of them are set, or none.
- "unbalanced braces" or "comment": the `fields` attribute is not a plain selection.
- Elements stay undefined: `defineExponentialElements()` did not run, or ran with another `prefix`.
