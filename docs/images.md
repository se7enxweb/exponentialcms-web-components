# `<exp-image>` in depth

**What this is.** How `<exp-image>` renders an image alias as an `<img>`, with srcset, sizes, alt text and loading,
and what it refuses. **When to use it.** Showing an `ezimage` field.

Quick example:

```html
<exp-image alias="i1200" srcset-aliases="i480 i1200" sizes="100vw" alt="Photo"></exp-image>
```

```ts
import type { ExpImageElement } from '@exponentialcms/web-components';

const image = document.querySelector('exp-image') as ExpImageElement | null;
if (image) image.image = { alt: 'Harbour', variations: [{ alias: 'i1200', url: '/img/harbour.jpg', width: 1200, height: 800 }] };
```

## What it renders

The element empties itself and, if `imageAttributes(image, alias, { srcSetAliases, sizes, alt })` of
`@exponentialcms/client` returns attributes, appends one `<img>` with them plus `loading` and `decoding="async"`. It
renders on connect, on every set of `image`, and on every change of `alias`, `srcset-aliases`, `sizes`, `alt` and
`loading`.

| Attribute of the `<img>` | From |
|---|---|
| `src` | the variation named by `alias` |
| `alt` | the image's `alt`, else the element's `alt` attribute, else `''` |
| `width`, `height` | the variation's, when the client writes them (see below) |
| `srcset` | the `srcset-aliases` variations with a safe URL and a positive integer width |
| `sizes` | the `sizes` attribute, only with a `srcset` |
| `loading` | `eager` when the attribute says so, else `lazy` |
| `decoding` | always `async` |

## Nothing is rendered when

- `image` is `null` or has no variation named `alias`;
- `alias` is missing or empty;
- the URL is not `http:`, `https:` or a site path (`javascript:`, `data:`, `//other-host` are refused).

## Asking for the aliases

The server makes only the aliases you ask for:

```graphql
{ node(id: 868) { ... on ng_article { image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } } } } }
```

## Version note

`width` and `height` are written by the client's `imageAttributes()`. Current client versions write them only when
the server sent positive integers; older 1.0.0 development builds wrote any truthy value. Install a current client.

## Limits

- One `<img>`, no `<picture>` with formats.
- No placeholder while there is no image; style the empty element with CSS (`exp-image:empty`).
