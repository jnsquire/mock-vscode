/**
 * Deprecated legacy top-level test helpers.
 * These forward to the `testing` namespace and emit a one-time console.warn
 * when invoked to help consumers migrate.
 */

import * as testing from './testing';

const warned = new Set<string>();
function warnOnce(name: string, alt?: string) {
    if (warned.has(name)) return;
    warned.add(name);
    const msg = `\`mock-vscode\`: '${name}' is deprecated; use '${alt ?? `testing.${name}`} ' instead.`;
    // Use console.warn so tests still run but users see migration hint
    // eslint-disable-next-line no-console
    console.warn(msg);
}

/** @deprecated Use `testing.resetAllMocks` */
export function resetAllMocks(): void {
    warnOnce('resetAllMocks', 'testing.resetAllMocks');
    return testing.resetAllMocks();
}

/** @deprecated Use `testing.createMockWorkspace` */
export const createMockWorkspace = (...args: any[]) => {
    warnOnce('createMockWorkspace', 'testing.createMockWorkspace');
    // @ts-expect-error -- forwarding to testing
    return testing.createMockWorkspace(...args);
};

/** @deprecated Use `testing.createMockExtensionContext` */
export const createMockExtensionContext = (...args: any[]) => {
    warnOnce('createMockExtensionContext', 'testing.createMockExtensionContext');
    // @ts-expect-error -- forwarding to testing
    return testing.createMockExtensionContext(...args);
};

/** @deprecated Use `testing.setupActiveEditor` */
export const setupActiveEditor = (...args: any[]) => {
    warnOnce('setupActiveEditor', 'testing.setupActiveEditor');
    // @ts-expect-error -- forwarding to testing
    return testing.setupActiveEditor(...args);
};

/** @deprecated Use `testing.mockQuickPickResponse` */
export const mockQuickPickResponse = (...args: any[]) => {
    warnOnce('mockQuickPickResponse', 'testing.mockQuickPickResponse');
    // @ts-expect-error -- forwarding to testing
    return testing.mockQuickPickResponse(...args);
};

/** @deprecated Use `testing.mockInputBoxResponse` */
export const mockInputBoxResponse = (...args: any[]) => {
    warnOnce('mockInputBoxResponse', 'testing.mockInputBoxResponse');
    // @ts-expect-error -- forwarding to testing
    return testing.mockInputBoxResponse(...args);
};

/** @deprecated Use `testing.mockMessageResponse` */
export const mockMessageResponse = (...args: any[]) => {
    warnOnce('mockMessageResponse', 'testing.mockMessageResponse');
    // @ts-expect-error -- forwarding to testing
    return testing.mockMessageResponse(...args);
};

/** @deprecated Use `testing.addMockFile` */
export const addMockFile = (...args: any[]) => {
    warnOnce('addMockFile', 'testing.addMockFile');
    // @ts-expect-error -- forwarding to testing
    return testing.addMockFile(...args);
};

/** @deprecated Use `testing.getCommandExecutionLog` */
export const getCommandExecutionLog = (...args: any[]) => {
    warnOnce('getCommandExecutionLog', 'testing.getCommandExecutionLog');
    // @ts-expect-error -- forwarding to testing
    return testing.getCommandExecutionLog(...args);
};

/** @deprecated Use `testing.clearCommandExecutionLog` */
export const clearCommandExecutionLog = (...args: any[]) => {
    warnOnce('clearCommandExecutionLog', 'testing.clearCommandExecutionLog');
    // @ts-expect-error -- forwarding to testing
    return testing.clearCommandExecutionLog(...args);
};

/** @deprecated Use `testing.wasCommandExecuted` */
export const wasCommandExecuted = (...args: any[]) => {
    warnOnce('wasCommandExecuted', 'testing.wasCommandExecuted');
    // @ts-expect-error -- forwarding to testing
    return testing.wasCommandExecuted(...args);
};

/** @deprecated Use `testing.getCommandCalls` */
export const getCommandCalls = (...args: any[]) => {
    warnOnce('getCommandCalls', 'testing.getCommandCalls');
    // @ts-expect-error -- forwarding to testing
    return testing.getCommandCalls(...args);
};

/** @deprecated Use `testing.waitForEvent` */
export const waitForEvent = (...args: any[]) => {
    warnOnce('waitForEvent', 'testing.waitForEvent');
    // @ts-expect-error -- forwarding to testing
    return testing.waitForEvent(...args);
};

/** @deprecated Use `testing.spyOnEvent` */
export const spyOnEvent = (...args: any[]) => {
    warnOnce('spyOnEvent', 'testing.spyOnEvent');
    // @ts-expect-error -- forwarding to testing
    return testing.spyOnEvent(...args);
};

/** @deprecated Use `testing.createMockCancellationToken` */
export const createMockCancellationToken = (...args: any[]) => {
    warnOnce('createMockCancellationToken', 'testing.createMockCancellationToken');
    // @ts-expect-error -- forwarding to testing
    return testing.createMockCancellationToken(...args);
};

/** @deprecated Use `testing.createTestContext` */
export const createTestContext = (...args: any[]) => {
    warnOnce('createTestContext', 'testing.createTestContext');
    // @ts-expect-error -- forwarding to testing
    return testing.createTestContext(...args);
};

export type { TestContext } from './testUtils';
