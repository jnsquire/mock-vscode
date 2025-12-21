/**
 * Window namespace - Mock implementation of VS Code window API
 */

import { EventEmitter, Disposable, MockDisposable, CancellationToken } from './events';
import { TextEditor, MockTextEditor } from './textEditor';
import { TextDocument, MockTextDocument } from './textDocument';
import { Selection, Range } from './position';
import { Uri } from './uri';
import { StatusBarAlignment, ColorThemeKind } from './enums';
import type {
    ViewColumn,
    QuickPickItemKind,
    ProgressLocation,
    TextEditorSelectionChangeKind,
} from './enums';
import {
    ThemeColor,
    DecorationRenderOptions,
    MockTextEditorDecorationType,
    TextEditorDecorationType,
    MarkdownString,
    ThemeIcon,
} from './types';

// Quick Pick Item
export interface QuickPickItem {
    label: string;
    kind?: QuickPickItemKind;
    description?: string;
    detail?: string;
    picked?: boolean;
    alwaysShow?: boolean;
    buttons?: readonly QuickInputButton[];
}

export interface QuickInputButton {
    readonly iconPath: Uri | { light: Uri; dark: Uri } | ThemeIcon;
    readonly tooltip?: string;
}

export interface QuickPickOptions {
    title?: string;
    placeHolder?: string;
    matchOnDescription?: boolean;
    matchOnDetail?: boolean;
    ignoreFocusOut?: boolean;
    canPickMany?: boolean;
    onDidSelectItem?(item: QuickPickItem | string): any;
}

// Input Box
export interface InputBoxOptions {
    title?: string;
    value?: string;
    valueSelection?: [number, number];
    prompt?: string;
    placeHolder?: string;
    password?: boolean;
    ignoreFocusOut?: boolean;
    validateInput?(value: string): string | undefined | Thenable<string | undefined>;
}

// Message options
export interface MessageOptions {
    modal?: boolean;
    detail?: string;
}

export interface MessageItem {
    title: string;
    isCloseAffordance?: boolean;
}

// Status Bar Item
export interface StatusBarItem {
    readonly id: string;
    alignment: StatusBarAlignment;
    priority?: number;
    name?: string;
    text: string;
    tooltip?: string | MarkdownString;
    color?: string | ThemeColor;
    backgroundColor?: ThemeColor;
    command?: string | import('./types').Command;
    accessibilityInformation?: { label: string; role?: string };
    show(): void;
    hide(): void;
    dispose(): void;
}

/**
 * MockStatusBarItem - mock implementation of a status bar item.
 * Used to simulate status bar interactions in tests.
 */
export class MockStatusBarItem implements StatusBarItem {
    private static _counter = 0;
    readonly id: string;
    alignment: StatusBarAlignment;
    priority?: number;
    name?: string;
    text: string = '';
    tooltip?: string | MarkdownString;
    color?: string | ThemeColor;
    backgroundColor?: ThemeColor;
    command?: string | import('./types').Command;
    accessibilityInformation?: { label: string; role?: string };
    private _isVisible = false;
    private _disposed = false;

    constructor(
        alignment: StatusBarAlignment = StatusBarAlignment.Left,
        priority?: number
    ) {
        this.id = `statusbar-${MockStatusBarItem._counter++}`;
        this.alignment = alignment;
        this.priority = priority;
    }

    show(): void {
        this._isVisible = true;
    }

    hide(): void {
        this._isVisible = false;
    }

    dispose(): void {
        this._disposed = true;
        this._isVisible = false;
    }

    // Test affordances
    _isShown(): boolean {
        return this._isVisible;
    }

    _isDisposed(): boolean {
        return this._disposed;
    }
}

/** Type guard for tests to access mock-only status bar affordances. */
export function isMockStatusBarItem(item: StatusBarItem): item is MockStatusBarItem {
    return item instanceof MockStatusBarItem;
}

