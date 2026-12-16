# Changelog

## 1.0.3 (2026-12-10)

- Updated: Published from GitHub Actions with npm provenance: the package page on npmjs.com links the commit
  and the workflow run that built this version. The code is the same as in 1.0.2.

## 1.0.2 (2026-12-09)

The first release on npm. The GitHub tag v1.0.0 marks an earlier state of this work and was never published
to npm; everything since the start of the package is listed here.

- Added: `defineExponentialElements()` takes `renderEmbed`, `renderCustom` and `headingOffset`, so `<exp-richtext>`
  can render embedded objects and custom tags and shift heading levels; before, embeds always rendered nothing.
- Updated: README follows the package standard (install, quick start, API reference, configuration, errors,
  runtime compatibility with what CI really tests, security, related packages, documentation, contributing).
- Updated: The license expression is `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`, in that order everywhere.
  LICENSING.md explains the choice, the texts are in the root (LICENSE-*) and in LICENSES/ with REUSE.toml, so
  GitHub and npm both detect the licenses.
- Added: CONTRIBUTING.md, and the release workflow: a tag `v<version>` on main publishes the package to npm with
  provenance after the release gates (metadata, license, docs, npm pack contents, publint, Are the types wrong?).
- Updated: `<exp-richtext>` no longer throws on malformed XML: it renders nothing, sets `data-state="error"` and
  dispatches a bubbling, composed `exp-error` with the `XmlParseError`.
- Added: hydration: `<exp-node>` marks its copy with `exp-rendered` comments and writes `data-exp-key`,
  `data-exp-node` and `data-exp-cache-tags`; a browser that defines the elements on server-rendered HTML takes the
  result over (no request, no second copy, `exp-load` with `hydrated: true`) unless the attributes changed.
- Added: `declarativeShadowDom` option: on a server, `<exp-richtext shadow>` writes a `<template shadowrootmode="open">`;
  in the browser the element renders into an existing declarative shadow root.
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
