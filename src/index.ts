/**
 * mock-vscode - A comprehensive mock of the VS Code API for testing
 *
 * @example
 * ```typescript
 * import * as vscode from 'mock-vscode';
 *
 * // Use it like the real VS Code API
 * const document = await vscode.workspace.openTextDocument('/path/to/file.ts');
 * const editor = await vscode.window.showTextDocument(document);
 *
 * // Test affordances - reset between tests
 * import { resetAllMocks } from 'mock-vscode';
 * beforeEach(() => resetAllMocks());
 * ```
 */

// ============================================================================
// Core Types and Classes
// ============================================================================

export { Uri } from './uri';
export {
    Position,
    Range,
    Selection,
    Location,
    Diagnostic,
    DiagnosticRelatedInformation,
} from './position';
export { TextEdit, SnippetString, MockWorkspaceEdit } from './textEdit';
export type { WorkspaceEdit } from './textEdit';

// ============================================================================
// Enums
// ============================================================================

export {
    EndOfLine,
    EnvironmentVariableMutatorType,
    FileChangeType,
    FileType,
    StatusBarAlignment,
    TextDocumentSaveReason,
    TextEditorCursorStyle,
    TextEditorLineNumbersStyle,
    TextEditorRevealType,
    TextEditorSelectionChangeKind,
    ViewColumn,
    DiagnosticSeverity,
    DiagnosticTag,
    CompletionItemKind,
    CompletionItemTag,
    CompletionTriggerKind,
    DocumentHighlightKind,
    SymbolKind,
    SymbolTag,
    IndentAction,
    SignatureHelpTriggerKind,
    CodeActionTriggerKind,
    TreeItemCollapsibleState,
    ConfigurationTarget,
    QuickPickItemKind,
    InputBoxValidationSeverity,
    ProgressLocation,
    FoldingRangeKind,
    OverviewRulerLane,
    DecorationRangeBehavior,
    TaskPanelKind,
    TaskRevealKind,
    TaskScope,
    ShellQuoting,
    DebugConsoleMode,
    ExtensionKind,
    ExtensionMode,
    ColorThemeKind,
    UIKind,
    LogLevel,
    LanguageStatusSeverity,
    InlineCompletionTriggerKind,
    TestResultState,
} from './enums';

// ============================================================================
// Events and Disposables
// ============================================================================

// ============================================================================
// Events and Disposables
// ============================================================================

export {
    EventEmitter,
    MockDisposable,
    CancellationTokenSource,
    CancellationTokenNone,
} from './events';
export type { Event, Disposable, CancellationToken } from './events';

// ============================================================================
// Types and Interfaces
// ============================================================================

export {
    MarkdownString,
    ThemeColor,
    ThemeIcon,
    Color,
    ColorInformation,
    ColorPresentation,
    MockTextEditorDecorationType,
} from './types';
export type {
    Thenable,
    ProviderResult,
    Command,
    DecorationRenderOptions,
    ThemableDecorationRenderOptions,
    ThemableDecorationAttachmentRenderOptions,
    DecorationOptions,
    DecorationInstanceRenderOptions,
    TextEditorDecorationType,
} from './types';

// ============================================================================
// Text Documents
// ============================================================================

export { MockTextDocument, createMockTextDocument } from './textDocument';
export type { TextDocument, TextLine, MockTextDocumentOptions } from './textDocument';

// ============================================================================
// Text Editors
// ============================================================================

export { MockTextEditor, createMockTextEditor } from './textEditor';
export type {
    TextEditor,
    TextEditorEdit,
    TextEditorOptions,
    MockTextEditorOptions,
} from './textEditor';

// ============================================================================
// Namespaces - Core VS Code API
// ============================================================================

export { commands } from './commands';
export { window } from './window';
export { workspace } from './workspace';
export { languages } from './languages';
export { extensions } from './extensions';
export { env } from './env';
export { debug } from './debug';
export { tasks } from './tasks';

