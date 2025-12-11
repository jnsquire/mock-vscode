/**
 * Mock implementation of the VS Code tests namespace
 */
import { EventEmitter } from './events';
import type { Uri } from './uri';
import type { Range, Position, Location } from './position';
import type { MarkdownString } from './types';
import type { CancellationToken } from './events';

// Test run profile kinds
export enum TestRunProfileKind {
    Run = 1,
    Debug = 2,
    Coverage = 3,
}

export interface TestTag {
    readonly id: string;
}

/**
 * MockTestTag - simple TestTag implementation used by the mock tests API.
 */
export class MockTestTag implements TestTag {
    constructor(public readonly id: string) {}
}

export interface TestItem {
    readonly id: string;
    readonly uri: Uri | undefined;
    readonly children: TestItemCollection;
    readonly parent: TestItem | undefined;
    range: Range | undefined;
    canResolveChildren: boolean;
    busy: boolean;
    label: string;
    description?: string;
    sortText?: string;
    tags: readonly TestTag[];
    error: string | MarkdownString | undefined;
}

export interface TestItemCollection {
    readonly size: number;
    replace(items: readonly TestItem[]): void;
    forEach(
        callback: (item: TestItem, collection: TestItemCollection) => unknown,
        thisArg?: unknown
    ): void;
    add(item: TestItem): void;
    delete(itemId: string): void;
    get(itemId: string): TestItem | undefined;
}

/**
 * MockTestItemCollection - minimal collection implementation for test
 * items used by the mock test controller.
 */
export class MockTestItemCollection implements TestItemCollection {
    private items = new Map<string, TestItem>();

    get size(): number {
        return this.items.size;
    }

    replace(newItems: readonly TestItem[]): void {
        this.items.clear();
        for (const item of newItems) {
            this.items.set(item.id, item);
        }
    }

    forEach(
        callback: (item: TestItem, collection: TestItemCollection) => unknown,
        thisArg?: unknown
    ): void {
        this.items.forEach((item) => callback.call(thisArg, item, this));
    }

    add(item: TestItem): void {
        this.items.set(item.id, item);
    }

    delete(itemId: string): void {
        this.items.delete(itemId);
    }

    get(itemId: string): TestItem | undefined {
        return this.items.get(itemId);
    }
}

export interface TestRunRequest {
    readonly include: readonly TestItem[] | undefined;
    readonly exclude: readonly TestItem[] | undefined;
    readonly profile: TestRunProfile | undefined;
    readonly continuous?: boolean;
    readonly preserveFocus?: boolean;
}

/**
 * MockTestRunRequest - represents a requested test run in the mock
 * testing API.
 */
export class MockTestRunRequest implements TestRunRequest {
    constructor(
        public readonly include: readonly TestItem[] | undefined,
        public readonly exclude: readonly TestItem[] | undefined,
        public readonly profile: TestRunProfile | undefined,
        public readonly continuous?: boolean,
        public readonly preserveFocus?: boolean
    ) {}
}

export interface TestMessageStackFrame {
    label: string;
    uri?: Uri;
    position?: Position;
}

/**
 * MockTestMessageStackFrame - stack frame representation used in
 * mock test messages for assertions.
 */
export class MockTestMessageStackFrame implements TestMessageStackFrame {
    constructor(
        public label: string,
        public uri?: Uri,
        public position?: Position
    ) {}
}

export interface TestMessage {
    message: string | MarkdownString;
    expectedOutput?: string;
    actualOutput?: string;
    location?: Location;
    contextValue?: string;
    stackTrace?: TestMessageStackFrame[];
}

/**
 * MockTestMessage - represents a message produced during a test run
 * in the mock testing API.
 */
export class MockTestMessage implements TestMessage {
    expectedOutput?: string;
    actualOutput?: string;
    location?: Location;
    contextValue?: string;
    stackTrace?: TestMessageStackFrame[];

    constructor(public message: string | MarkdownString) {}

    static diff(
        message: string | MarkdownString,
        expected: string,
        actual: string
    ): MockTestMessage {
        const msg = new MockTestMessage(message);
        msg.expectedOutput = expected;
        msg.actualOutput = actual;
        return msg;
    }
}

export interface TestCoverageCount {
    covered: number;
    total: number;
}

/**
 * MockTestCoverageCount - helper used to represent coverage counts
 * in the mock tests API.
 */
export class MockTestCoverageCount implements TestCoverageCount {
    constructor(
        public covered: number,
        public total: number
    ) {}
}

export interface TestRun {
    readonly name: string | undefined;
    readonly token: CancellationToken;
    readonly isPersisted: boolean;
    readonly onDidDispose: import('./events').Event<void>;
    enqueued(test: TestItem): void;
    started(test: TestItem): void;
    skipped(test: TestItem): void;
    passed(test: TestItem, duration?: number): void;
    failed(
        test: TestItem,
        message: TestMessage | readonly TestMessage[],
        duration?: number
    ): void;
    errored(
        test: TestItem,
        message: TestMessage | readonly TestMessage[],
        duration?: number
    ): void;
    appendOutput(output: string, location?: Location, test?: TestItem): void;
    addCoverage(fileCoverage: unknown): void;
    end(): void;
}

export interface TestRunProfile {
    label: string;
    readonly kind: TestRunProfileKind;
    isDefault: boolean;
    readonly tag: TestTag | undefined;
    supportsContinuousRun: boolean;
    configureHandler: (() => void) | undefined;
    runHandler: (
        request: TestRunRequest,
        token: CancellationToken
    ) => void | Thenable<void>;
    loadDetailedCoverage?: (
        testRun: TestRun,
        fileCoverage: unknown,
        token: CancellationToken
    ) => Thenable<unknown[]>;
    readonly onDidChangeDefault: import('./events').Event<boolean>;
    dispose(): void;
}