/** Assert helper for tests to access mock-only status bar affordances. */
export function asMockStatusBarItem(item: StatusBarItem): MockStatusBarItem {
    if (!isMockStatusBarItem(item)) {
        throw new Error('Expected a MockStatusBarItem instance');
    }
    return item;
}

// Output Channel
export interface OutputChannel {
    readonly name: string;
    append(value: string): void;
    appendLine(value: string): void;
    replace(value: string): void;
    clear(): void;
    show(preserveFocus?: boolean): void;
    show(column?: ViewColumn, preserveFocus?: boolean): void;
    hide(): void;
    dispose(): void;
}

/**
 * MockOutputChannel - lightweight output channel for tests.
 */
export class MockOutputChannel implements OutputChannel {
    private _content = '';
    private _isVisible = false;
    private _disposed = false;

    constructor(public readonly name: string) {}

    append(value: string): void {
        this._content += value;
    }

    appendLine(value: string): void {
        this._content += value + '\n';
    }

    replace(value: string): void {
        this._content = value;
    }

    clear(): void {
        this._content = '';
    }

    show(columnOrPreserveFocus?: ViewColumn | boolean, preserveFocus?: boolean): void {
        this._isVisible = true;
    }

    hide(): void {
        this._isVisible = false;
    }

    dispose(): void {
        this._disposed = true;
        this._content = '';
    }

    // Test affordances
    _getContent(): string {
        return this._content;
    }

    _isShown(): boolean {
        return this._isVisible;
    }

    _isDisposed(): boolean {
        return this._disposed;
    }
}

/** Type guard for tests to access mock-only output channel affordances. */
export function isMockOutputChannel(
    channel: OutputChannel
): channel is MockOutputChannel {
    return channel instanceof MockOutputChannel;
}

/** Assert helper for tests to access mock-only output channel affordances. */
export function asMockOutputChannel(channel: OutputChannel): MockOutputChannel {
    if (!isMockOutputChannel(channel)) {
        throw new Error('Expected a MockOutputChannel instance');
    }
    return channel;
}

// Terminal
export interface Terminal {
    readonly name: string;
    readonly processId: Thenable<number | undefined>;
    readonly creationOptions: Readonly<TerminalOptions | ExtensionTerminalOptions>;
    readonly exitStatus?: {
        readonly code: number | undefined;
        readonly reason: number;
    };
    readonly state: { readonly isInteractedWith: boolean };
    sendText(text: string, addNewLine?: boolean): void;
    show(preserveFocus?: boolean): void;
    hide(): void;
    dispose(): void;
}

export interface TerminalOptions {
    name?: string;
    shellPath?: string;
    shellArgs?: string[] | string;
    cwd?: string | Uri;
    env?: { [key: string]: string | null | undefined };
    strictEnv?: boolean;
    hideFromUser?: boolean;
    message?: string;
    iconPath?: Uri | { light: Uri; dark: Uri } | ThemeColor;
    color?: ThemeColor;
    location?:
        | TerminalLocation
        | TerminalEditorLocationOptions
        | TerminalSplitLocationOptions;
    isTransient?: boolean;
}

export interface ExtensionTerminalOptions {
    name: string;
    pty: any;
    iconPath?: Uri | { light: Uri; dark: Uri } | ThemeColor;
    color?: ThemeColor;
    location?:
        | TerminalLocation
        | TerminalEditorLocationOptions
        | TerminalSplitLocationOptions;
    isTransient?: boolean;
}

export enum TerminalLocation {
    Panel = 1,
    Editor = 2,
}

export interface TerminalEditorLocationOptions {
    viewColumn: ViewColumn;
    preserveFocus?: boolean;
}

export interface TerminalSplitLocationOptions {
    parentTerminal: Terminal;
}

interface Thenable<T> {
    then<TResult>(
        onfulfilled?: ((value: T) => TResult | Thenable<TResult>) | undefined | null,
        onrejected?: ((reason: any) => TResult | Thenable<TResult>) | undefined | null
    ): Thenable<TResult>;
}

/**
 * MockTerminal - simple terminal mock to capture writes and simulate
 * terminal behavior in unit tests.
 */
