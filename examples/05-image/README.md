# 05: Images

**Shows:** `<exp-image>` with the `image` property and the attributes `alias`, `srcset-aliases`, `sizes`, `alt` and
`loading`.

```bash
npm run build && npm run examples -- 05
```

| Attribute | Default | |
|---|---|---|
| `alias` | `''` (nothing renders) | the image alias for `src` |
| `srcset-aliases` | none | aliases for the `srcset`, separated by spaces or commas |
| `sizes` | none | the `sizes` attribute; used only with a `srcset` |
| `alt` | none | the fallback when the image has no (or an empty) alternative text |
| `loading` | `lazy` | `eager` for an image above the fold; any other value is `lazy` |

The `<img>` always has `decoding="async"`. Width and height come from the server's variation. Ask for the aliases you
name in your query: `image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }`.
