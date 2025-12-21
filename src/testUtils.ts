/**
 * Test Utilities - Helper functions and reset functionality for testing
 */

import { commands } from './commands';
import { window } from './window';
import { workspace } from './workspace';
import { languages } from './languages';
import { extensions } from './extensions';
import { env } from './env';
import { debug } from './debug';
import { tasks } from './tasks';
import { authentication } from './authentication';
import { chat } from './chat';
import { comments } from './comments';
import { l10n } from './l10n';
import { lm } from './lm';
import { notebooks } from './notebooks';
import { scm } from './scm';
import { tests } from './tests';
import { Uri } from './uri';
import { Position, Range, Selection } from './position';
import { MockTextDocument, createMockTextDocument } from './textDocument';
import { MockTextEditor, createMockTextEditor } from './textEditor';
import { MockExtensionContext } from './extensions';
import {
    EventEmitter,
    MockDisposable,
    CancellationTokenSource,
    CancellationTokenNone,
} from './events';

/**
 * Reset all mock state - useful to call in beforeEach/afterEach
 */
export function resetAllMocks(): void {
    commands._reset();
    window._reset();
    workspace._reset();
    languages._reset();
    extensions._reset();
    env._reset();
    debug._reset();
    tasks._reset();
    authentication._reset();
    chat._reset();
    comments._reset();
    l10n._reset();
    lm._reset();
    notebooks._reset();
    scm._reset();
    tests._reset();
}

/**
 * Create a mock workspace with folders
 */
export function createMockWorkspace(options: {
    folders?: Array<{ uri: Uri | string; name?: string }>;
    name?: string;
    workspaceFile?: Uri | string;
}): void {
    if (options.folders) {
        for (const folder of options.folders) {
            const uri =
                typeof folder.uri === 'string' ? Uri.file(folder.uri) : folder.uri;
            workspace._addWorkspaceFolder(uri, folder.name);
        }
    }

    if (options.name) {
        workspace._setName(options.name);
    }

    if (options.workspaceFile) {
        const uri =
            typeof options.workspaceFile === 'string'
                ? Uri.file(options.workspaceFile)
                : options.workspaceFile;
        workspace._setWorkspaceFile(uri);
    }
}

/**
 * Create a mock text document with content
 */
export { createMockTextDocument };

/**
 * Create a mock text editor with document
 */
export { createMockTextEditor };

/**
 * Create a mock extension context
 */
export function createMockExtensionContext(options?: {
    extensionId?: string;
    extensionUri?: Uri | string;
}): MockExtensionContext {
    return new MockExtensionContext({
        extensionId: options?.extensionId,
        extensionUri: options?.extensionUri
            ? typeof options.extensionUri === 'string'
                ? Uri.file(options.extensionUri)
                : options.extensionUri
            : undefined,
    });
}

/**
 * Set up the window with a text editor
 */
export function setupActiveEditor(
    content: string,
    options?: {
        languageId?: string;
        uri?: Uri | string;
        selection?: Selection;
    }
): MockTextEditor {
    const uri = options?.uri
        ? typeof options.uri === 'string'
            ? Uri.file(options.uri)
            : options.uri
        : undefined;

    const document = createMockTextDocument(content, {
        uri,
        languageId: options?.languageId,
    });

    const editor = createMockTextEditor(document, {
        selection: options?.selection,
    });

    workspace._addTextDocument(document);
    window._setActiveTextEditor(editor);
    window._setVisibleTextEditors([editor]);

    return editor;
}

/**
 * Configure quick pick to return a specific response
 */
export function mockQuickPickResponse<T>(response: T | undefined): void {
    window._setQuickPickResponse(response);
}

/**
 * Configure input box to return a specific response
 */
export function mockInputBoxResponse(response: string | undefined): void {
    window._setInputBoxResponse(response);
}

/**
 * Configure message dialogs to return specific responses
 */
export function mockMessageResponse(message: string, response: any): void {
    window._setMessageResponse(message, response);
}

