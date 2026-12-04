# Security

**What this is.** The security model of the elements: what they do to keep a page safe, and what stays your job.
**When to use it.** Before going live, and when reviewing markup that uses the elements.

Quick example, the three rules:

```html
<!-- 1. an anonymous client (no key in a page) -->
<!-- 2. `fields` only in your own markup, never from user or editor content -->
<exp-node url-alias="about" fields="owner { name }"><template><h1 data-exp-field="name"></h1></template></exp-node>
<!-- 3. CORS on the site allows exactly your page's origin -->
```

## What the package does

| Risk | Protection |
|---|---|
| a field value with markup (`<img onerror>`) | templates are filled with `textContent`: markup stays text |
| prototype tricks in paths (`constructor`, `__proto__`) | `valueAt()` reads own properties only |
| objects and arrays written into the page | only strings, numbers and booleans are written |
| attribute values in the query | every value is a GraphQL variable |
| a broken or hostile `fields` | `checkSelection()`: balanced braces, no comments, no block strings, no operation of its own |
| HTML from rich text | `toHtml()` escapes every text and attribute and keeps only links with a safe scheme |
| `javascript:` or `data:` images | `imageAttributes()` renders nothing for them |
| out-of-range node ids | refused before sending (`node-id` 1 to 2147483647) |
| late answers after a change | aborted and dropped: an old node never replaces a newer one |
| two copies of the package | element classes are marked; a second definition is a no-op or a clear error |

## What remains your job

- **The client.** Anonymous, a public read key, or a visitor's own token. Never a personal API key: see
  [authentication.md](authentication.md).
- **`fields` is query text.** The check keeps the query well-formed, not harmless: it could ask for any field the
  client's user may read. Put `fields` only in markup you write. Never build it from URL parameters, form input or
  CMS content.
- **Attributes from untrusted HTML.** If editors can write HTML that contains `<exp-node>`, they choose what is
  loaded. Strip these elements from untrusted HTML, or render it with another prefix nobody can guess.
- **Your `exp-load` listeners.** A template writes text, but your listener may write HTML. Escape values, and use
  `safeRedirectPath()` / `safeImageUrl()` of the client for addresses.
- **`resolveLink`.** It returns addresses that become `href`s: return paths of your site only.
- **CORS.** Allow exact origins in the siteaccess's `rest.ini`, never `*`.
- **Content Security Policy.** The elements use no inline script or eval. `<exp-richtext>` sets `innerHTML`, which a
  Trusted Types policy (`require-trusted-types-for 'script'`) would block: add a policy for it, or do not use
  Trusted Types enforcement on those pages.

## Reporting a vulnerability

Report privately to the maintainers (the repository's security policy on GitHub, or info@se7enx.com).
