# Changelog

All notable changes to this project will be documented in this file.

## Unreleased

- Added a new `testing` namespace (exported as `testing` from the package) that
  consolidates test-only affordances such as `createTestContext`, `resetAllMocks`,
  mock classes, and helper utilities. This makes test helpers easier to discover
  and encourages a single canonical import for model-generated tests.

- Deprecated legacy top-level test helper exports (e.g. `resetAllMocks`,
  `createTestContext`, `mockQuickPickResponse`, etc.). Legacy helpers remain
  available for now but forward to `testing.*` and emit a one-time
  `console.warn` to help consumers migrate.

### Migration

- Prefer `import { testing } from 'mock-vscode'` and call `testing.createTestContext()`
  and `testing.resetAllMocks()` in tests.
- Legacy top-level helpers will continue to work but will show a deprecation
  warning; they will be removed in a future major release.
