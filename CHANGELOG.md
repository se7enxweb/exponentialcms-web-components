# Changelog

## 1.0.0 (not released yet)

- Updated: documentation: a guide per topic, deep dives on each element and on styling, an API reference generated
  from TSDoc with an example for every export, and 8 runnable examples; CI type-checks every code block and runs the
  examples.
- Added: `defineExponentialElements()`: registers `<exp-node>`, `<exp-richtext>` and `<exp-image>` (with a prefix of
  your choice), once.
- Added: `<exp-node>`: a node by id, URL alias or remote id with a fixed safe selection and checked extra fields, its
  template filled with text only, `exp-load` and `exp-error` events, requests aborted on change and disconnect.
- Added: `<exp-richtext>`: the escaped output of `toHtml()` in the light DOM or a shadow root.
- Added: `<exp-image>`: an image alias with a srcset through `imageAttributes()`.
- Added: `fillFields()` and `valueAt()`, and a contract test of `<exp-node>` against a real site
  (`npm run test:contract` with `EXPONENTIAL_CONTRACT_URL`).
