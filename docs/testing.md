# Testing

**What this is.** How to test pages and code that use the elements without a browser or a site: a DOM from linkedom,
the mock site of the examples, and waiting for elements. **When to use it.** Unit tests and CI.

Quick example:

```ts
import { parseHTML } from 'linkedom';
import { createClient, type FetchLike } from '@exponentialcms/client';
import { defineExponentialElements, type WindowLike } from '@exponentialcms/web-components';

const fetch: FetchLike = async () =>
  new Response(JSON.stringify({ data: { node: { id: 60, name: 'About us' } } }), { headers: { 'Content-Type': 'application/json' } });
const { window, document } = parseHTML('<!doctype html><html><body></body></html>');
defineExponentialElements({ client: createClient({ url: 'https://test.invalid', fetch }), window: window as unknown as WindowLike });
document.body.innerHTML = '<exp-node url-alias="about"><template><h1 data-exp-field="name"></h1></template></exp-node>';
await new Promise((resolve) => setTimeout(resolve, 10));
console.log(document.querySelector('h1')?.textContent); // 'About us'
```

## The pieces

| Piece | What it gives you |
|---|---|
| `linkedom` (`parseHTML`) | a window with custom elements, templates and shadow roots, in Node; the package's own tests use it |
| the `window` option | the elements are defined in that window, not the global one |
| the client's `fetch` option | answers without a network; [`examples/_mock/site.ts`](../examples/_mock/site.ts) is a ready mock site |
| a stand-in `QueryClient` | `{ execute }` returning what you want, when you do not need a real client |
| `settle()` | a short `setTimeout`: the load starts in a microtask, the answer comes in a promise |

## A stand-in client that you control

```ts
import type { ClientResult } from '@exponentialcms/client';
import type { QueryClient } from '@exponentialcms/web-components';

// answers each request when the test says so
const pending: ((data: unknown) => void)[] = [];
const client = {
  execute: () => new Promise<ClientResult<unknown>>((resolve) => pending.push((data) => resolve({ data, cacheTags: ['ez-all'] } as ClientResult<unknown>))),
} as unknown as QueryClient;
```

This lets a test check the `loading` state, aborts (attribute changes before the answer) and dropped late answers.

## What to test in your app

- the template paths you use exist in the answer (`data-exp-field`);
- `missing` and `error` states look right;
- your `exp-load` listeners handle `node: null`;
- rich text from your content parses (malformed XML throws, see [richtext.md](richtext.md)).

## Contract test

`npm run test:contract` with `EXPONENTIAL_CONTRACT_URL` runs `<exp-node>` against a real test site (never production).
