/**
 * Mock implementation of the VS Code notebooks namespace
 */
import { EventEmitter, MockDisposable } from './events';
import type { ProviderResult } from './types';
import type { CancellationToken } from './events';
import type { Uri } from './uri';
import type { TextDocument } from './textDocument';
import type { ViewColumn } from './enums';

// Notebook cell kinds
export enum NotebookCellKind {
    Markup = 1,
    Code = 2,
}

// Notebook editor reveal types
export enum NotebookEditorRevealType {
    Default = 0,
    InCenter = 1,
    InCenterIfOutsideViewport = 2,
    AtTop = 3,
}

// Status bar alignment
export enum NotebookCellStatusBarAlignment {
    Left = 1,
    Right = 2,
}

// Controller affinity
export enum NotebookControllerAffinity {
    Default = 1,
    Preferred = 2,
}

export interface NotebookRange {
    readonly start: number;
    readonly end: number;
    readonly isEmpty: boolean;
    with(change: { start?: number; end?: number }): NotebookRange;
}

/**
 * MockNotebookRange - mock implementation of `NotebookRange` used by
 * the notebooks mock APIs for tests.
 */
export class MockNotebookRange implements NotebookRange {
    constructor(
        public readonly start: number,
        public readonly end: number
    ) {}

    get isEmpty(): boolean {
        return this.start === this.end;
    }

    with(change: { start?: number; end?: number }): NotebookRange {
        return new MockNotebookRange(
            change.start ?? this.start,
            change.end ?? this.end
        );
    }
}

export interface NotebookCellExecutionSummary {
    readonly executionOrder?: number;
    readonly success?: boolean;
    readonly timing?: { startTime: number; endTime: number };
}

export interface NotebookCell {
    readonly index: number;
    readonly notebook: NotebookDocument;
    readonly kind: NotebookCellKind;
    readonly document: TextDocument;
    readonly metadata: Record<string, unknown>;
    readonly outputs: readonly NotebookCellOutput[];
    readonly executionSummary: NotebookCellExecutionSummary | undefined;
}

export interface NotebookDocument {
    readonly uri: Uri;
    readonly notebookType: string;
    readonly version: number;
    readonly isDirty: boolean;
    readonly isUntitled: boolean;
    readonly isClosed: boolean;
    readonly metadata: Record<string, unknown>;
    readonly cellCount: number;
    cellAt(index: number): NotebookCell;
    getCells(range?: NotebookRange): NotebookCell[];
    save(): Thenable<boolean>;
}

export interface NotebookEditor {
    readonly notebook: NotebookDocument;
    selection: NotebookRange;
    selections: readonly NotebookRange[];
    readonly visibleRanges: readonly NotebookRange[];
    readonly viewColumn?: ViewColumn;
    revealRange(range: NotebookRange, revealType?: NotebookEditorRevealType): void;
}

export class NotebookCellOutputItem {
    constructor(
        public readonly data: Uint8Array,
        public readonly mime: string
    ) {}

    static text(value: string, mime: string = 'text/plain'): NotebookCellOutputItem {
        const bytes = new Uint8Array(Buffer.from(value, 'utf-8'));
        return new NotebookCellOutputItem(bytes, mime);
    }

    static json(
        value: unknown,
        mime: string = 'application/json'
    ): NotebookCellOutputItem {
        const bytes = new Uint8Array(Buffer.from(JSON.stringify(value), 'utf-8'));
        return new NotebookCellOutputItem(bytes, mime);
    }

    static stdout(value: string): NotebookCellOutputItem {
        return NotebookCellOutputItem.text(
            value,
            'application/vnd.code.notebook.stdout'
        );
    }

    static stderr(value: string): NotebookCellOutputItem {
        return NotebookCellOutputItem.text(
            value,
            'application/vnd.code.notebook.stderr'
        );
    }

    static error(value: Error): NotebookCellOutputItem {
        return NotebookCellOutputItem.json(
            {
                name: value.name,
                message: value.message,
                stack: value.stack,
            },
            'application/vnd.code.notebook.error'
        );
    }
}

export class NotebookCellOutput {
    constructor(
        public items: NotebookCellOutputItem[],
        public metadata?: Record<string, unknown>
    ) {}
}

export class NotebookCellData {
    constructor(
        public kind: NotebookCellKind,
        public value: string,
        public languageId: string
    ) {}

    executionSummary?: NotebookCellExecutionSummary;
    outputs?: NotebookCellOutput[];
    metadata?: Record<string, unknown>;
}

