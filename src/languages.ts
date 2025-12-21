/**
 * Languages namespace - Mock implementation of VS Code languages API
 */

import { EventEmitter, Disposable, MockDisposable, CancellationToken } from './events';
import { Uri } from './uri';
import { TextDocument, MockTextDocument } from './textDocument';
import { Position, Range, Selection, Diagnostic, Location } from './position';
import type { Thenable, ProviderResult } from './types';
import { MarkdownString } from './types';
import type {
    CompletionItemKind,
    CompletionTriggerKind,
    SignatureHelpTriggerKind,
    SymbolKind,
    DocumentHighlightKind,
    FoldingRangeKind,
    CodeActionTriggerKind,
} from './enums';
import { LanguageStatusSeverity } from './enums';

// Completion
export interface CompletionItem {
    label: string | { label: string; detail?: string; description?: string };
    kind?: CompletionItemKind;
    detail?: string;
    documentation?: string | MarkdownString;
    sortText?: string;
    filterText?: string;
    preselect?: boolean;
    insertText?: string | import('./textEdit').SnippetString;
    range?: Range | { inserting: Range; replacing: Range };
    commitCharacters?: string[];
    keepWhitespace?: boolean;
    command?: import('./types').Command;
    additionalTextEdits?: import('./textEdit').TextEdit[];
}

export interface CompletionList {
    isIncomplete: boolean;
    items: CompletionItem[];
}

export interface CompletionContext {
    triggerKind: CompletionTriggerKind;
    triggerCharacter?: string;
}

export interface CompletionItemProvider {
    provideCompletionItems(
        document: TextDocument,
        position: Position,
        token: CancellationToken,
        context: CompletionContext
    ): ProviderResult<CompletionItem[] | CompletionList>;
    resolveCompletionItem?(
        item: CompletionItem,
        token: CancellationToken
    ): ProviderResult<CompletionItem>;
}

// Hover
export interface Hover {
    contents:
        | MarkdownString
        | MarkdownString[]
        | string
        | { language: string; value: string };
    range?: Range;
}

export interface HoverProvider {
    provideHover(
        document: TextDocument,
        position: Position,
        token: CancellationToken
    ): ProviderResult<Hover>;
}

// Definition
export interface DefinitionProvider {
    provideDefinition(
        document: TextDocument,
        position: Position,
        token: CancellationToken
    ): ProviderResult<Location | Location[]>;
}

export interface TypeDefinitionProvider {
    provideTypeDefinition(
        document: TextDocument,
        position: Position,
        token: CancellationToken
    ): ProviderResult<Location | Location[]>;
}

export interface ImplementationProvider {
    provideImplementation(
        document: TextDocument,
        position: Position,
        token: CancellationToken
    ): ProviderResult<Location | Location[]>;
}

// References
export interface ReferenceContext {
    includeDeclaration: boolean;
}

export interface ReferenceProvider {
    provideReferences(
        document: TextDocument,
        position: Position,
        context: ReferenceContext,
        token: CancellationToken
    ): ProviderResult<Location[]>;
}

// Document Highlight
export interface DocumentHighlight {
    range: Range;
    kind?: DocumentHighlightKind;
}

export interface DocumentHighlightProvider {
    provideDocumentHighlights(
        document: TextDocument,
        position: Position,
        token: CancellationToken
    ): ProviderResult<DocumentHighlight[]>;
}

// Symbol
export interface DocumentSymbol {
    name: string;
    detail: string;
    kind: SymbolKind;
    range: Range;
    selectionRange: Range;
    children?: DocumentSymbol[];
}

export interface SymbolInformation {
    name: string;
    kind: SymbolKind;
    location: Location;
    containerName?: string;
}

export interface DocumentSymbolProvider {
    provideDocumentSymbols(
        document: TextDocument,
        token: CancellationToken
    ): ProviderResult<DocumentSymbol[] | SymbolInformation[]>;
}

export interface WorkspaceSymbolProvider {
    provideWorkspaceSymbols(
        query: string,
        token: CancellationToken
    ): ProviderResult<SymbolInformation[]>;
    resolveWorkspaceSymbol?(
        symbol: SymbolInformation,
        token: CancellationToken
    ): ProviderResult<SymbolInformation>;
}

// Code Action
export interface CodeAction {
    title: string;
    kind?: CodeActionKind;
    diagnostics?: Diagnostic[];
    isPreferred?: boolean;
    edit?: import('./textEdit').MockWorkspaceEdit;
    command?: import('./types').Command;
}

