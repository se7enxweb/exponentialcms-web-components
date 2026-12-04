# `<exp-node>` in depth

**What this is.** How `<exp-node>` finds a node, builds its query, renders its template, schedules and aborts requests,
and reports states and events, with every edge case. **When to use it.** Building pages from nodes with templates.

Quick example:

```html
<exp-node remote-id="about-page" fields="owner { name }">
  <template><h1 data-exp-field="name"></h1><p data-exp-field="owner.name"></p></template>
</exp-node>
```

## The lifecycle

1. **Connected** (or upgraded while in the page): a load is scheduled in a microtask.
2. **The load** aborts any earlier request, sets `data-state="loading"`, builds the query and calls
   `client.execute(document, variables, { signal })`.
3. **The answer**: if a newer load started meanwhile, it is dropped. Otherwise `node` and `cacheTags` are stored, the
   template is rendered, `data-state` becomes `loaded` or `missing`, and `exp-load` is dispatched.
4. **A failure** (network, GraphQL error, invalid attributes): `node` becomes `null`, `cacheTags` `[]`, the rendered
   copy is removed, `data-state="error"`, and `exp-error` is dispatched.
5. **Disconnected**: the request on its way is aborted; its answer is dropped.

## The query

```ts
import { checkSelection, nodeQuery } from '@exponentialcms/query';
import { NODE_SELECTION } from '@exponentialcms/web-components';

// what <exp-node node-id="868" language="ger-DE" fields="owner { name }"> sends
const q = nodeQuery({ id: 868 }, `${NODE_SELECTION} ${checkSelection('owner { name }')}`, 'ger-DE');
console.log(q.document, q.variables);
```

Every value travels as a GraphQL variable. `fields` is part of the query text, after `checkSelection()`: braces must
balance, and comments, block strings and operations of its own are refused (`TypeError`, reported as `exp-error`).

## Finding the node

| Given | Query | Notes |
|---|---|---|
| `node-id` | `node(id:)` | digits only, 1 to 2147483647; `0`, `-1`, `1.5`, `abc`, 11 digits: `TypeError` |
| `url-alias` | `node(urlAlias:)` | `""` is the root node of the siteaccess |
| `remote-id` | `node(remoteId:)` | |
| none, or two | | `TypeError`: "needs exactly one of node-id, url-alias and remote-id" |

## The template

- Only the **first `<template>` child** is used; others are ignored.
- The clone is **appended** after the template; the template itself stays.
- A later answer removes exactly the nodes it appended last time and appends a new clone. Nodes you added yourself
  stay.
- Without a template, nothing is rendered; `node`, `cacheTags` and the events still work.
- Values are written with [`fillFields()`](api-reference.md#fillfields): text only.

## Scheduling and aborting

| Situation | Requests |
|---|---|
| element connected | 1 |
| several attributes changed in one task | 1 (the scheduled load runs once) |
| attribute changed while a request is on its way | the old one is aborted, a new one sent |
| attribute set to the same value | none |
| `reload()` | 1 |
| element disconnected | the request is aborted |
| element moved in the DOM (disconnect + connect) | aborted, then 1 new request |

## States

| `data-state` | `node` | Rendered copy |
|---|---|---|
| (absent) | `null` | none |
| `loading` | the previous | the previous |
| `loaded` | the node | the new copy |
| `missing` | `null` | none |
| `error` | `null` | none |

A node the visitor may not read answers `null`, exactly as one that does not exist: `missing`.

## Events

Both bubble, so one listener on `document` sees every element. `exp-load` fires for `missing` too, with
`node: null`.

## Limits

- No persisted queries: each element sends its query text (`execute()`), which the server does not keep in its
  response cache. For pages with heavy traffic, render on a server or cache in front ([performance.md](performance.md)).
- No batching between elements: ten `<exp-node>` elements are ten requests.
- Values are text: links, images and rich text go through `exp-load` and the other elements.
- No hydration of server-rendered output ([rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md)).