export class MockTerminal implements Terminal {
    private static _pidCounter = 1000;
    private _pid: number;
    private _disposed = false;
    private _isVisible = false;
    private _sentText: Array<{ text: string; addNewLine: boolean }> = [];
    private _isInteracted = false;
    private _exitStatus?: {
        readonly code: number | undefined;
        readonly reason: number;
    };

    constructor(
        public readonly name: string,
        public readonly creationOptions: Readonly<
            TerminalOptions | ExtensionTerminalOptions
        >
    ) {
        this._pid = MockTerminal._pidCounter++;
    }

    get processId(): Thenable<number | undefined> {
        return Promise.resolve(this._pid);
    }

    get exitStatus():
        | { readonly code: number | undefined; readonly reason: number }
        | undefined {
        return this._exitStatus;
    }

    get state(): { readonly isInteractedWith: boolean } {
        return { isInteractedWith: this._isInteracted };
    }

    sendText(text: string, addNewLine: boolean = true): void {
        this._sentText.push({ text, addNewLine });
        this._isInteracted = true;
    }

    show(preserveFocus?: boolean): void {
        this._isVisible = true;
    }

    hide(): void {
        this._isVisible = false;
    }

    dispose(): void {
        this._disposed = true;
        this._exitStatus = { code: 0, reason: 0 };
    }

    // Test affordances
    _getSentText(): Array<{ text: string; addNewLine: boolean }> {
        return [...this._sentText];
    }

    _isShown(): boolean {
        return this._isVisible;
    }

    _isDisposed(): boolean {
        return this._disposed;
    }

    _setExitStatus(code: number | undefined, reason: number): void {
        this._exitStatus = { code, reason };
    }
}

/** Type guard for tests to access mock-only terminal affordances. */
export function isMockTerminal(terminal: Terminal): terminal is MockTerminal {
    return terminal instanceof MockTerminal;
}

/** Assert helper for tests to access mock-only terminal affordances. */
export function asMockTerminal(terminal: Terminal): MockTerminal {
    if (!isMockTerminal(terminal)) {
        throw new Error('Expected a MockTerminal instance');
    }
    return terminal;
}

// Progress
export interface Progress<T> {
    report(value: T): void;
}

export interface ProgressOptions {
    location: ProgressLocation | { viewId: string };
    title?: string;
    cancellable?: boolean;
}

// Color Theme
export interface ColorTheme {
    readonly kind: ColorThemeKind;
}

/**
 * MockColorTheme - mock ColorTheme used by `MockWindow` for tests.
 */
export class MockColorTheme implements ColorTheme {
    constructor(public readonly kind: ColorThemeKind = ColorThemeKind.Dark) {}
}

// Window namespace
/**
 * MockWindow - a mock `window` namespace implementation exposing
 * common UI helpers (messages, editors, terminals) for tests.
 */
export class MockWindow {
    private _activeTextEditor: TextEditor | undefined;
    private _visibleTextEditors: TextEditor[] = [];
    private _terminals: MockTerminal[] = [];
    private _activeTerminal: MockTerminal | undefined;
    private _statusBarItems: MockStatusBarItem[] = [];
    private _outputChannels: MockOutputChannel[] = [];
    private _activeColorTheme: ColorTheme = new MockColorTheme();

    // Event emitters
    private _onDidChangeActiveTextEditor = new EventEmitter<TextEditor | undefined>();
    private _onDidChangeVisibleTextEditors = new EventEmitter<readonly TextEditor[]>();
    private _onDidChangeTextEditorSelection = new EventEmitter<{
        textEditor: TextEditor;
        selections: readonly Selection[];
        kind?: TextEditorSelectionChangeKind;
    }>();
    private _onDidChangeTextEditorVisibleRanges = new EventEmitter<{
        textEditor: TextEditor;
        visibleRanges: readonly Range[];
    }>();
    private _onDidChangeTextEditorOptions = new EventEmitter<{
        textEditor: TextEditor;
        options: import('./textEditor').TextEditorOptions;
    }>();
    private _onDidChangeTextEditorViewColumn = new EventEmitter<{
        textEditor: TextEditor;
        viewColumn: ViewColumn;
    }>();
    private _onDidOpenTerminal = new EventEmitter<Terminal>();
    private _onDidCloseTerminal = new EventEmitter<Terminal>();
    private _onDidChangeActiveTerminal = new EventEmitter<Terminal | undefined>();
    private _onDidChangeTerminalState = new EventEmitter<Terminal>();
    private _onDidChangeActiveColorTheme = new EventEmitter<ColorTheme>();