/**
 * CodeActionKind - helper type used by the mock languages implementation.
 * Mirrors the VS Code API type but provided here for test convenience.
 */
export class CodeActionKind {
    static readonly Empty = new CodeActionKind('');
    static readonly QuickFix = new CodeActionKind('quickfix');
    static readonly Refactor = new CodeActionKind('refactor');
    static readonly RefactorExtract = new CodeActionKind('refactor.extract');
    static readonly RefactorInline = new CodeActionKind('refactor.inline');
    static readonly RefactorMove = new CodeActionKind('refactor.move');
    static readonly RefactorRewrite = new CodeActionKind('refactor.rewrite');
    static readonly Source = new CodeActionKind('source');
    static readonly SourceOrganizeImports = new CodeActionKind(
        'source.organizeImports'
    );
    static readonly SourceFixAll = new CodeActionKind('source.fixAll');

    private constructor(public readonly value: string) {}

    append(parts: string): CodeActionKind {
        return new CodeActionKind(this.value ? `${this.value}.${parts}` : parts);
    }

    intersects(other: CodeActionKind): boolean {
        return this.value.startsWith(other.value) || other.value.startsWith(this.value);
    }

    contains(other: CodeActionKind): boolean {
        return other.value.startsWith(this.value);
    }
}

export interface CodeActionContext {
    readonly diagnostics: readonly Diagnostic[];
    readonly only?: CodeActionKind;
    readonly triggerKind: CodeActionTriggerKind;
}

export interface CodeActionProvider {
    provideCodeActions(
        document: TextDocument,
        range: Range | Selection,
        context: CodeActionContext,
        token: CancellationToken
    ): ProviderResult<(CodeAction | import('./types').Command)[]>;
    resolveCodeAction?(
        codeAction: CodeAction,
        token: CancellationToken
    ): ProviderResult<CodeAction>;
}

// Code Lens
export interface CodeLens {
    range: Range;
    command?: import('./types').Command;
    isResolved: boolean;
}

export interface CodeLensProvider {
    onDidChangeCodeLenses?: import('./events').Event<void>;
    provideCodeLenses(
        document: TextDocument,
        token: CancellationToken
    ): ProviderResult<CodeLens[]>;
    resolveCodeLens?(
        codeLens: CodeLens,
        token: CancellationToken
    ): ProviderResult<CodeLens>;
}

// Formatting
export interface FormattingOptions {
    tabSize: number;
    insertSpaces: boolean;
    [key: string]: boolean | number | string;
}

export interface DocumentFormattingEditProvider {
    provideDocumentFormattingEdits(
        document: TextDocument,
        options: FormattingOptions,
        token: CancellationToken
    ): ProviderResult<import('./textEdit').TextEdit[]>;
}

export interface DocumentRangeFormattingEditProvider {
    provideDocumentRangeFormattingEdits(
        document: TextDocument,
        range: Range,
        options: FormattingOptions,
        token: CancellationToken
    ): ProviderResult<import('./textEdit').TextEdit[]>;
    provideDocumentRangesFormattingEdits?(
        document: TextDocument,
        ranges: Range[],
        options: FormattingOptions,
        token: CancellationToken
    ): ProviderResult<import('./textEdit').TextEdit[]>;
}

export interface OnTypeFormattingEditProvider {
    provideOnTypeFormattingEdits(
        document: TextDocument,
        position: Position,
        ch: string,
        options: FormattingOptions,
        token: CancellationToken
    ): ProviderResult<import('./textEdit').TextEdit[]>;
}

// Rename
export interface RenameProvider {
    provideRenameEdits(
        document: TextDocument,
        position: Position,
        newName: string,
        token: CancellationToken
    ): ProviderResult<import('./textEdit').MockWorkspaceEdit>;
    prepareRename?(
        document: TextDocument,
        position: Position,
        token: CancellationToken
    ): ProviderResult<Range | { range: Range; placeholder: string }>;
}

// Signature Help
export interface SignatureHelp {
    signatures: SignatureInformation[];
    activeSignature: number;
    activeParameter: number;
}

export interface SignatureInformation {
    label: string;
    documentation?: string | MarkdownString;
    parameters: ParameterInformation[];
    activeParameter?: number;
}

export interface ParameterInformation {
    label: string | [number, number];
    documentation?: string | MarkdownString;
}

export interface SignatureHelpContext {
    triggerKind: SignatureHelpTriggerKind;
    triggerCharacter?: string;
    isRetrigger: boolean;
    activeSignatureHelp?: SignatureHelp;
}

