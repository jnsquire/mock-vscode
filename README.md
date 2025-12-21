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

Optional: run tests inside the VS Code extension host (integration checks)

The repository includes helper files under `test/` to run the Jest suites inside a VS Code extension host, but this is not required for normal development.

To enable extension-host tests locally the project provides two helper scripts.

Install the harness and run the launcher:

```bash
# install the VS Code test harness dev dependency (optional)
npm run test:extension:install

# run the existing test launcher (downloads a VS Code build the first time)
npm run test:extension:run
```

If you prefer to manually install and run, the equivalent commands are:

```bash
npm install -D @vscode/test-electron
node ./test/runTest.js
```

This step is optional — `npm test` runs the unit tests without any VS Code runtime.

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

For convenience (and to reduce type casting in tests), some factory functions return concrete mock classes (for example `window.createTerminal()` returns `MockTerminal`). These implement the corresponding VS Code interfaces, but also expose additional test-only helpers.

### Typed watcher example

If you need to assert or trigger file-system events in tests, you can safely access the concrete mock watcher and fire events directly. Example:

```ts
import * as vscode from 'vscode';
import { asMockFileSystemWatcher } from './src/workspace';

const watcher = asMockFileSystemWatcher(
	vscode.workspace.createFileSystemWatcher('**/*')
);

// simulate a created file
watcher._fireCreate(vscode.Uri.file('/path/to/new-file.txt'));

// simulate a changed file
watcher._fireChange(vscode.Uri.file('/path/to/existing-file.txt'));

// simulate a deleted file
watcher._fireDelete(vscode.Uri.file('/path/to/deleted-file.txt'));
```

The `asMockFileSystemWatcher` helper is a safe type-assertion that returns the concrete `MockFileSystemWatcher` instance so tests can use the `_fire*` helpers without `as any` casts.

### Using the canonical `createTestContext()` fixture

`createTestContext()` returns a small bundle of the most-common test helpers so model-generated or copy-paste tests have a single, discoverable import. Example usage:

```ts
import { testing } from 'mock-vscode';

const ctx = testing.createTestContext();

beforeEach(() => testing.resetAllMocks());

it('works with an active editor', async () => {
	const editor = ctx.setupActiveEditor('const x = 1;', { languageId: 'javascript' });
	expect(editor.document.getText()).toContain('x = 1');
});

it('supports file system + openTextDocument', async () => {
	ctx.addMockFile('/tmp/file.ts', 'export const a = 1;');
	const doc = await ctx.workspace.openTextDocument(ctx.Uri.file('/tmp/file.ts'));
	expect(doc.getText()).toContain('export const a = 1');
});

it('mocks quick pick responses', async () => {
	ctx.mockQuickPickResponse('choice-a');
	const result = await ctx.window.showQuickPick(['choice-a', 'choice-b']);
	expect(result).toBe('choice-a');
});
```

This provides a small, stable surface that is easy for models to find and for tests to copy.

Migration note: The project now exposes a `testing` namespace that consolidates
common test helpers. Preferred usage is:

```ts
import { testing } from 'mock-vscode';

const ctx = testing.createTestContext();
beforeEach(() => testing.resetAllMocks());
```

Legacy top-level helpers (for example `resetAllMocks()` or `createTestContext()`)
are still available for now but are deprecated: they forward to the `testing`
namespace and will emit a one-time `console.warn` to help you migrate. They will
be removed in a future major release.

### Using with real extension code (Jest module mapping)

If your extension code imports the real VS Code module:

```ts
import * as vscode from 'vscode';
```

you can keep that code unchanged and have Jest resolve `vscode` to this mock package.

Add a `moduleNameMapper` entry in your extension's `jest.config.js`:

```js
module.exports = {
	// ... your existing Jest config
	moduleNameMapper: {
		'^vscode$': 'mock-vscode'
	}
};
```

Then in tests you can import your extension modules normally, and call `resetAllMocks()` in `beforeEach`:

```ts
import { testing } from 'mock-vscode';

beforeEach(() => testing.resetAllMocks());
```

If TypeScript complains that it cannot find module `vscode` while compiling tests, you can also add a `paths` mapping in your extension's `tsconfig.json`:

```jsonc
{
	"compilerOptions": {
		"baseUrl": ".",
		"paths": {
			"vscode": ["./node_modules/mock-vscode"]
		}
	}
}
```

## Contributing

- Use 4-space indentation (Prettier is configured).
- Add tests under `src/__tests__` and update TypeDoc comments when adding APIs.
- Run the formatter and tests before submitting PRs.

## License

MIT
