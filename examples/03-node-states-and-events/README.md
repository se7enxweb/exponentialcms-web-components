# 03: States and events

**Shows:** `data-state`, the `exp-load` and `exp-error` events (`ExpLoadDetail`, `ExpErrorDetail`), `node`,
`cacheTags`, and what happens to the rendered template on `missing` and `error`.

```bash
npm run build && npm run examples -- 03
```

| `data-state` | When | Rendered template | Event |
|---|---|---|---|
| (none) | before the first request starts (a microtask after connecting) | none | |
| `loading` | a request is on its way | the previous one stays | |
| `loaded` | the answer has a node | the template, filled | `exp-load` |
| `missing` | the answer's node is `null`: not there, or not readable for this visitor | removed | `exp-load` with `node: null` |
| `error` | the request failed, or the attributes or `fields` are invalid | removed | `exp-error` |

Style the states with CSS: `exp-node[data-state="loading"] { opacity: .5 }`.