export interface SignatureHelpProvider {
    provideSignatureHelp(
        document: TextDocument,
        position: Position,
        token: CancellationToken,
        context: SignatureHelpContext
    ): ProviderResult<SignatureHelp>;
}

// Folding Range
export interface FoldingRange {
    start: number;
    end: number;
    kind?: FoldingRangeKind;
}

export interface FoldingRangeProvider {
    onDidChangeFoldingRanges?: import('./events').Event<void>;
    provideFoldingRanges(
        document: TextDocument,
        context: { readonly rangeLimit?: number },
        token: CancellationToken
    ): ProviderResult<FoldingRange[]>;
}

// Selection Range
export interface SelectionRange {
    range: Range;
    parent?: SelectionRange;
}

export interface SelectionRangeProvider {
    provideSelectionRanges(
        document: TextDocument,
        positions: readonly Position[],
        token: CancellationToken
    ): ProviderResult<SelectionRange[]>;
}

// Document Link
export interface DocumentLink {
    range: Range;
    target?: Uri;
    tooltip?: string;
}

export interface DocumentLinkProvider {
    provideDocumentLinks(
        document: TextDocument,
        token: CancellationToken
    ): ProviderResult<DocumentLink[]>;
    resolveDocumentLink?(
        link: DocumentLink,
        token: CancellationToken
    ): ProviderResult<DocumentLink>;
}

// Language Status
export interface LanguageStatusItem {
    readonly id: string;
    name?: string;
    selector: any; // DocumentSelector
    severity: LanguageStatusSeverity;
    text: string;
    detail?: string;
    busy: boolean;
    command?: import('./types').Command;
    accessibilityInformation?: { label: string; role?: string };
    dispose(): void;
}

// Diagnostic Collection
export interface DiagnosticCollection extends Disposable {
    readonly name: string;
    set(uri: Uri, diagnostics: readonly Diagnostic[] | undefined): void;
    set(entries: readonly [Uri, readonly Diagnostic[] | undefined][]): void;
    delete(uri: Uri): void;
    clear(): void;
    forEach(
        callback: (
            uri: Uri,
            diagnostics: readonly Diagnostic[],
            collection: DiagnosticCollection
        ) => any,
        thisArg?: any
    ): void;
    get(uri: Uri): readonly Diagnostic[] | undefined;
    has(uri: Uri): boolean;
}

/**
 * MockDiagnosticCollection - a mock diagnostics collection used by the
 * languages mock to record and expose diagnostics during tests.
 */
class MockDiagnosticCollection implements DiagnosticCollection {
    private _diagnostics: Map<string, Diagnostic[]> = new Map();
    private _uriMap: Map<string, Uri> = new Map();
    private _disposed = false;

    constructor(public readonly name: string) {}

    set(uri: Uri, diagnostics: readonly Diagnostic[] | undefined): void;
    set(entries: readonly [Uri, readonly Diagnostic[] | undefined][]): void;
    set(
        uriOrEntries: Uri | readonly [Uri, readonly Diagnostic[] | undefined][],
        diagnostics?: readonly Diagnostic[]
    ): void {
        if (Array.isArray(uriOrEntries)) {
            for (const [uri, diags] of uriOrEntries) {
                this._setOne(uri, diags);
            }
        } else {
            this._setOne(uriOrEntries as Uri, diagnostics);
        }
    }

    private _setOne(uri: Uri, diagnostics: readonly Diagnostic[] | undefined): void {
        const key = uri.toString();
        if (diagnostics === undefined || diagnostics.length === 0) {
            this._diagnostics.delete(key);
            this._uriMap.delete(key);
        } else {
            this._diagnostics.set(key, [...diagnostics]);
            this._uriMap.set(key, uri);
        }
    }

    delete(uri: Uri): void {
        const key = uri.toString();
        this._diagnostics.delete(key);
        this._uriMap.delete(key);
    }

    clear(): void {
        this._diagnostics.clear();
        this._uriMap.clear();
    }

    forEach(
        callback: (
            uri: Uri,
            diagnostics: readonly Diagnostic[],
            collection: DiagnosticCollection
        ) => any,
        thisArg?: any
    ): void {
        this._diagnostics.forEach((diags, key) => {
            const uri = this._uriMap.get(key);
            if (uri) {
                callback.call(thisArg, uri, diags, this);
            }
        });
    }

    get(uri: Uri): readonly Diagnostic[] | undefined {
        return this._diagnostics.get(uri.toString());
    }

