# `<exp-richtext>` in depth

**What this is.** How `<exp-richtext>` turns stored rich text (`ezxmltext`) into safe HTML, where it renders it, how
links are resolved, and what happens with broken input. **When to use it.** Showing a rich text field.

Quick example:

```ts
import type { ExpRichTextElement } from '@exponentialcms/web-components';

const body = document.querySelector('exp-richtext') as ExpRichTextElement | null;
if (body) body.xml = '<section><paragraph>Hello <strong>world</strong></paragraph></section>';
```

## Where the content comes from

| Source | Wins over | Set by |
|---|---|---|
| the `document` property | everything | `element.document = parseRichText(xml)` |
| the `xml` property | the attribute | `element.xml = xml` (clears `document`) |
| the `xml` attribute | | markup: `<exp-richtext xml="...">` (escape `<` as `&lt;` in HTML) |

Ask the query for the XML: `... on ng_article { body { xml } }`.

## Rendering

The element renders on connect, on every change of `xml`, `document` and the attributes `xml` and `shadow`, and only
while connected. It sets `innerHTML` (of itself, or of its shadow root) to `toHtml(document, { resolveLink })` of
`@exponentialcms/richtext`, which escapes every text and attribute and keeps only links with a safe scheme
(`http`, `https`, `mailto`, `tel`, site paths). That output is safe as HTML.

## Light DOM or shadow root

| | Light DOM (default) | `shadow` attribute |
|---|---|---|
| Page CSS applies | yes | no; style inside the shadow root |
| Search engines, reader mode | see the text | depends on the crawler |
| Server rendering | yes | yes, with `declarativeShadowDom: true` on the server (a `<template shadowrootmode>` child) |
| Switching back | | not possible: once created, the shadow root stays the target |

## Links into the site

Rich text links name nodes, objects or URL ids (`<link node_id="60">`). Give `resolveLink` to
`defineExponentialElements()`; it receives the link's attributes and returns an address, or `undefined` to render
the text without a link:

```ts
import { createClient } from '@exponentialcms/client';
import { defineExponentialElements } from '@exponentialcms/web-components';

defineExponentialElements({
  client: createClient({ url: 'https://www.example.com' }),
  resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}` : link.objectId ? `/content/${link.objectId}` : undefined),
});
```

## Broken input

`parseRichText()` throws `XmlParseError` for XML that is not well-formed. `<exp-richtext>` catches it: it renders
nothing (no part of the old content stays), sets `data-state="error"`, and dispatches `exp-error` (bubbling and
composed, so it also leaves a shadow root) with the `XmlParseError` in `detail.error`. The setter never throws. The
next valid `xml` or `document` renders again and removes `data-state`.

```ts
import type { ExpErrorDetail } from '@exponentialcms/web-components';

document.addEventListener('exp-error', (event) => {
  const target = event.target as HTMLElement;
  if (target.localName === 'exp-richtext') {
    target.textContent = 'This text cannot be shown.';
    console.warn((event as CustomEvent<ExpErrorDetail>).detail.error);
  }
});
```

## Properties before upgrade

A property set on an `<exp-richtext>` before `defineExponentialElements()` ran (the element was not upgraded yet) is
picked up when it is: the element moves the own property to its accessor and renders.

## Limits

- Embedded objects in rich text are rendered as `toHtml()` renders them (see the richtext package); there is no
  element-level hook for them.
- Element-level options of `toHtml()` other than `resolveLink` (heading offset, custom tags) are not exposed: render
  with `toHtml()` yourself for those.