// New namespaces
export { authentication } from './authentication';
export { chat } from './chat';
export { comments } from './comments';
export { l10n } from './l10n';
export { lm } from './lm';
export { notebooks } from './notebooks';
export { scm } from './scm';
export { tests } from './tests';

// ============================================================================
// Window types
// ============================================================================

export type {
    QuickPickItem,
    QuickInputButton,
    QuickPickOptions,
    InputBoxOptions,
    InputBoxValidationMessage,
    MessageOptions,
    MessageItem,
    StatusBarItem,
    OutputChannel,
    Terminal,
    TerminalOptions,
    ExtensionTerminalOptions,
    TerminalEditorLocationOptions,
    TerminalSplitLocationOptions,
    Progress,
    ProgressOptions,
    ColorTheme,
} from './window';
export { TerminalLocation } from './window';

// ============================================================================
// Workspace types
// ============================================================================

export type {
    WorkspaceFolder,
    WorkspaceConfiguration,
    FileStat,
    FileSystem,
    TextDocumentContentProvider,
    FileSystemWatcher,
} from './workspace';

// ============================================================================
// Language types
// ============================================================================

export { CodeActionKind } from './languages';
export type {
    CompletionItem,
    CompletionList,
    CompletionContext,
    CompletionItemProvider,
    Hover,
    HoverProvider,
    DefinitionProvider,
    TypeDefinitionProvider,
    ImplementationProvider,
    ReferenceContext,
    ReferenceProvider,
    DocumentHighlight,
    DocumentHighlightProvider,
    DocumentSymbol,
    SymbolInformation,
    DocumentSymbolProvider,
    WorkspaceSymbolProvider,
    CodeAction,
    CodeActionContext,
    CodeActionProvider,
    CodeLens,
    CodeLensProvider,
    FormattingOptions,
    DocumentFormattingEditProvider,
    DocumentRangeFormattingEditProvider,
    OnTypeFormattingEditProvider,
    RenameProvider,
    SignatureHelp,
    SignatureInformation,
    ParameterInformation,
    SignatureHelpContext,
    SignatureHelpProvider,
    FoldingRange,
    FoldingRangeProvider,
    SelectionRange,
    SelectionRangeProvider,
    DocumentLink,
    DocumentLinkProvider,
    LanguageStatusItem,
    DiagnosticCollection,
} from './languages';

// ============================================================================
// Extension types
// ============================================================================

export { MockExtension, MockExtensionContext } from './extensions';
export type {
    Extension,
    ExtensionContext,
    Memento,
    SecretStorage,
    MockExtensionContextOptions,
} from './extensions';

// ============================================================================
// Debug types
// ============================================================================

export { SourceBreakpoint, FunctionBreakpoint } from './debug';
export type {
    DebugConfiguration,
    DebugSession,
    Breakpoint,
    DebugAdapterExecutable,
    DebugAdapterServer,
    DebugAdapterDescriptorFactory,
    DebugConfigurationProvider,
    DebugConsole,
} from './debug';

// ============================================================================
// Task types
// ============================================================================

export { Task, TaskGroup } from './tasks';
export type {
    TaskDefinition,
    ProcessExecution,
    ShellExecution,
    ShellQuotedString,
    ShellExecutionOptions,
    CustomExecution,
    RunOptions,
    TaskPresentationOptions,
    TaskExecution,
    TaskStartEvent,
    TaskEndEvent,
    TaskProcessStartEvent,
    TaskProcessEndEvent,
    TaskProvider,
} from './tasks';

// ============================================================================
// Test Utilities
// ============================================================================

export {
    resetAllMocks,
    createMockWorkspace,
    createMockExtensionContext,
    setupActiveEditor,
    mockQuickPickResponse,
    mockInputBoxResponse,
    mockMessageResponse,
    addMockFile,
    getCommandExecutionLog,
    clearCommandExecutionLog,
    wasCommandExecuted,
    getCommandCalls,
    waitForEvent,
    spyOnEvent,
    createMockCancellationToken,
} from './testUtils';