    has(uri: Uri): boolean {
        return this._diagnostics.has(uri.toString());
    }

    dispose(): void {
        this._disposed = true;
        this.clear();
    }

    // Test affordances
    _isDisposed(): boolean {
        return this._disposed;
    }

    _getAll(): Map<string, Diagnostic[]> {
        return new Map(this._diagnostics);
    }
}

// Languages namespace
/**
 * MockLanguages - mock of the `languages` namespace providing registration
 * helpers and test affordances for language features.
 */
class MockLanguages {
    private _diagnosticCollections: Map<string, MockDiagnosticCollection> = new Map();
    private _registeredProviders: Map<string, any[]> = new Map();
    private _languageIds: string[] = [
        'plaintext',
        'javascript',
        'typescript',
        'json',
        'html',
        'css',
        'markdown',
    ];

    private _onDidChangeDiagnostics = new EventEmitter<{
        readonly uris: readonly Uri[];
    }>();
    get onDidChangeDiagnostics() {
        return this._onDidChangeDiagnostics.event;
    }

    getLanguages(): Thenable<string[]> {
        return Promise.resolve([...this._languageIds]);
    }

    setTextDocumentLanguage(
        document: TextDocument,
        languageId: string
    ): Thenable<TextDocument> {
        if (document instanceof MockTextDocument) {
            (document as any)._setLanguageId(languageId);
        }
        return Promise.resolve(document);
    }

    match(selector: any, document: TextDocument): number {
        // Simplified matching
        if (typeof selector === 'string') {
            return document.languageId === selector ? 10 : 0;
        }
        if (Array.isArray(selector)) {
            return Math.max(...selector.map((s) => this.match(s, document)));
        }
        if (selector.language && selector.language !== document.languageId) {
            return 0;
        }
        if (selector.scheme && selector.scheme !== document.uri.scheme) {
            return 0;
        }
        return 10;
    }

    createDiagnosticCollection(name?: string): DiagnosticCollection {
        const collectionName = name ?? `diagnostic-${this._diagnosticCollections.size}`;
        const collection = new MockDiagnosticCollection(collectionName);
        this._diagnosticCollections.set(collectionName, collection);
        return collection;
    }

    getDiagnostics(resource: Uri): readonly Diagnostic[];
    getDiagnostics(): [Uri, readonly Diagnostic[]][];
    getDiagnostics(
        resource?: Uri
    ): readonly Diagnostic[] | [Uri, readonly Diagnostic[]][] {
        if (resource) {
            const all: Diagnostic[] = [];
            this._diagnosticCollections.forEach((collection) => {
                const diags = collection.get(resource);
                if (diags) {
                    all.push(...diags);
                }
            });
            return all;
        }

        const result: [Uri, readonly Diagnostic[]][] = [];
        const uriDiags = new Map<string, { uri: Uri; diagnostics: Diagnostic[] }>();

        this._diagnosticCollections.forEach((collection) => {
            collection._getAll().forEach((diags, key) => {
                if (!uriDiags.has(key)) {
                    uriDiags.set(key, { uri: Uri.parse(key), diagnostics: [] });
                }
                uriDiags.get(key)!.diagnostics.push(...diags);
            });
        });

        uriDiags.forEach(({ uri, diagnostics }) => {
            result.push([uri, diagnostics]);
        });

        return result;
    }

    // Provider registration methods
    registerCompletionItemProvider(
        selector: any,
        provider: CompletionItemProvider,
        ...triggerCharacters: string[]
    ): Disposable {
        return this._registerProvider('completion', provider);
    }

    registerHoverProvider(selector: any, provider: HoverProvider): Disposable {
        return this._registerProvider('hover', provider);
    }

    registerDefinitionProvider(
        selector: any,
        provider: DefinitionProvider
    ): Disposable {
        return this._registerProvider('definition', provider);
    }

    registerTypeDefinitionProvider(
        selector: any,
        provider: TypeDefinitionProvider
    ): Disposable {
        return this._registerProvider('typeDefinition', provider);
    }

    registerImplementationProvider(
        selector: any,
        provider: ImplementationProvider
    ): Disposable {
        return this._registerProvider('implementation', provider);
    }

    registerReferenceProvider(selector: any, provider: ReferenceProvider): Disposable {
        return this._registerProvider('reference', provider);
    }

    registerDocumentHighlightProvider(
        selector: any,
        provider: DocumentHighlightProvider
    ): Disposable {
        return this._registerProvider('documentHighlight', provider);
    }