    // Message responses for testing
    private _messageResponses: Map<string, any> = new Map();
    private _quickPickResponse:
        | string
        | QuickPickItem
        | string[]
        | QuickPickItem[]
        | undefined;
    private _inputBoxResponse: string | undefined;

    // Events
    get onDidChangeActiveTextEditor() {
        return this._onDidChangeActiveTextEditor.event;
    }
    get onDidChangeVisibleTextEditors() {
        return this._onDidChangeVisibleTextEditors.event;
    }
    get onDidChangeTextEditorSelection() {
        return this._onDidChangeTextEditorSelection.event;
    }
    get onDidChangeTextEditorVisibleRanges() {
        return this._onDidChangeTextEditorVisibleRanges.event;
    }
    get onDidChangeTextEditorOptions() {
        return this._onDidChangeTextEditorOptions.event;
    }
    get onDidChangeTextEditorViewColumn() {
        return this._onDidChangeTextEditorViewColumn.event;
    }
    get onDidOpenTerminal() {
        return this._onDidOpenTerminal.event;
    }
    get onDidCloseTerminal() {
        return this._onDidCloseTerminal.event;
    }
    get onDidChangeActiveTerminal() {
        return this._onDidChangeActiveTerminal.event;
    }
    get onDidChangeTerminalState() {
        return this._onDidChangeTerminalState.event;
    }
    get onDidChangeActiveColorTheme() {
        return this._onDidChangeActiveColorTheme.event;
    }

    get activeTextEditor(): TextEditor | undefined {
        return this._activeTextEditor;
    }

    get visibleTextEditors(): readonly TextEditor[] {
        return this._visibleTextEditors;
    }

    get terminals(): readonly Terminal[] {
        return this._terminals;
    }

    get activeTerminal(): Terminal | undefined {
        return this._activeTerminal;
    }

    get activeColorTheme(): ColorTheme {
        return this._activeColorTheme;
    }

    // Show messages
    showInformationMessage<T extends MessageItem>(
        message: string,
        ...items: T[]
    ): Thenable<T | undefined>;
    showInformationMessage<T extends MessageItem>(
        message: string,
        options: MessageOptions,
        ...items: T[]
    ): Thenable<T | undefined>;
    showInformationMessage(message: string, ...rest: any[]): Thenable<any> {
        return this._handleMessage('info', message, rest);
    }

    showWarningMessage<T extends MessageItem>(
        message: string,
        ...items: T[]
    ): Thenable<T | undefined>;
    showWarningMessage<T extends MessageItem>(
        message: string,
        options: MessageOptions,
        ...items: T[]
    ): Thenable<T | undefined>;
    showWarningMessage(message: string, ...rest: any[]): Thenable<any> {
        return this._handleMessage('warning', message, rest);
    }

    showErrorMessage<T extends MessageItem>(
        message: string,
        ...items: T[]
    ): Thenable<T | undefined>;
    showErrorMessage<T extends MessageItem>(
        message: string,
        options: MessageOptions,
        ...items: T[]
    ): Thenable<T | undefined>;
    showErrorMessage(message: string, ...rest: any[]): Thenable<any> {
        return this._handleMessage('error', message, rest);
    }

    private _handleMessage(type: string, message: string, rest: any[]): Thenable<any> {
        const key = `${type}:${message}`;
        const response =
            this._messageResponses.get(key) ?? this._messageResponses.get(message);
        return Promise.resolve(response);
    }