export interface TestController {
    readonly id: string;
    label: string;
    readonly items: TestItemCollection;
    refreshHandler: ((token: CancellationToken) => void | Thenable<void>) | undefined;
    resolveHandler?:
        | ((item: TestItem | undefined) => void | Thenable<void>)
        | undefined;
    createRunProfile(
        label: string,
        kind: TestRunProfileKind,
        runHandler: (
            request: TestRunRequest,
            token: CancellationToken
        ) => void | Thenable<void>,
        isDefault?: boolean,
        tag?: TestTag,
        supportsContinuousRun?: boolean
    ): TestRunProfile;
    createTestRun(request: TestRunRequest, name?: string, persist?: boolean): TestRun;
    createTestItem(id: string, label: string, uri?: Uri): TestItem;
    invalidateTestResults(items?: TestItem | readonly TestItem[]): void;
    dispose(): void;
}

// Mock Thenable
type Thenable<T> = PromiseLike<T>;

// Storage
const registeredControllers = new Map<string, TestController>();

/**
 * Mock tests namespace
 */
export const tests = {
    /**
     * Creates a new test controller.
     */
    createTestController(id: string, label: string): TestController {
        const items = new MockTestItemCollection();
        const profiles: TestRunProfile[] = [];
        const runs: TestRun[] = [];

        const controller: TestController = {
            id,
            label,
            items,
            refreshHandler: undefined,
            resolveHandler: undefined,

            createRunProfile(
                profileLabel: string,
                kind: TestRunProfileKind,
                runHandler: (
                    request: TestRunRequest,
                    token: CancellationToken
                ) => void | Thenable<void>,
                isDefault?: boolean,
                tag?: TestTag,
                supportsContinuousRun?: boolean
            ): TestRunProfile {
                const defaultChangedEmitter = new EventEmitter<boolean>();

                const profile: TestRunProfile = {
                    label: profileLabel,
                    kind,
                    isDefault: isDefault ?? false,
                    tag,
                    supportsContinuousRun: supportsContinuousRun ?? false,
                    configureHandler: undefined,
                    runHandler,
                    loadDetailedCoverage: undefined,
                    onDidChangeDefault: defaultChangedEmitter.event,
                    dispose() {
                        const idx = profiles.indexOf(profile);
                        if (idx >= 0) {
                            profiles.splice(idx, 1);
                        }
                        defaultChangedEmitter.dispose();
                    },
                };
                profiles.push(profile);
                return profile;
            },

            createTestRun(
                _request: TestRunRequest,
                name?: string,
                persist?: boolean
            ): TestRun {
                const disposeEmitter = new EventEmitter<void>();
                const outputs: string[] = [];
                const testStates = new Map<
                    string,
                    'enqueued' | 'started' | 'passed' | 'failed' | 'skipped' | 'errored'
                >();

                const run: TestRun = {
                    name,
                    token: {
                        isCancellationRequested: false,
                        onCancellationRequested: () => ({ dispose: () => {} }),
                    },
                    isPersisted: persist ?? true,
                    onDidDispose: disposeEmitter.event,

                    enqueued(test: TestItem) {
                        testStates.set(test.id, 'enqueued');
                    },

                    started(test: TestItem) {
                        testStates.set(test.id, 'started');
                    },

                    skipped(test: TestItem) {
                        testStates.set(test.id, 'skipped');
                    },

                    passed(test: TestItem, _duration?: number) {
                        testStates.set(test.id, 'passed');
                    },

                    failed(
                        test: TestItem,
                        _message: TestMessage | readonly TestMessage[],
                        _duration?: number
                    ) {
                        testStates.set(test.id, 'failed');
                    },

                    errored(
                        test: TestItem,
                        _message: TestMessage | readonly TestMessage[],
                        _duration?: number
                    ) {
                        testStates.set(test.id, 'errored');
                    },

                    appendOutput(
                        output: string,
                        _location?: Location,
                        _test?: TestItem
                    ) {
                        outputs.push(output);
                    },

                    addCoverage(_fileCoverage: unknown) {
                        // Store coverage
                    },

                    end() {
                        disposeEmitter.fire();
                    },
                };

                runs.push(run);
                return run;
            },

            createTestItem(itemId: string, itemLabel: string, uri?: Uri): TestItem {
                const children = new MockTestItemCollection();

                const item: TestItem = {
                    id: itemId,
                    label: itemLabel,
                    uri,
                    children,
                    parent: undefined,
                    range: undefined,
                    canResolveChildren: false,
                    busy: false,
                    description: undefined,
                    sortText: undefined,
                    tags: [],
                    error: undefined,
                };

                return item;
            },

            invalidateTestResults(_items?: TestItem | readonly TestItem[]) {
                // Mark results as invalid
            },

            dispose() {
                profiles.forEach((p) => p.dispose());
                registeredControllers.delete(id);
            },
        };

        registeredControllers.set(id, controller);
        return controller;
    },

    // ===== Test Affordances =====

    /**
     * Get a registered controller (for testing)
     */
    _getController(id: string): TestController | undefined {
        return registeredControllers.get(id);
    },

    /**
     * Get all registered controllers
     */
    _getAllControllers(): Map<string, TestController> {
        return new Map(registeredControllers);
    },

    /**
     * Create a mock test run request (helper for testing)
     */
    _createMockRequest(
        include?: readonly TestItem[],
        exclude?: readonly TestItem[],
        profile?: TestRunProfile
    ): TestRunRequest {
        return new MockTestRunRequest(include, exclude, profile);
    },

    /**
     * Reset all mock state
     */
    _reset(): void {
        registeredControllers.forEach((c) => c.dispose());
        registeredControllers.clear();
    },
};