    registerDocumentSymbolProvider(
        selector: any,
        provider: DocumentSymbolProvider,
        metaData?: { label: string }
    ): Disposable {
        return this._registerProvider('documentSymbol', provider);
    }

    registerWorkspaceSymbolProvider(provider: WorkspaceSymbolProvider): Disposable {
        return this._registerProvider('workspaceSymbol', provider);
    }

    registerCodeActionsProvider(
        selector: any,
        provider: CodeActionProvider,
        metadata?: { providedCodeActionKinds?: readonly CodeActionKind[] }
    ): Disposable {
        return this._registerProvider('codeAction', provider);
    }

    registerCodeLensProvider(selector: any, provider: CodeLensProvider): Disposable {
        return this._registerProvider('codeLens', provider);
    }

    registerDocumentFormattingEditProvider(
        selector: any,
        provider: DocumentFormattingEditProvider
    ): Disposable {
        return this._registerProvider('documentFormatting', provider);
    }

    registerDocumentRangeFormattingEditProvider(
        selector: any,
        provider: DocumentRangeFormattingEditProvider
    ): Disposable {
        return this._registerProvider('documentRangeFormatting', provider);
    }

    registerOnTypeFormattingEditProvider(
        selector: any,
        provider: OnTypeFormattingEditProvider,
        firstTriggerCharacter: string,
        ...moreTriggerCharacter: string[]
    ): Disposable {
        return this._registerProvider('onTypeFormatting', provider);
    }

    registerRenameProvider(selector: any, provider: RenameProvider): Disposable {
        return this._registerProvider('rename', provider);
    }

    registerSignatureHelpProvider(
        selector: any,
        provider: SignatureHelpProvider,
        ...triggerCharacters: string[]
    ): Disposable;
    registerSignatureHelpProvider(
        selector: any,
        provider: SignatureHelpProvider,
        metadata: { triggerCharacters: string[]; retriggerCharacters: string[] }
    ): Disposable;
    registerSignatureHelpProvider(
        selector: any,
        provider: SignatureHelpProvider,
        metadataOrTrigger?: any,
        ...moreTriggerCharacters: string[]
    ): Disposable {
        return this._registerProvider('signatureHelp', provider);
    }

    registerFoldingRangeProvider(
        selector: any,
        provider: FoldingRangeProvider
    ): Disposable {
        return this._registerProvider('foldingRange', provider);
    }

    registerSelectionRangeProvider(
        selector: any,
        provider: SelectionRangeProvider
    ): Disposable {
        return this._registerProvider('selectionRange', provider);
    }

    registerDocumentLinkProvider(
        selector: any,
        provider: DocumentLinkProvider
    ): Disposable {
        return this._registerProvider('documentLink', provider);
    }

    createLanguageStatusItem(id: string, selector: any): LanguageStatusItem {
        const item: LanguageStatusItem = {
            id,
            selector,
            severity: LanguageStatusSeverity.Information,
            text: '',
            busy: false,
            dispose: () => {},
        };
        return item;
    }

    private _registerProvider(type: string, provider: any): Disposable {
        if (!this._registeredProviders.has(type)) {
            this._registeredProviders.set(type, []);
        }
        this._registeredProviders.get(type)!.push(provider);

        return new MockDisposable(() => {
            const providers = this._registeredProviders.get(type);
            if (providers) {
                const index = providers.indexOf(provider);
                if (index !== -1) {
                    providers.splice(index, 1);
                }
            }
        });
    }

    // Test affordances

    /** Get registered providers of a type */
    _getProviders(type: string): any[] {
        return this._registeredProviders.get(type) ?? [];
    }

    /** Add a language ID */
    _addLanguageId(languageId: string): void {
        if (!this._languageIds.includes(languageId)) {
            this._languageIds.push(languageId);
        }
    }

    /** Get diagnostic collections */
    _getDiagnosticCollections(): Map<string, MockDiagnosticCollection> {
        return new Map(this._diagnosticCollections);
    }

    /** Fire diagnostics changed event */
    _fireDiagnosticsChanged(uris: Uri[]): void {
        this._onDidChangeDiagnostics.fire({ uris });
    }

    /** Reset all state */
    _reset(): void {
        this._diagnosticCollections.forEach((c) => c.dispose());
        this._diagnosticCollections.clear();
        this._registeredProviders.clear();
        this._languageIds = [
            'plaintext',
            'javascript',
            'typescript',
            'json',
            'html',
            'css',
            'markdown',
        ];
    }
}

export const languages = new MockLanguages();
