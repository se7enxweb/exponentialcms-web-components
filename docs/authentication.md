# Authentication

**What this is.** Who the elements' requests run as, and why that is almost always the anonymous user. **When to use
it.** Before you give the elements a client.

Quick example, the right client for a public page:

```ts
import { createClient } from '@exponentialcms/client';
import { defineExponentialElements } from '@exponentialcms/web-components';

defineExponentialElements({ client: createClient({ url: 'https://www.example.com', siteaccess: 'site' }) }); // anonymous
```

## The rule

The elements run in the visitor's browser. Everything they hold is readable by the visitor: the page source, the
bundle, the network tab. So:

| Client | Use in the elements? |
|---|---|
| anonymous (no `auth`) | **yes**: reads what the role *Anonymous* may read |
| a public read key (`exp:graphql:keys --create --public --scope=graphql:read`) | yes, when anonymous rate limits are too tight: read-only, limited siteaccesses, own rate limit |
| a visitor's own OAuth token (`bearerToken`) | yes, for signed-in areas; the visitor's own rights |
| a personal API key | **never**: anybody could copy it and act as its owner |

The package does no authentication of its own: it calls `client.execute()` of the client you pass, which adds
whatever its `auth` strategy says. See `@exponentialcms/client` for the strategies.

## Signed-in areas

```ts
import { bearerToken, createClient } from '@exponentialcms/client';
import { defineExponentialElements } from '@exponentialcms/web-components';

declare function currentAccessToken(): string;
defineExponentialElements({
  client: createClient({ url: 'https://www.example.com', auth: bearerToken(() => currentAccessToken()) }),
  prefix: 'member', // <member-node>: a separate set of elements for the signed-in part
});
```

## What the visitor sees

Content the user may not read is `null`: `<exp-node>` shows `data-state="missing"`, the same as a node that does not
exist. There is no "forbidden" state for reads, by design of the server.
