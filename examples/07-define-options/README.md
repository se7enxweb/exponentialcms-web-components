# 07: Define options

**Shows:** `defineExponentialElements()` with `prefix` and `window`, its return value, a second call, a conflicting
name, an invalid prefix, and a window without custom elements.

```bash
npm run build && npm run examples -- 07
```

| Case | Result |
|---|---|
| first call | the three elements are defined; returns `{ node, richtext, image }` |
| same prefix again | no-op; the elements keep the client of the first call; returns the same names |
| a name held by another class | `Error` "... is defined already by another element class"; **none** of the three is defined |
| prefix not `^[a-z][a-z0-9]*(-[a-z0-9]+)*$` | `TypeError` |
| no `customElements` or `HTMLElement` | `TypeError` "No custom elements here: pass options.window" |
