/**
 * Testing namespace - consolidated test-only affordances
 */

import * as TestUtils from '../testUtils';
import {
    MockFileSystem,
    isMockFileSystem,
    asMockFileSystem,
    MockFileSystemWatcher,
    isMockFileSystemWatcher,
    asMockFileSystemWatcher,
} from '../workspace';
import {
    MockOutputChannel,
    MockStatusBarItem,
    MockTerminal,
    isMockOutputChannel,
    asMockOutputChannel,
    isMockStatusBarItem,
    asMockStatusBarItem,
    isMockTerminal,
    asMockTerminal,
} from '../window';
import { MockTextEditor } from '../textEditor';
import { MockTextDocument } from '../textDocument';
import { MockExtensionContext } from '../extensions';
import {
    EventEmitter,
    MockDisposable,
    CancellationTokenSource,
    CancellationTokenNone,
} from '../events';
import { Uri } from '../uri';
import { Position, Range, Selection } from '../position';

export const createTestContext = TestUtils.createTestContext;
export type { TestContext } from '../testUtils';

export const resetAllMocks = TestUtils.resetAllMocks;
export const createMockWorkspace = TestUtils.createMockWorkspace;
export const createMockTextDocument = TestUtils.createMockTextDocument;
export const createMockTextEditor = TestUtils.createMockTextEditor;
export const createMockExtensionContext = TestUtils.createMockExtensionContext;
export const setupActiveEditor = TestUtils.setupActiveEditor;
export const mockQuickPickResponse = TestUtils.mockQuickPickResponse;
export const mockInputBoxResponse = TestUtils.mockInputBoxResponse;
export const mockMessageResponse = TestUtils.mockMessageResponse;
export const addMockFile = TestUtils.addMockFile;
export const getCommandExecutionLog = TestUtils.getCommandExecutionLog;
export const clearCommandExecutionLog = TestUtils.clearCommandExecutionLog;
export const wasCommandExecuted = TestUtils.wasCommandExecuted;
export const getCommandCalls = TestUtils.getCommandCalls;
export const waitForEvent = TestUtils.waitForEvent;
export const spyOnEvent = TestUtils.spyOnEvent;
export const createMockCancellationToken = TestUtils.createMockCancellationToken;

// Re-export mock classes and helpers
export {
    MockFileSystem,
    isMockFileSystem,
    asMockFileSystem,
    MockFileSystemWatcher,
    isMockFileSystemWatcher,
    asMockFileSystemWatcher,
    MockOutputChannel,
    MockStatusBarItem,
    MockTerminal,
    isMockOutputChannel,
    asMockOutputChannel,
    isMockStatusBarItem,
    asMockStatusBarItem,
    isMockTerminal,
    asMockTerminal,
    MockTextEditor,
    MockTextDocument,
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

export default {
    createTestContext,
    resetAllMocks,
};
