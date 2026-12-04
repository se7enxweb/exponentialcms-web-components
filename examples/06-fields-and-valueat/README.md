# 06: fillFields and valueAt

**Shows:** `fillFields()` and `valueAt()`, the template filling of `<exp-node>`, used on their own (for markup you
render yourself from an answer).

```bash
npm run build && npm run examples -- 06
```

| Value | Written as |
|---|---|
| string | the string, as text |
| number, boolean | `String(value)` |
| `null`, `undefined`, object, array, missing | nothing: the element is emptied |

Paths read **own** properties only, so `constructor`, `__proto__` and other inherited names give nothing.