export class NotebookData {
    constructor(public cells: NotebookCellData[]) {}
    metadata?: Record<string, unknown>;
}

export interface NotebookCellExecution {
    readonly cell: NotebookCell;
    readonly token: CancellationToken;
    executionOrder: number | undefined;
    start(startTime?: number): void;
    end(success: boolean | undefined, endTime?: number): void;
    clearOutput(cell?: NotebookCell): Thenable<void>;
    replaceOutput(
        out: NotebookCellOutput | readonly NotebookCellOutput[],
        cell?: NotebookCell
    ): Thenable<void>;
    appendOutput(
        out: NotebookCellOutput | readonly NotebookCellOutput[],
        cell?: NotebookCell
    ): Thenable<void>;
    replaceOutputItems(
        items: NotebookCellOutputItem | readonly NotebookCellOutputItem[],
        output: NotebookCellOutput
    ): Thenable<void>;
    appendOutputItems(
        items: NotebookCellOutputItem | readonly NotebookCellOutputItem[],
        output: NotebookCellOutput
    ): Thenable<void>;
}

export interface NotebookController {
    readonly id: string;
    readonly notebookType: string;
    label: string;
    description?: string;
    detail?: string;
    supportedLanguages?: string[];
    supportsExecutionOrder?: boolean;
    executeHandler: (
        cells: NotebookCell[],
        notebook: NotebookDocument,
        controller: NotebookController
    ) => void | Thenable<void>;
    interruptHandler?: (notebook: NotebookDocument) => void | Thenable<void>;
    readonly onDidChangeSelectedNotebooks: import('./events').Event<{
        notebook: NotebookDocument;
        selected: boolean;
    }>;
    createNotebookCellExecution(cell: NotebookCell): NotebookCellExecution;
    updateNotebookAffinity(
        notebook: NotebookDocument,
        affinity: NotebookControllerAffinity
    ): void;
    dispose(): void;
}

export interface NotebookCellStatusBarItem {
    text: string;
    alignment: NotebookCellStatusBarAlignment;
    command?: string | import('./chat').Command;
    tooltip?: string;
    priority?: number;
    accessibilityInformation?: { label: string; role?: string };
}

export interface NotebookCellStatusBarItemProvider {
    onDidChangeCellStatusBarItems?: import('./events').Event<void>;
    provideCellStatusBarItems(
        cell: NotebookCell,
        token: CancellationToken
    ): ProviderResult<NotebookCellStatusBarItem | NotebookCellStatusBarItem[]>;
}

export interface NotebookSerializer {
    deserializeNotebook(
        content: Uint8Array,
        token: CancellationToken
    ): NotebookData | Thenable<NotebookData>;
    serializeNotebook(
        data: NotebookData,
        token: CancellationToken
    ): Uint8Array | Thenable<Uint8Array>;
}

export interface NotebookRendererMessaging {
    readonly onDidReceiveMessage: import('./events').Event<{
        editor: NotebookEditor;
        message: unknown;
    }>;
    postMessage(message: unknown, editor?: NotebookEditor): Thenable<boolean>;
}

// Mock Thenable type
type Thenable<T> = PromiseLike<T>;

// Storage
const registeredControllers = new Map<string, NotebookController>();
const registeredSerializers = new Map<string, NotebookSerializer>();

/**
 * Mock notebooks namespace
 */
