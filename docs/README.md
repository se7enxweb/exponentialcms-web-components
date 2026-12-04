# Documentation of @exponentialcms/web-components

**What this is.** The map of every page about `@exponentialcms/web-components`: framework-free custom elements that
show Exponential content in any page. **When to use it.** Start here.

Quick example:

```html
<exp-node url-alias="about"><template><h1 data-exp-field="name"></h1></template></exp-node>
```

## Start here

| You are | Read, in this order |
|---|---|
| **new to Exponential or to this package** | [getting-started.md](getting-started.md), [exponential-background.md](exponential-background.md), [examples 01 to 04](../examples/README.md), [glossary.md](glossary.md) |
| **a front-end or framework developer** | [elements.md](elements.md), [configuration.md](configuration.md), [richtext.md](richtext.md), [images.md](images.md), [styling.md](styling.md), [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md), [testing.md](testing.md) |
| **operations** (the site, CORS, load) | [security.md](security.md), [authentication.md](authentication.md), [performance.md](performance.md), [caching.md](caching.md), [troubleshooting.md](troubleshooting.md) |
| **a maintainer** | [maintainers.md](maintainers.md), [api-reference.md](api-reference.md), [upgrading.md](upgrading.md) |

## All pages

| Page | What it covers |
|---|---|
| [getting-started.md](getting-started.md) | the first hour, step by step |
| [guide.md](guide.md) | a one-page tour of the three elements |
| [installation.md](installation.md) | package managers, import maps, runtimes, module formats |
| [configuration.md](configuration.md) | every option, attribute, property and event |
| [elements.md](elements.md) | `<exp-node>` in depth: lifecycle, query, template, scheduling, states |
| [richtext.md](richtext.md) | `<exp-richtext>` in depth |
| [images.md](images.md) | `<exp-image>` in depth |
| [styling.md](styling.md) | CSS for states, templates, rich text, shadow roots, images |
| [authentication.md](authentication.md) | which client a page may hold |
| [errors-and-retries.md](errors-and-retries.md) | every failure and how it shows |
| [caching.md](caching.md) | what is cached, cache tags, a page-level cache |
| [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md) | server rendering, static builds, hydration, declarative shadow DOM |
| [i18n.md](i18n.md) | languages and siteaccesses |
| [testing.md](testing.md) | linkedom, the mock site, stand-in clients |
| [security.md](security.md) | what the package does, what you must do |
| [performance.md](performance.md) | requests, rendering, bundle size |
| [troubleshooting.md](troubleshooting.md), [faq.md](faq.md) | help |
| [api-reference.md](api-reference.md) | every export, generated from TSDoc |
| [exponential-background.md](exponential-background.md) | the server the elements talk to |
| [glossary.md](glossary.md), [upgrading.md](upgrading.md), [maintainers.md](maintainers.md) | terms, policy, development |

Every TypeScript block in these pages is compiled in CI against the built package; HTML and CSS blocks are counted.
