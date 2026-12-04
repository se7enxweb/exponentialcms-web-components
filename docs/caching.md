# Caching

**What this is.** What the elements cache (nothing), what `cacheTags` is for, and how to make pages with many elements
cheap for the CMS. **When to use it.** A page with traffic, or many elements per page.

Quick example, the cache tags of an element:

```ts
import type { ExpNodeElement } from '@exponentialcms/web-components';

const element = document.querySelector('exp-node') as ExpNodeElement | null;
console.log(element?.cacheTags); // ['ez-all', 'c58', 'l60', ...]
```

## What is cached

| Layer | Caches the elements' answers? |
|---|---|
| the elements | no: every connect, attribute change and `reload()` asks again |
| the client | no (it hands out cache tags, it does not cache) |
| the browser's HTTP cache | no: ad-hoc GraphQL answers are `Cache-Control: private, no-store` |
| the server's response cache | no: only persisted queries are kept there, and `<exp-node>` sends query text |

So each element on each page view is a request to the CMS.

## Making it cheap

1. **Render on a server or at build time** and cache the HTML (tagged with the elements' `cacheTags`): see
   [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md).
2. **Fewer elements**: one `<exp-node>` with more `fields` instead of several for the same node.
3. **A caching fetch**: the client's `fetch` option can be a function that answers repeats from memory for the life
   of the page:

```ts
import { createClient, type FetchLike } from '@exponentialcms/client';
import { defineExponentialElements } from '@exponentialcms/web-components';

const seen = new Map<string, Promise<Response>>();
const pageCache: FetchLike = (input, init) => {
  const key = `${input} ${typeof init.body === 'string' ? init.body : ''}`;
  if (!seen.has(key)) seen.set(key, fetch(input, init));
  return (seen.get(key) as Promise<Response>).then((response) => response.clone());
};
defineExponentialElements({ client: createClient({ url: 'https://www.example.com', fetch: pageCache }) });
```

This sketch keeps failures too, and an aborted first request rejects the requests that share its entry: delete the
entry when its promise rejects if your page aborts requests (attribute changes do).

## What `cacheTags` is for

The tags name what the answer shows (`c<object>`, `l<node>`, `pl<parent>` ...). When you render pages with the
elements on a server, tag the cached page with them and purge on webhooks. See the background page's
[cache tags](exponential-background.md#cache-tags) and `@exponentialcms/client`'s caching guide.
