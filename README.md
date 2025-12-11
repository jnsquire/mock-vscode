# mock-vscode

![CI](https://github.com/jnsquire/mock-vscode/actions/workflows/ci.yml/badge.svg)

TypeScript mock of the Visual Studio Code extension API for unit tests and development.

This repository provides lightweight mock implementations of many top-level `vscode` namespaces (commands, window, workspace, languages, extensions, env, debug, tasks, notebooks, lm, chat, scm, tests, authentication, comments, l10n, etc.) together with test affordances and Jest tests.

## Quick start

Install dependencies:

```bash
npm install
```

Run the test suite:

```bash
npm test
```

Build (type check + bundle):

```bash
npm run build
```

Format the code (Prettier):

```bash
npm run format
```

Run ESLint autofix:

```bash
npm run lint:fix
```

Generate documentation (TypeDoc):

```bash
npm run docs
```

## Usage

Import the mocks from `src` in tests or test helpers. Example:

```ts
import { languages, createMockTextDocument } from 'mock-vscode';

const doc = createMockTextDocument('const x = 1;', { languageId: 'javascript' });
const collection = languages.createDiagnosticCollection('tests');
```

Note: the library exposes test affordances (methods prefixed with `_`) such as `_reset()`, `_get*()` and `_createMock*()` to make unit testing predictable.

## Contributing

- Use 4-space indentation (Prettier is configured).
- Add tests under `src/__tests__` and update TypeDoc comments when adding APIs.
- Run the formatter and tests before submitting PRs.

## License

MIT