// ============================================================================
// Authentication types
// ============================================================================

export type {
    AuthenticationSession,
    AuthenticationSessionAccountInformation,
    AuthenticationSessionsChangeEvent,
    AuthenticationProviderInformation,
    AuthenticationGetSessionOptions,
    AuthenticationGetSessionPresentationOptions,
    AuthenticationProvider,
    AuthenticationProviderOptions,
    AuthenticationProviderSessionOptions,
    AuthenticationProviderAuthenticationSessionsChangeEvent,
} from './authentication';

// ============================================================================
// Chat types
// ============================================================================

export {
    ChatResultFeedbackKind,
    ChatResponseMarkdownPart,
    ChatResponseFileTreePart,
    ChatResponseAnchorPart,
    ChatResponseProgressPart,
    ChatResponseReferencePart,
    ChatResponseCommandButtonPart,
} from './chat';
export type {
    ChatContext,
    ChatRequest,
    ChatRequestTurn,
    ChatResponseTurn,
    ChatResult,
    ChatParticipant,
    ChatFollowup,
    ChatFollowupProvider,
    ChatResponseStream,
    ChatPromptReference,
    ChatLanguageModelToolReference,
} from './chat';

// ============================================================================
// Comments types
// ============================================================================

export {
    CommentMode,
    CommentThreadState,
    CommentThreadCollapsibleState,
} from './comments';
export type {
    Comment,
    CommentAuthorInformation,
    CommentController,
    CommentThread,
    CommentingRangeProvider,
    CommentReaction,
    CommentReply,
} from './comments';

// ============================================================================
// L10n types
// ============================================================================

export type { L10nBundle } from './l10n';

// ============================================================================
// Language Model types
// ============================================================================

export {
    LanguageModelChatMessageRole,
    LanguageModelChatToolMode,
    LanguageModelChatMessage,
    LanguageModelTextPart,
    LanguageModelToolCallPart,
    LanguageModelToolResultPart,
    LanguageModelDataPart,
    LanguageModelToolResult,
    LanguageModelError,
} from './lm';
export type {
    LanguageModelChat,
    LanguageModelChatSelector,
    LanguageModelChatRequestOptions,
    LanguageModelChatResponse,
    LanguageModelChatTool,
    LanguageModelToolInformation,
    LanguageModelTool,
} from './lm';

// ============================================================================
// Notebook types
// ============================================================================

export {
    NotebookCellKind,
    NotebookEditorRevealType,
    NotebookCellStatusBarAlignment,
    NotebookControllerAffinity,
    MockNotebookRange,
    NotebookCellOutputItem,
    NotebookCellOutput,
    NotebookCellData,
    NotebookData,
} from './notebooks';
export type {
    NotebookRange,
    NotebookCell,
    NotebookDocument,
    NotebookEditor,
    NotebookController,
    NotebookCellExecution,
    NotebookSerializer,
    NotebookCellStatusBarItem,
    NotebookCellStatusBarItemProvider,
} from './notebooks';

// ============================================================================
// Source Control types
// ============================================================================

export type {
    SourceControl,
    SourceControlInputBox,
    SourceControlResourceGroup,
    SourceControlResourceState,
    SourceControlResourceDecorations,
    QuickDiffProvider,
} from './scm';

// ============================================================================
// Test types
// ============================================================================

export {
    TestRunProfileKind,
    MockTestTag,
    MockTestItemCollection,
    MockTestRunRequest,
    MockTestMessage,
    MockTestMessageStackFrame,
    MockTestCoverageCount,
} from './tests';
export type {
    TestController,
    TestItem,
    TestItemCollection,
    TestTag,
    TestRun,
    TestRunProfile,
    TestRunRequest,
    TestMessage,
    TestCoverageCount,
} from './tests';

// ============================================================================
// Version
// ============================================================================

export const version = '1.85.0';