    // Quick Pick
    showQuickPick(
        items: string[],
        options?: QuickPickOptions,
        token?: CancellationToken
    ): Thenable<string | undefined>;
    showQuickPick<T extends QuickPickItem>(
        items: T[] | Thenable<T[]>,
        options?: QuickPickOptions,
        token?: CancellationToken
    ): Thenable<T | undefined>;
    showQuickPick(
        items:
            | string[]
            | Thenable<string[]>
            | QuickPickItem[]
            | Thenable<QuickPickItem[]>,
        options?: QuickPickOptions,
        token?: CancellationToken
    ): Thenable<string | QuickPickItem | string[] | QuickPickItem[] | undefined> {
        return Promise.resolve(this._quickPickResponse);
    }

    // Input Box
    showInputBox(
        options?: InputBoxOptions,
        token?: CancellationToken
    ): Thenable<string | undefined> {
        return Promise.resolve(this._inputBoxResponse);
    }

    // Open/Save dialogs
    showOpenDialog(options?: any): Thenable<Uri[] | undefined> {
        return Promise.resolve(undefined);
    }

    showSaveDialog(options?: any): Thenable<Uri | undefined> {
        return Promise.resolve(undefined);
    }

    // Text document
    showTextDocument(
        document: TextDocument,
        column?: ViewColumn,
        preserveFocus?: boolean
    ): Thenable<TextEditor>;
    showTextDocument(
        document: TextDocument,
        options?: {
            viewColumn?: ViewColumn;
            preserveFocus?: boolean;
            preview?: boolean;
            selection?: Range;
        }
    ): Thenable<TextEditor>;
    showTextDocument(
        uri: Uri,
        options?: {
            viewColumn?: ViewColumn;
            preserveFocus?: boolean;
            preview?: boolean;
            selection?: Range;
        }
    ): Thenable<TextEditor>;
    showTextDocument(
        documentOrUri: TextDocument | Uri,
        optionsOrColumn?: any,
        preserveFocus?: boolean
    ): Thenable<TextEditor> {
        let document: TextDocument;

        if ('uri' in documentOrUri && 'getText' in documentOrUri) {
            document = documentOrUri as TextDocument;
        } else {
            document = new MockTextDocument({ uri: documentOrUri as Uri });
        }

        const editor = new MockTextEditor({ document });
        this._visibleTextEditors.push(editor);
        this._activeTextEditor = editor;

        this._onDidChangeActiveTextEditor.fire(editor);
        this._onDidChangeVisibleTextEditors.fire(this._visibleTextEditors);

        return Promise.resolve(editor);
    }

    // Create decorations
    createTextEditorDecorationType(
        options: DecorationRenderOptions
    ): TextEditorDecorationType {
        return new MockTextEditorDecorationType(options);
    }

    // Status bar
    createStatusBarItem(
        alignment?: StatusBarAlignment,
        priority?: number
    ): MockStatusBarItem;
    createStatusBarItem(
        id: string,
        alignment?: StatusBarAlignment,
        priority?: number
    ): MockStatusBarItem;
    createStatusBarItem(
        idOrAlignment?: string | StatusBarAlignment,
        alignmentOrPriority?: StatusBarAlignment | number,
        priority?: number
    ): MockStatusBarItem {
        let item: MockStatusBarItem;
        if (typeof idOrAlignment === 'string') {
            item = new MockStatusBarItem(
                (alignmentOrPriority as StatusBarAlignment) ?? StatusBarAlignment.Left,
                priority
            );
        } else {
            item = new MockStatusBarItem(
                idOrAlignment ?? StatusBarAlignment.Left,
                alignmentOrPriority as number
            );
        }
        this._statusBarItems.push(item);
        return item;
    }

    // Output channel
    createOutputChannel(name: string, languageId?: string): MockOutputChannel;
    createOutputChannel(name: string, options?: { log: true }): MockOutputChannel;
    createOutputChannel(name: string, optionsOrLanguageId?: any): MockOutputChannel {
        const channel = new MockOutputChannel(name);
        this._outputChannels.push(channel);
        return channel;
    }

