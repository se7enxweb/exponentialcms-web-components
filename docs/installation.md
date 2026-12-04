# Installation

**What this is.** How to add `@exponentialcms/web-components` and its peers to a project, with each package manager,
bundler-free pages, and the runtimes it works in. **When to use it.** Setting up a project.

Quick example:

```bash
npm install @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/web-components
```

## Package managers

| Tool | Command |
|---|---|
| npm | `npm install @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/web-components` |
| pnpm | `pnpm add @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/web-components` |
| Yarn | `yarn add @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/web-components` |
| Bun | `bun add @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/web-components` |
| Deno | `deno add npm:@exponentialcms/web-components npm:@exponentialcms/client npm:@exponentialcms/query npm:@exponentialcms/richtext` |

| Dependency | Kind | Why |
|---|---|---|
| `@exponentialcms/client` | peer | the client you pass in; `imageAttributes()` for `<exp-image>` |
| `@exponentialcms/query` | peer | `nodeQuery()` and `checkSelection()` for `<exp-node>` |
| `@exponentialcms/richtext` | peer | `parseRichText()` and `toHtml()` for `<exp-richtext>` |

The package itself has no runtime dependency of its own.

### Before the first npm release

Install all four from GitHub. Each builds itself on install (`prepare`):

```bash
npm install github:se7enxweb/exponentialcms-web-components github:se7enxweb/exponentialcms-client \
  github:se7enxweb/exponentialcms-query github:se7enxweb/exponentialcms-richtext
```

Pin commits for reproducible builds (`github:se7enxweb/exponentialcms-web-components#<commit>`).

## Pages without a bundler

The module and its peers are ES modules. An import map lets a plain page load them from wherever you host the built
`dist/esm/` files:

```html
<script type="importmap">
{ "imports": {
  "@exponentialcms/client": "/vendor/exponentialcms-client/index.js",
  "@exponentialcms/query": "/vendor/exponentialcms-query/index.js",
  "@exponentialcms/richtext": "/vendor/exponentialcms-richtext/index.js",
  "@exponentialcms/web-components": "/vendor/exponentialcms-web-components/index.js"
} }
</script>
<script type="module">
  import { createClient } from '@exponentialcms/client';
  import { defineExponentialElements } from '@exponentialcms/web-components';
  defineExponentialElements({ client: createClient({ url: 'https://www.example.com' }) });
</script>
```

## Runtimes

| Runtime | Tested in CI | Notes |
|---|---|---|
| Node.js 20, 22, 24 with linkedom | yes, every push | the tests and the examples run there |
| happy-dom | no | the `window` option accepts any DOM with custom elements |
| Chrome, Edge, Firefox, Safari (current) | no | custom elements, templates, shadow roots and `queueMicrotask` are standard |
| Server rendering (Node with linkedom) | yes (example 08) | light DOM only, see [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md) |

## Module formats

| Import | Resolves to |
|---|---|
| `import ... from '@exponentialcms/web-components'` | `dist/esm/index.js` |
| `require('@exponentialcms/web-components')` | `dist/cjs/index.js` |

`sideEffects: false`: the module defines nothing on import, so bundlers may drop what you do not use.

## TypeScript

Include the `DOM` library (`"lib": ["ES2022", "DOM", "DOM.Iterable"]`): the element types extend `HTMLElement`.