export const notebooks = {
    /**
     * Creates a new notebook controller.
     */
    createNotebookController(
        id: string,
        notebookType: string,
        label: string,
        handler?: (
            cells: NotebookCell[],
            notebook: NotebookDocument,
            controller: NotebookController
        ) => void | Thenable<void>
    ): NotebookController {
        const selectedNotebooksEmitter = new EventEmitter<{
            notebook: NotebookDocument;
            selected: boolean;
        }>();
        const affinities = new Map<string, NotebookControllerAffinity>();

        const controller: NotebookController = {
            id,
            notebookType,
            label,
            description: undefined,
            detail: undefined,
            supportedLanguages: undefined,
            supportsExecutionOrder: undefined,
            executeHandler: handler || (() => {}),
            interruptHandler: undefined,
            onDidChangeSelectedNotebooks: selectedNotebooksEmitter.event,

            createNotebookCellExecution(cell: NotebookCell): NotebookCellExecution {
                const outputs: NotebookCellOutput[] = [];

                return {
                    cell,
                    token: {
                        isCancellationRequested: false,
                        onCancellationRequested: () => ({ dispose: () => {} }),
                    },
                    executionOrder: undefined,

                    start(_startTime?: number) {
                        // Started
                    },

                    end(_success: boolean | undefined, _endTime?: number) {
                        // Ended
                    },

                    clearOutput(_cell?: NotebookCell): Thenable<void> {
                        outputs.length = 0;
                        return Promise.resolve();
                    },

                    replaceOutput(
                        out: NotebookCellOutput | readonly NotebookCellOutput[],
                        _cell?: NotebookCell
                    ): Thenable<void> {
                        outputs.length = 0;
                        const items = Array.isArray(out) ? out : [out];
                        outputs.push(...items);
                        return Promise.resolve();
                    },

                    appendOutput(
                        out: NotebookCellOutput | readonly NotebookCellOutput[],
                        _cell?: NotebookCell
                    ): Thenable<void> {
                        const items = Array.isArray(out) ? out : [out];
                        outputs.push(...items);
                        return Promise.resolve();
                    },

                    replaceOutputItems(
                        _items:
                            | NotebookCellOutputItem
                            | readonly NotebookCellOutputItem[],
                        _output: NotebookCellOutput
                    ): Thenable<void> {
                        return Promise.resolve();
                    },

                    appendOutputItems(
                        _items:
                            | NotebookCellOutputItem
                            | readonly NotebookCellOutputItem[],
                        _output: NotebookCellOutput
                    ): Thenable<void> {
                        return Promise.resolve();
                    },
                };
            },

            updateNotebookAffinity(
                notebook: NotebookDocument,
                affinity: NotebookControllerAffinity
            ) {
                affinities.set(notebook.uri.toString(), affinity);
            },

            dispose() {
                registeredControllers.delete(id);
                selectedNotebooksEmitter.dispose();
            },
        };

        registeredControllers.set(id, controller);
        return controller;
    },

    /**
     * Creates a new notebook renderer messaging.
     */
    createRendererMessaging(_rendererId: string): NotebookRendererMessaging {
        const messageEmitter = new EventEmitter<{
            editor: NotebookEditor;
            message: unknown;
        }>();

        return {
            onDidReceiveMessage: messageEmitter.event,
            postMessage(
                _message: unknown,
                _editor?: NotebookEditor
            ): Thenable<boolean> {
                return Promise.resolve(true);
            },
        };
    },

    /**
     * Register a notebook cell status bar item provider.
     */
    registerNotebookCellStatusBarItemProvider(
        _notebookType: string,
        _provider: NotebookCellStatusBarItemProvider
    ): MockDisposable {
        // Store provider (simplified mock)
        return new MockDisposable(() => {});
    },

    // ===== Test Affordances =====

    /**
     * Get a registered controller (for testing)
     */
    _getController(id: string): NotebookController | undefined {
        return registeredControllers.get(id);
    },

    /**
     * Get all registered controllers
     */
    _getAllControllers(): Map<string, NotebookController> {
        return new Map(registeredControllers);
    },

    /**
     * Create a mock notebook document (for testing)
     */
    _createMockNotebookDocument(
        uri: Uri,
        notebookType: string,
        cells: NotebookCellData[]
    ): NotebookDocument {
        const mockCells: NotebookCell[] = cells.map((data, index) => ({
            index,
            notebook: undefined as unknown as NotebookDocument, // Will be set below
            kind: data.kind,
            document: {
                uri,
                languageId: data.languageId,
                version: 1,
                getText: () => data.value,
                lineCount: data.value.split('\n').length,
            } as TextDocument,
            metadata: data.metadata || {},
            outputs: data.outputs || [],
            executionSummary: data.executionSummary,
        }));

        const doc: NotebookDocument = {
            uri,
            notebookType,
            version: 1,
            isDirty: false,
            isUntitled: false,
            isClosed: false,
            metadata: {},
            cellCount: cells.length,
            cellAt(index: number) {
                return mockCells[index];
            },
            getCells(range?: NotebookRange) {
                if (!range) return [...mockCells];
                return mockCells.slice(range.start, range.end);
            },
            save() {
                return Promise.resolve(true);
            },
        };

        // Fix circular reference
        mockCells.forEach((cell) => {
            (cell as { notebook: NotebookDocument }).notebook = doc;
        });

        return doc;
    },

    /**
     * Reset all mock state
     */
    _reset(): void {
        registeredControllers.forEach((c) => c.dispose());
        registeredControllers.clear();
        registeredSerializers.clear();
    },
};