    // Terminal
    createTerminal(
        name?: string,
        shellPath?: string,
        shellArgs?: string[] | string
    ): MockTerminal;
    createTerminal(options: TerminalOptions): MockTerminal;
    createTerminal(options: ExtensionTerminalOptions): MockTerminal;
    createTerminal(
        nameOrOptions?: string | TerminalOptions | ExtensionTerminalOptions,
        shellPath?: string,
        shellArgs?: string[] | string
    ): MockTerminal {
        let options: TerminalOptions | ExtensionTerminalOptions;
        let name: string;

        if (typeof nameOrOptions === 'string' || nameOrOptions === undefined) {
            name = nameOrOptions ?? 'Terminal';
            options = { name, shellPath, shellArgs };
        } else {
            options = nameOrOptions;
            name = options.name ?? 'Terminal';
        }

        const terminal = new MockTerminal(name, options);
        this._terminals.push(terminal);
        this._activeTerminal = terminal;

        this._onDidOpenTerminal.fire(terminal);
        this._onDidChangeActiveTerminal.fire(terminal);

        return terminal;
    }

    // Progress
    withProgress<R>(
        options: ProgressOptions,
        task: (
            progress: Progress<{ message?: string; increment?: number }>,
            token: CancellationToken
        ) => Thenable<R>
    ): Thenable<R> {
        const progress: Progress<{ message?: string; increment?: number }> = {
            report: () => {},
        };
        const token: CancellationToken = {
            isCancellationRequested: false,
            onCancellationRequested: () => new MockDisposable(),
        };
        return task(progress, token);
    }

    // Set visible editors state
    setStatusBarMessage(text: string, hideAfterTimeout?: number): Disposable;
    setStatusBarMessage(text: string, hideWhenDone?: Thenable<any>): Disposable;
    setStatusBarMessage(
        text: string,
        hideAfterTimeoutOrDone?: number | Thenable<any>
    ): Disposable {
        return new MockDisposable();
    }

    // Test affordances

    /** Set the active text editor */
    _setActiveTextEditor(editor: TextEditor | undefined): void {
        this._activeTextEditor = editor;
        this._onDidChangeActiveTextEditor.fire(editor);
    }

    /** Set visible text editors */
    _setVisibleTextEditors(editors: TextEditor[]): void {
        this._visibleTextEditors = editors;
        this._onDidChangeVisibleTextEditors.fire(editors);
    }

    /** Configure message response for testing */
    _setMessageResponse(message: string, response: any): void {
        this._messageResponses.set(message, response);
    }

    /** Configure quick pick response for testing */
    _setQuickPickResponse(response: any): void {
        this._quickPickResponse = response;
    }

    /** Configure input box response for testing */
    _setInputBoxResponse(response: string | undefined): void {
        this._inputBoxResponse = response;
    }

    /** Get all status bar items */
    _getStatusBarItems(): MockStatusBarItem[] {
        return [...this._statusBarItems];
    }

    /** Get all output channels */
    _getOutputChannels(): MockOutputChannel[] {
        return [...this._outputChannels];
    }

    /** Get all terminals */
    _getTerminals(): MockTerminal[] {
        return [...this._terminals];
    }

    /** Get active terminal */
    _getActiveTerminal(): MockTerminal | undefined {
        return this._activeTerminal;
    }

    /** Set active color theme */
    _setActiveColorTheme(kind: ColorThemeKind): void {
        this._activeColorTheme = new MockColorTheme(kind);
        this._onDidChangeActiveColorTheme.fire(this._activeColorTheme);
    }

    /** Reset all state */
    _reset(): void {
        this._activeTextEditor = undefined;
        this._visibleTextEditors = [];
        this._terminals = [];
        this._activeTerminal = undefined;
        this._statusBarItems = [];
        this._outputChannels = [];
        this._messageResponses.clear();
        this._quickPickResponse = undefined;
        this._inputBoxResponse = undefined;
    }
}

export const window = new MockWindow();
