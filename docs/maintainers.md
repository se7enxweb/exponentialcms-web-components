# Maintainer guide

**What this is.** How `@exponentialcms/web-components` is built, tested, documented and released, and how to add an
element, an attribute or a field. **When to use it.** Before a pull request, and before a release.

Quick example, the local check that CI runs:

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run check:cjs && npm run docs:check && npm run examples && npm pack --dry-run
```

## Architecture

```text
src/
  index.ts      the public API
  elements.ts   defineExponentialElements(): the three element classes, made from the given window's HTMLElement
  fields.ts     fillFields() and valueAt()
test/           unit tests (node:test) with linkedom and a hand-driven client
contract/       <exp-node> against a real test site
examples/       runnable examples; _mock/ holds the mock site, the content and the DOM helper
scripts/        build, tests, API reference, doc check, examples runner
docs/           these pages; api-reference.md is generated
```

Design rules:

- **No DOM on import.** Classes are created inside `defineExponentialElements()` from `options.window.HTMLElement`,
  so the module loads on servers and in tests with their own DOM.
- **Text, never markup**, from answers; HTML only from `toHtml()`.
- **The peers do the work:** `nodeQuery()`/`checkSelection()` (query), `toHtml()` (richtext), `imageAttributes()`
  (client). Fixes to those belong there.
- **State outside instances** for `<exp-richtext>` and `<exp-image>` (WeakMaps), because setters can run during an
  upgrade before class fields exist.
- **Idempotent definition:** classes carry `Symbol.for('exponentialcms.web-components.kind')`; a second copy of the
  package recognizes them.

## Build and CI

| Script | Does |
|---|---|
| `build` | ESM and CommonJS to `dist/` |
| `typecheck`, `lint`, `test` | as usual; tests use linkedom |
| `check:cjs` | the CommonJS build loads |
| `test:contract` | against `EXPONENTIAL_CONTRACT_URL` (a test site only) |
| `docs:api` | regenerates `docs/api-reference.md` from TSDoc |
| `docs:check` | fails on a stale reference or an export without `@example`; type-checks every TypeScript block, parses JS and JSON, counts HTML/CSS |
| `examples` | compiles and runs `examples/*/main.ts` |

CI (`.github/workflows/ci.yml`) calls the shared workflow `se7enxweb/exponentialcms-ci` `package-ci.yml`, which runs
each of these scripts when `package.json` has it, on Node 20, 22 and 24. Run builds niced on shared hosts.

## Adding things

**An attribute of `<exp-node>`:** add it to `observedAttributes`, read it in `#load()` (as a variable, never into query
text), document it in [configuration.md](configuration.md) and [elements.md](elements.md), add an example.

**A new element:** add a class inside `defineExponentialElements()`, its name to `names` and to the `plan` (so the
conflict check covers it), an exported interface, TSDoc with `@example`, a page, an example. A new element name is a
minor change; renaming one is major.

**A new field in `NODE_SELECTION`:** a minor change, but every request grows; it must exist on the `Content`
interface of every Exponential 6 version supported.

**A new datatype or field of the server:** nothing here; templates read any path. Its rendering belongs in richtext
or client helpers. Regenerating from the schema is the job of `@exponentialcms/codegen`.

## Documentation rules

Every export has TSDoc with a `ts` `@example`; every page opens with *What this is / When to use it* and a quick
example; every code block names its language; terms follow [glossary.md](glossary.md).

## Release checklist

1. Choose the version by [upgrading.md](upgrading.md); check existing tags and npm versions first.
2. Bump `package.json` and the `CHANGELOG.md` heading in one commit.
3. Full check on a clean checkout; CI green on `main`.
4. `npm pack` and inspect: `dist/`, `src/`, `docs/`, README, the four licence files, CHANGELOG.
5. A maintainer tags `v<version>`, publishes, and creates the GitHub release. Versions and tags are permanent:
   never move a tag or re-publish a version.
