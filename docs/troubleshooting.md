# Troubleshooting

**What this is.** Symptoms, causes and fixes for the elements. **When to use it.** Something does not show.

Quick example, the first check in the browser console:

```js
console.log(customElements.get('exp-node'), document.querySelector('exp-node')?.getAttribute('data-state'));
```

`undefined` means the elements are not defined; otherwise the state tells you where to look.

| Symptom | Cause | Fix |
|---|---|---|
| nothing happens, no `data-state` | `defineExponentialElements()` was not called, or the module failed to load | check the console and the network tab; `customElements.get('exp-node')` |
| `data-state="error"`, `TypeError` "needs exactly one of node-id, url-alias and remote-id" | none or two of them | set exactly one |
| `TypeError` "node-id is a number from 1 to 2147483647" | not digits, 0, too large | use the location (node) id |
| `TypeError` from `fields` | unbalanced braces, a `#` comment, a `"""` string, or `query`/`mutation` in it | fix the selection |
| `error` with `ExponentialGraphQLError` `VALIDATION` | a field in `fields` does not exist on that type (naming style, `_field` suffix, missing fragment) | `... on <class> { field }`; check the schema |
| `data-state="missing"` | wrong alias (no leading `/`), wrong siteaccess, hidden, or not readable anonymously | try the alias in the GraphQL playground as anonymous |
| a CORS error in the console | the site does not allow your origin | `AllowedOrigins[]` in the siteaccess's `rest.ini` |
| `cacheTags` always `[]` | CORS does not expose `X-Exponential-Cache-Tags` | `ExposedHeaders[]` |
| the template stays empty but `loaded` | `data-exp-field` path does not match (case, nesting) or the value is an object | log `element.node`; use a path to a string |
| rich text shows nothing | the XML attribute was not escaped, or the XML is malformed (`data-state="error"` and an `exp-error` with an `XmlParseError`) | set the `xml` property from script; listen to `exp-error` |
| rich text links are plain text | no `resolveLink`, or it returned `undefined`, or an unsafe scheme | pass `resolveLink` |
| `<exp-image>` is empty | `alias` not among the `variations` you asked for, or an unsafe URL | ask for the alias in the query |
| the browser loads a server-rendered `<exp-node>` again | its attributes differ from those the server rendered for, or the HTML lost the `data-exp-*` attributes or `exp-rendered` comments (an HTML minifier that strips comments) | keep comments and attributes; see [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md#hydration) |
| `Error` "is defined already by another element class" | another library uses `exp-node` (or your prefix) | choose another `prefix` |
| the second `defineExponentialElements()` uses the wrong site | a second call with the same prefix is a no-op | use another prefix for the second site |
| `ExponentialRateLimitError` on busy pages | anonymous requests share a per-IP budget | fewer elements, server rendering, a public read key |
| `ExponentialShieldChallengeError` | the request shield wants a browser check for `/api/**` | exempt `/api/**` from the check |