/**
 * Add a file to the mock file system
 */
export function addMockFile(uri: Uri | string, content: string): void {
    const fileUri = typeof uri === 'string' ? Uri.file(uri) : uri;
    workspace._getFileSystem()._addFile(fileUri, content);
}

/**
 * Get command execution log
 */
export function getCommandExecutionLog(): Array<{ command: string; args: any[] }> {
    return commands._getExecutionLog();
}

/**
 * Clear command execution log
 */
export function clearCommandExecutionLog(): void {
    commands._clearExecutionLog();
}

/**
 * Check if a command was executed
 */
export function wasCommandExecuted(command: string): boolean {
    return commands._getExecutionLog().some((log) => log.command === command);
}

/**
 * Get all calls to a specific command
 */
export function getCommandCalls(command: string): any[][] {
    return commands
        ._getExecutionLog()
        .filter((log) => log.command === command)
        .map((log) => log.args);
}

/**
 * Wait for an event to fire
 */
export function waitForEvent<T>(
    event: import('./events').Event<T>,
    timeout?: number
): Promise<T> {
    return new Promise((resolve, reject) => {
        const timer = timeout
            ? setTimeout(() => {
                  disposable.dispose();
                  reject(new Error('Event timeout'));
              }, timeout)
            : undefined;

        const disposable = event((e) => {
            if (timer) clearTimeout(timer);
            disposable.dispose();
            resolve(e);
        });
    });
}

/**
 * Create a spy on an event
 */
export function spyOnEvent<T>(event: import('./events').Event<T>): {
    calls: T[];
    dispose: () => void;
} {
    const calls: T[] = [];
    const disposable = event((e) => calls.push(e));

    return {
        calls,
        dispose: () => disposable.dispose(),
    };
}

/**
 * Create a mock cancellation token that can be triggered
 */
export function createMockCancellationToken(): {
    token: import('./events').CancellationToken;
    cancel: () => void;
    dispose: () => void;
} {
    const source = new CancellationTokenSource();
    return {
        token: source.token,
        cancel: () => source.cancel(),
        dispose: () => source.dispose(),
    };
}

/**
 * Create a canonical test context bundling common test helpers.
 * Useful as a single import for model-generated tests.
 */
export function createTestContext() {
    return {
        resetAllMocks,
        window,
        workspace,
        createMockTextDocument,
        createMockTextEditor,
        createMockExtensionContext,
        setupActiveEditor,
        addMockFile,
        mockQuickPickResponse,
        mockInputBoxResponse,
        mockMessageResponse,
        getCommandExecutionLog,
        clearCommandExecutionLog,
        waitForEvent,
        spyOnEvent,
        createMockCancellationToken,
        Uri,
    } as TestContext;
}

export type TestContext = {
    resetAllMocks: typeof resetAllMocks;
    window: typeof window;
    workspace: typeof workspace;
    createMockTextDocument: typeof createMockTextDocument;
    createMockTextEditor: typeof createMockTextEditor;
    createMockExtensionContext: typeof createMockExtensionContext;
    setupActiveEditor: typeof setupActiveEditor;
    addMockFile: typeof addMockFile;
    mockQuickPickResponse: typeof mockQuickPickResponse;
    mockInputBoxResponse: typeof mockInputBoxResponse;
    mockMessageResponse: typeof mockMessageResponse;
    getCommandExecutionLog: typeof getCommandExecutionLog;
    clearCommandExecutionLog: typeof clearCommandExecutionLog;
    waitForEvent: typeof waitForEvent;
    spyOnEvent: typeof spyOnEvent;
    createMockCancellationToken: typeof createMockCancellationToken;
    Uri: typeof Uri;
};

// Re-export commonly used test utilities
export {
    MockTextDocument,
    MockTextEditor,
    MockExtensionContext,
    EventEmitter,
    MockDisposable,
    CancellationTokenSource,
    CancellationTokenNone,
    Uri,
    Position,
    Range,
    Selection,
};
