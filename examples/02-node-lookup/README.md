# 02: Finding a node

**Shows:** the attributes `node-id`, `url-alias` (`""` is the root), `remote-id`, `language` and `fields`;
`NODE_SELECTION`; batching of attribute changes; `reload()`.

```bash
npm run build && npm run examples -- 02
```

| Attribute | Value | Notes |
|---|---|---|
| `node-id` | 1 to 2147483647 | a GraphQL `Int`; anything else is an error |
| `url-alias` | `about/company`; `""` for the root of the siteaccess | |
| `remote-id` | the location's remote id | |
| `language` | an Exponential locale, `ger-DE` | the siteaccess's choice is used when the node has no such translation |
| `fields` | a selection, `owner { name } ... on ng_article { title }` | added to `NODE_SELECTION`; checked by `checkSelection()` |

Exactly one of `node-id`, `url-alias` and `remote-id` must be present (example 03 shows the error otherwise).
