# Examples

**What this is.** Runnable programs covering every export and every element of `@exponentialcms/web-components`. Each
runs in Node with a linkedom DOM against the mock site in [`_mock/`](_mock/), asserts its results, and runs in CI.
**When to use it.** Copy the one closest to your need.

Quick example:

```bash
npm ci && npm run build && npm run examples
```

| # | Example | Shows |
|---|---|---|
| 01 | [quickstart](01-quickstart/) | `defineExponentialElements`, `<exp-node>` with a template |
| 02 | [node-lookup](02-node-lookup/) | `node-id`, `url-alias`, `remote-id`, `language`, `fields`, `NODE_SELECTION`, batching, `reload()` |
| 03 | [node-states-and-events](03-node-states-and-events/) | `data-state`, `exp-load`, `exp-error`, `ExpLoadDetail`, `ExpErrorDetail`, `cacheTags`, invalid attributes |
| 04 | [richtext](04-richtext/) | `<exp-richtext>`: `xml`, `document`, `shadow`, `resolveLink`, properties before upgrade |
| 05 | [image](05-image/) | `<exp-image>`: `image`, `alias`, `srcset-aliases`, `sizes`, `alt`, `loading` |
| 06 | [fields-and-valueat](06-fields-and-valueat/) | `fillFields`, `valueAt` |
| 07 | [define-options](07-define-options/) | `prefix`, `window`, a second call, conflicts, `WindowLike` |
| 08 | [server-rendering](08-server-rendering/) | the elements on a server, one DOM per request, no hydration |

In a page you leave out `window` and the mock `fetch`.
