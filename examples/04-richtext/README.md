# 04: Rich text

**Shows:** `<exp-richtext>` with the `xml` attribute, the `xml` property, the `document` property, the `shadow`
attribute, `resolveLink`, unsafe links dropped, and properties set before the elements were defined.

```bash
npm run build && npm run examples -- 04
```

- The element renders `toHtml()` of `@exponentialcms/richtext`, which escapes every text and attribute and keeps only
  links with a safe scheme. Setting `innerHTML` to that output is safe.
- `xml` wins over the attribute; setting `document` uses a tree you parsed yourself.
- With `shadow`, the content goes into an open shadow root, once and for good: removing the attribute later does not
  move it back.
- Malformed XML never throws: the element renders nothing, sets `data-state="error"` and dispatches `exp-error`
  (bubbling, composed) with the `XmlParseError` in `detail.error`. The next valid `xml` or `document` renders again
  and removes `data-state`.
