# 01: Quick start

Defines the three elements and lets an `<exp-node>` load a node by URL alias and fill its template.

**Shows:** `defineExponentialElements()`, `<exp-node url-alias>`, `<template>` with `data-exp-field`, `data-state`.

```bash
npm run build && npm run examples -- 01
```

In a page you leave out `window` (the browser's is used) and `fetch` (the client talks to your site):

```html
<script type="module">
  import { createClient } from '@exponentialcms/client';
  import { defineExponentialElements } from '@exponentialcms/web-components';
  defineExponentialElements({ client: createClient({ url: 'https://www.example.com' }) });
</script>
<exp-node url-alias="about"><template><h1 data-exp-field="name"></h1></template></exp-node>
```

The site must allow your page's origin (CORS) when the page is on another host.
