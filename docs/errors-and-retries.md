# Errors and retries

**What this is.** Every way the elements can fail, how each shows up (`data-state`, `exp-error`, a thrown error), and
where retries happen. **When to use it.** Writing error handling, or reading a failure.

Quick example:

```ts
import { ExponentialError } from '@exponentialcms/client';

document.addEventListener('exp-error', (event) => {
  const { error } = (event as CustomEvent<{ error: unknown }>).detail;
  if (error instanceof ExponentialError) console.warn(error.kind, error.status, error.requestId);
  else console.warn(String(error)); // a TypeError: attributes or fields are invalid
});
```

## The table

| Failure | Where | How it shows |
|---|---|---|
| network error, timeout, 5xx, rate limit | `<exp-node>` | `data-state="error"`, `exp-error` with an `ExponentialError` (after the client's own retries) |
| GraphQL error (`VALIDATION` for a wrong field in `fields`, `COMPLEXITY_LIMIT` ...) | `<exp-node>` | `error`, `exp-error` with `ExponentialGraphQLError` (`codes`) |
| node not there, or not readable | `<exp-node>` | `data-state="missing"`, `exp-load` with `node: null` (not an error) |
| none or two of `node-id`/`url-alias`/`remote-id` | `<exp-node>` | `error`, `exp-error` with `TypeError`; nothing sent |
| `node-id` not 1 to 2147483647 | `<exp-node>` | `error`, `TypeError`; nothing sent |
| `fields` with unbalanced braces, a comment, a block string or an operation | `<exp-node>` | `error`, `TypeError` from `checkSelection()`; nothing sent |
| malformed rich text XML | `<exp-richtext>` | `XmlParseError` thrown from the setter or `connectedCallback`; nothing rendered |
| an alias not asked for, an unsafe image URL | `<exp-image>` | nothing rendered; no error |
| invalid `prefix` | `defineExponentialElements()` | `TypeError` thrown |
| no custom elements in the window | `defineExponentialElements()` | `TypeError` thrown: "pass options.window" |
| a name defined by another class | `defineExponentialElements()` | `Error` thrown; nothing defined |
| an aborted request (attribute change, disconnect) | `<exp-node>` | nothing: the answer or error is dropped |

## Retries

The elements do not retry. The client does: queries are retried on network errors, timeouts, 502/503/504 and short
rate limits, by its `retry` option. `exp-error` comes after the last attempt. Retry yourself with `reload()`:

```ts
import type { ExpNodeElement } from '@exponentialcms/web-components';

document.addEventListener('exp-error', (event) => {
  const element = event.target as ExpNodeElement;
  setTimeout(() => element.reload(), 5_000); // once more, later
}, { once: true });
```

## After an error

`node` is `null`, `cacheTags` is `[]`, and the rendered copy is removed, so nothing of an earlier node stays next to
an error. Show a message with CSS (`exp-node[data-state="error"]::after`) or in the listener.
