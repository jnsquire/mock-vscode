/**
 * Workspace namespace - Mock implementation of VS Code workspace API
 */

import { EventEmitter, Disposable, MockDisposable } from './events';
import { Uri } from './uri';
import { TextDocument, MockTextDocument } from './textDocument';
import { Range } from './position';
import { TextEdit, MockWorkspaceEdit } from './textEdit';
import { FileType } from './enums';
import type { ConfigurationTarget, TextDocumentSaveReason } from './enums';
import * as path from 'path';

// Workspace Folder
export interface WorkspaceFolder {
    readonly uri: Uri;
    readonly name: string;
    readonly index: number;
}

/**
 * MockWorkspaceFolder - represents a workspace folder in the mock
 * workspace implementation used for tests.
 */
class MockWorkspaceFolder implements WorkspaceFolder {
    constructor(
        public readonly uri: Uri,
        public readonly name: string,
        public readonly index: number
    ) {}
}

// Configuration
export interface WorkspaceConfiguration {
    get<T>(section: string): T | undefined;
    get<T>(section: string, defaultValue: T): T;
    has(section: string): boolean;
    inspect<T>(section: string):
        | {
              key: string;
              defaultValue?: T;
              globalValue?: T;
              workspaceValue?: T;
              workspaceFolderValue?: T;
          }
        | undefined;
    update(
        section: string,
        value: any,
        configurationTarget?: ConfigurationTarget | boolean,
        overrideInLanguage?: boolean
    ): Thenable<void>;
    readonly [key: string]: any;
}

interface Thenable<T> {
    then<TResult>(
        onfulfilled?: ((value: T) => TResult | Thenable<TResult>) | undefined | null,
        onrejected?: ((reason: any) => TResult | Thenable<TResult>) | undefined | null
    ): Thenable<TResult>;
}

/**
 * MockWorkspaceConfiguration - a mock configuration object returned by
 * the mock workspace `getConfiguration` implementation.
 */
class MockWorkspaceConfiguration implements WorkspaceConfiguration {
    private _values: Map<string, any> = new Map();
    private _sectionPrefix: string;

    constructor(sectionPrefix: string = '', initialValues: Record<string, any> = {}) {
        this._sectionPrefix = sectionPrefix;
        Object.entries(initialValues).forEach(([key, value]) => {
            this._values.set(key, value);
        });
    }

    get<T>(section: string, defaultValue?: T): T | undefined {
        const fullKey = this._sectionPrefix
            ? `${this._sectionPrefix}.${section}`
            : section;

        // Try exact match first
        if (this._values.has(fullKey)) {
            return this._values.get(fullKey) as T;
        }

        // Try without prefix
        if (this._values.has(section)) {
            return this._values.get(section) as T;
        }

        return defaultValue;
    }

    has(section: string): boolean {
        const fullKey = this._sectionPrefix
            ? `${this._sectionPrefix}.${section}`
            : section;
        return this._values.has(fullKey) || this._values.has(section);
    }

    inspect<T>(section: string):
        | {
              key: string;
              defaultValue?: T;
              globalValue?: T;
              workspaceValue?: T;
              workspaceFolderValue?: T;
          }
        | undefined {
        const fullKey = this._sectionPrefix
            ? `${this._sectionPrefix}.${section}`
            : section;
        const value = this._values.get(fullKey) ?? this._values.get(section);

        if (value === undefined) {
            return undefined;
        }

        return {
            key: fullKey,
            globalValue: value,
        };
    }

    update(
        section: string,
        value: any,
        configurationTarget?: ConfigurationTarget | boolean,
        overrideInLanguage?: boolean
    ): Thenable<void> {
        const fullKey = this._sectionPrefix
            ? `${this._sectionPrefix}.${section}`
            : section;
        if (value === undefined) {
            this._values.delete(fullKey);
        } else {
            this._values.set(fullKey, value);
        }
        return Promise.resolve();
    }

    // Test affordance
    _set(section: string, value: any): void {
        this._values.set(section, value);
    }

    _getAll(): Map<string, any> {
        return new Map(this._values);
    }
}

// File System
export interface FileStat {
    type: FileType;
    ctime: number;
    mtime: number;
    size: number;
}

export interface FileSystem {
    stat(uri: Uri): Thenable<FileStat>;
    readDirectory(uri: Uri): Thenable<[string, FileType][]>;
    createDirectory(uri: Uri): Thenable<void>;
    readFile(uri: Uri): Thenable<Uint8Array>;
    writeFile(uri: Uri, content: Uint8Array): Thenable<void>;
    delete(
        uri: Uri,
        options?: { recursive?: boolean; useTrash?: boolean }
    ): Thenable<void>;
    rename(source: Uri, target: Uri, options?: { overwrite?: boolean }): Thenable<void>;
    copy(source: Uri, target: Uri, options?: { overwrite?: boolean }): Thenable<void>;
    isWritableFileSystem(scheme: string): boolean | undefined;
}

/**
 * MockFileSystem - an in-memory FileSystem implementation used by the
 * mock `workspace` to simulate FS operations in tests.
 */
export class MockFileSystem implements FileSystem {
    private _files: Map<
        string,
        { content: Uint8Array; type: FileType; ctime: number; mtime: number }
    > = new Map();

    stat(uri: Uri): Thenable<FileStat> {
        const key = uri.toString();
        const file = this._files.get(key);

        if (!file) {
            return Promise.reject(new Error(`File not found: ${uri.toString()}`));
        }

        return Promise.resolve({
            type: file.type,
            ctime: file.ctime,
            mtime: file.mtime,
            size: file.content.length,
        });
    }

    readDirectory(uri: Uri): Thenable<[string, FileType][]> {
        const basePath = uri.path.endsWith('/') ? uri.path : uri.path + '/';
        const entries: [string, FileType][] = [];
        const seen = new Set<string>();

        this._files.forEach((file, key) => {
            const fileUri = Uri.parse(key);
            if (fileUri.path.startsWith(basePath)) {
                const relativePath = fileUri.path.substring(basePath.length);
                const firstPart = relativePath.split('/')[0];
                if (firstPart && !seen.has(firstPart)) {
                    seen.add(firstPart);
                    const isDir = relativePath.includes('/');
                    entries.push([firstPart, isDir ? FileType.Directory : file.type]);
                }
            }
        });

        return Promise.resolve(entries);
    }

    createDirectory(uri: Uri): Thenable<void> {
        const key = uri.toString();
        const now = Date.now();
        this._files.set(key, {
            content: new Uint8Array(0),
            type: FileType.Directory,
            ctime: now,
            mtime: now,
        });
        return Promise.resolve();
    }

    readFile(uri: Uri): Thenable<Uint8Array> {
        const key = uri.toString();
        const file = this._files.get(key);

        if (!file) {
            return Promise.reject(new Error(`File not found: ${uri.toString()}`));
        }

        return Promise.resolve(file.content);
    }

    writeFile(uri: Uri, content: Uint8Array): Thenable<void> {
        const key = uri.toString();
        const now = Date.now();
        const existing = this._files.get(key);

        this._files.set(key, {
            content,
            type: FileType.File,
            ctime: existing?.ctime ?? now,
            mtime: now,
        });

        return Promise.resolve();
    }

    delete(
        uri: Uri,
        options?: { recursive?: boolean; useTrash?: boolean }
    ): Thenable<void> {
        const key = uri.toString();

        if (options?.recursive) {
            const basePath = uri.path.endsWith('/') ? uri.path : uri.path + '/';
            const keysToDelete: string[] = [];

            this._files.forEach((_, k) => {
                const fileUri = Uri.parse(k);
                if (fileUri.path.startsWith(basePath) || fileUri.path === uri.path) {
                    keysToDelete.push(k);
                }
            });

            keysToDelete.forEach((k) => this._files.delete(k));
        } else {
            this._files.delete(key);
        }

        return Promise.resolve();
    }

    rename(
        source: Uri,
        target: Uri,
        options?: { overwrite?: boolean }
    ): Thenable<void> {
        const sourceKey = source.toString();
        const targetKey = target.toString();
        const file = this._files.get(sourceKey);

        if (!file) {
            return Promise.reject(new Error(`File not found: ${source.toString()}`));
        }

        if (this._files.has(targetKey) && !options?.overwrite) {
            return Promise.reject(new Error(`Target exists: ${target.toString()}`));
        }

        this._files.set(targetKey, { ...file, mtime: Date.now() });
        this._files.delete(sourceKey);

        return Promise.resolve();
    }

    copy(source: Uri, target: Uri, options?: { overwrite?: boolean }): Thenable<void> {
        const sourceKey = source.toString();
        const targetKey = target.toString();
        const file = this._files.get(sourceKey);

        if (!file) {
            return Promise.reject(new Error(`File not found: ${source.toString()}`));
        }

        if (this._files.has(targetKey) && !options?.overwrite) {
            return Promise.reject(new Error(`Target exists: ${target.toString()}`));
        }

        const now = Date.now();
        this._files.set(targetKey, { ...file, ctime: now, mtime: now });

        return Promise.resolve();
    }

    isWritableFileSystem(scheme: string): boolean | undefined {
        return scheme === 'file';
    }

    // Test affordances
    _addFile(uri: Uri, content: string | Uint8Array): void {
        const key = uri.toString();
        const now = Date.now();
        const bytes =
            typeof content === 'string' ? new TextEncoder().encode(content) : content;

        this._files.set(key, {
            content: bytes,
            type: FileType.File,
            ctime: now,
            mtime: now,
        });
    }

    _clear(): void {
        this._files.clear();
    }

    _getFiles(): Map<string, { content: Uint8Array; type: FileType }> {
        return new Map(
            Array.from(this._files.entries()).map(([k, v]) => [
                k,
                { content: v.content, type: v.type },
            ])
        );
    }
}

/** Type guard for tests to access mock-only file system affordances. */
export function isMockFileSystem(fs: FileSystem): fs is MockFileSystem {
    return fs instanceof MockFileSystem;
}

/** Assert helper for tests to access mock-only file system affordances. */
export function asMockFileSystem(fs: FileSystem): MockFileSystem {
    if (!isMockFileSystem(fs)) {
        throw new Error('Expected a MockFileSystem instance');
    }
    return fs;
}

// Text Document Content Provider
export interface TextDocumentContentProvider {
    onDidChange?: import('./events').Event<Uri>;
    provideTextDocumentContent(
        uri: Uri,
        token: import('./events').CancellationToken
    ): string | Thenable<string | null | undefined> | null | undefined;
}

// File System Watcher
export interface FileSystemWatcher extends Disposable {
    readonly ignoreCreateEvents: boolean;
    readonly ignoreChangeEvents: boolean;
    readonly ignoreDeleteEvents: boolean;
    readonly onDidCreate: import('./events').Event<Uri>;
    readonly onDidChange: import('./events').Event<Uri>;
    readonly onDidDelete: import('./events').Event<Uri>;
}

/**
 * MockFileSystemWatcher - simple watcher that emits file change events
 * for the mock file system used in tests.
 */
export class MockFileSystemWatcher implements FileSystemWatcher {
    private _disposed = false;
    private _onDidCreate = new EventEmitter<Uri>();
    private _onDidChange = new EventEmitter<Uri>();
    private _onDidDelete = new EventEmitter<Uri>();

    constructor(
        public readonly globPattern: string,
        public readonly ignoreCreateEvents: boolean = false,
        public readonly ignoreChangeEvents: boolean = false,
        public readonly ignoreDeleteEvents: boolean = false
    ) {}

    get onDidCreate() {
        return this._onDidCreate.event;
    }
    get onDidChange() {
        return this._onDidChange.event;
    }
    get onDidDelete() {
        return this._onDidDelete.event;
    }

    dispose(): void {
        this._disposed = true;
        this._onDidCreate.dispose();
        this._onDidChange.dispose();
        this._onDidDelete.dispose();
    }

    // Test affordances
    _fireCreate(uri: Uri): void {
        if (!this.ignoreCreateEvents) {
            this._onDidCreate.fire(uri);
        }
    }

    _fireChange(uri: Uri): void {
        if (!this.ignoreChangeEvents) {
            this._onDidChange.fire(uri);
        }
    }

    _fireDelete(uri: Uri): void {
        if (!this.ignoreDeleteEvents) {
            this._onDidDelete.fire(uri);
        }
    }
}

/** Type guard for tests to access mock-only file system watcher affordances. */
export function isMockFileSystemWatcher(
    watcher: FileSystemWatcher
): watcher is MockFileSystemWatcher {
    return watcher instanceof MockFileSystemWatcher;
}

/** Assert helper for tests to access mock-only file system watcher affordances. */
export function asMockFileSystemWatcher(
    watcher: FileSystemWatcher
): MockFileSystemWatcher {
    if (!isMockFileSystemWatcher(watcher)) {
        throw new Error('Expected a MockFileSystemWatcher instance');
    }
    return watcher;
}

// Workspace namespace
/**
 * MockWorkspace - top-level mock of the `workspace` namespace exposing
 * file system, workspace folders and configuration helpers for tests.
 */
class MockWorkspace {
    private _workspaceFolders: WorkspaceFolder[] = [];
    private _textDocuments: TextDocument[] = [];
    private _configuration: Map<string, MockWorkspaceConfiguration> = new Map();
    private _rootConfiguration = new MockWorkspaceConfiguration();
    private _fs = new MockFileSystem();
    private _fileSystemWatchers: MockFileSystemWatcher[] = [];
    private _name: string | undefined;
    private _workspaceFile: Uri | undefined;
    private _isTrusted = true;

    // Event emitters
    private _onDidOpenTextDocument = new EventEmitter<TextDocument>();
    private _onDidCloseTextDocument = new EventEmitter<TextDocument>();
    private _onDidChangeTextDocument = new EventEmitter<{
        document: TextDocument;
        contentChanges: readonly {
            range: Range;
            rangeOffset: number;
            rangeLength: number;
            text: string;
        }[];
        reason?: number;
    }>();
    private _onDidSaveTextDocument = new EventEmitter<TextDocument>();
    private _onWillSaveTextDocument = new EventEmitter<{
        document: TextDocument;
        reason: TextDocumentSaveReason;
        waitUntil(thenable: Thenable<readonly TextEdit[]>): void;
    }>();
    private _onDidChangeWorkspaceFolders = new EventEmitter<{
        added: readonly WorkspaceFolder[];
        removed: readonly WorkspaceFolder[];
    }>();
    private _onDidChangeConfiguration = new EventEmitter<{
        affectsConfiguration(section: string, scope?: Uri | WorkspaceFolder): boolean;
    }>();
    private _onDidCreateFiles = new EventEmitter<{ readonly files: readonly Uri[] }>();
    private _onDidDeleteFiles = new EventEmitter<{ readonly files: readonly Uri[] }>();
    private _onDidRenameFiles = new EventEmitter<{
        readonly files: readonly { readonly oldUri: Uri; readonly newUri: Uri }[];
    }>();
    private _onDidGrantWorkspaceTrust = new EventEmitter<void>();

    // Events
    get onDidOpenTextDocument() {
        return this._onDidOpenTextDocument.event;
    }
    get onDidCloseTextDocument() {
        return this._onDidCloseTextDocument.event;
    }
    get onDidChangeTextDocument() {
        return this._onDidChangeTextDocument.event;
    }
    get onDidSaveTextDocument() {
        return this._onDidSaveTextDocument.event;
    }
    get onWillSaveTextDocument() {
        return this._onWillSaveTextDocument.event;
    }
    get onDidChangeWorkspaceFolders() {
        return this._onDidChangeWorkspaceFolders.event;
    }
    get onDidChangeConfiguration() {
        return this._onDidChangeConfiguration.event;
    }
    get onDidCreateFiles() {
        return this._onDidCreateFiles.event;
    }
    get onDidDeleteFiles() {
        return this._onDidDeleteFiles.event;
    }
    get onDidRenameFiles() {
        return this._onDidRenameFiles.event;
    }
    get onDidGrantWorkspaceTrust() {
        return this._onDidGrantWorkspaceTrust.event;
    }

    get workspaceFolders(): readonly WorkspaceFolder[] | undefined {
        return this._workspaceFolders.length > 0 ? this._workspaceFolders : undefined;
    }

    get name(): string | undefined {
        return this._name;
    }

    get workspaceFile(): Uri | undefined {
        return this._workspaceFile;
    }

    get fs(): FileSystem {
        return this._fs;
    }

    get textDocuments(): readonly TextDocument[] {
        return this._textDocuments;
    }

    get isTrusted(): boolean {
        return this._isTrusted;
    }

    getWorkspaceFolder(uri: Uri): WorkspaceFolder | undefined {
        for (const folder of this._workspaceFolders) {
            if (uri.path.startsWith(folder.uri.path)) {
                return folder;
            }
        }
        return undefined;
    }

    asRelativePath(pathOrUri: string | Uri, includeWorkspaceFolder?: boolean): string {
        const uriPath = typeof pathOrUri === 'string' ? pathOrUri : pathOrUri.path;

        for (const folder of this._workspaceFolders) {
            if (uriPath.startsWith(folder.uri.path)) {
                let relative = uriPath.substring(folder.uri.path.length);
                if (relative.startsWith('/')) {
                    relative = relative.substring(1);
                }
                if (includeWorkspaceFolder && this._workspaceFolders.length > 1) {
                    return `${folder.name}/${relative}`;
                }
                return relative;
            }
        }

        return typeof pathOrUri === 'string' ? pathOrUri : pathOrUri.path;
    }

    getConfiguration(
        section?: string,
        scope?: Uri | WorkspaceFolder | null
    ): WorkspaceConfiguration {
        if (!section) {
            return this._rootConfiguration;
        }

        if (!this._configuration.has(section)) {
            this._configuration.set(section, new MockWorkspaceConfiguration(section));
        }
        return this._configuration.get(section)!;
    }

    openTextDocument(uri: Uri): Thenable<TextDocument>;
    openTextDocument(fileName: string): Thenable<TextDocument>;
    openTextDocument(options?: {
        language?: string;
        content?: string;
    }): Thenable<TextDocument>;
    openTextDocument(
        uriOrFileNameOrOptions?: Uri | string | { language?: string; content?: string }
    ): Thenable<TextDocument> {
        let document: MockTextDocument;

        if (uriOrFileNameOrOptions === undefined) {
            document = new MockTextDocument({ isUntitled: true });
        } else if (typeof uriOrFileNameOrOptions === 'string') {
            document = new MockTextDocument({ uri: Uri.file(uriOrFileNameOrOptions) });
        } else if (uriOrFileNameOrOptions instanceof Uri) {
            document = new MockTextDocument({ uri: uriOrFileNameOrOptions });
        } else {
            document = new MockTextDocument({
                languageId: uriOrFileNameOrOptions.language ?? 'plaintext',
                content: uriOrFileNameOrOptions.content ?? '',
                isUntitled: true,
            });
        }

        this._textDocuments.push(document);
        this._onDidOpenTextDocument.fire(document);

        return Promise.resolve(document);
    }

    createFileSystemWatcher(
        globPattern: string | { baseUri: Uri; base: string; pattern: string },
        ignoreCreateEvents?: boolean,
        ignoreChangeEvents?: boolean,
        ignoreDeleteEvents?: boolean
    ): MockFileSystemWatcher {
        const pattern =
            typeof globPattern === 'string' ? globPattern : globPattern.pattern;
        const watcher = new MockFileSystemWatcher(
            pattern,
            ignoreCreateEvents,
            ignoreChangeEvents,
            ignoreDeleteEvents
        );
        this._fileSystemWatchers.push(watcher);
        return watcher;
    }

    findFiles(
        include: string | { baseUri: Uri; base: string; pattern: string },
        exclude?: string | null,
        maxResults?: number,
        token?: import('./events').CancellationToken
    ): Thenable<Uri[]> {
        // Simple mock - return empty array by default
        // Can be extended via test affordances
        return Promise.resolve([]);
    }

    saveAll(includeUntitled?: boolean): Thenable<boolean> {
        for (const doc of this._textDocuments) {
            if (doc instanceof MockTextDocument) {
                if (!doc.isUntitled || includeUntitled) {
                    doc._setDirty(false);
                    this._onDidSaveTextDocument.fire(doc);
                }
            }
        }
        return Promise.resolve(true);
    }

    applyEdit(edit: MockWorkspaceEdit): Thenable<boolean> {
        for (const [uri, edits] of edit.entries()) {
            let doc = this._textDocuments.find(
                (d) => d.uri.toString() === uri.toString()
            );

            if (!doc) {
                doc = new MockTextDocument({ uri });
                this._textDocuments.push(doc);
            }

            if (doc instanceof MockTextDocument) {
                let content = doc._getContent();

                // Sort edits in reverse order
                const sortedEdits = [...edits].sort((a, b) => {
                    return doc!.offsetAt(b.range.start) - doc!.offsetAt(a.range.start);
                });

                for (const textEdit of sortedEdits) {
                    const startOffset = doc.offsetAt(textEdit.range.start);
                    const endOffset = doc.offsetAt(textEdit.range.end);
                    content =
                        content.substring(0, startOffset) +
                        textEdit.newText +
                        content.substring(endOffset);
                }

                doc._setContent(content);
            }
        }

        return Promise.resolve(true);
    }

    registerTextDocumentContentProvider(
        scheme: string,
        provider: TextDocumentContentProvider
    ): Disposable {
        return new MockDisposable();
    }

    updateWorkspaceFolders(
        start: number,
        deleteCount: number | undefined | null,
        ...workspaceFoldersToAdd: { uri: Uri; name?: string }[]
    ): boolean {
        const removed = this._workspaceFolders.splice(
            start,
            deleteCount ?? 0,
            ...workspaceFoldersToAdd.map(
                (f, i) =>
                    new MockWorkspaceFolder(
                        f.uri,
                        f.name ?? path.basename(f.uri.path),
                        start + i
                    )
            )
        );

        // Re-index
        this._workspaceFolders.forEach((f, i) => {
            (f as MockWorkspaceFolder) = new MockWorkspaceFolder(f.uri, f.name, i);
        });

        this._onDidChangeWorkspaceFolders.fire({
            added: workspaceFoldersToAdd.map(
                (f, i) => this._workspaceFolders[start + i]
            ),
            removed,
        });

        return true;
    }

    // Test affordances

    /** Add a workspace folder */
    _addWorkspaceFolder(uri: Uri, name?: string): WorkspaceFolder {
        const folder = new MockWorkspaceFolder(
            uri,
            name ?? path.basename(uri.path),
            this._workspaceFolders.length
        );
        this._workspaceFolders.push(folder);
        this._onDidChangeWorkspaceFolders.fire({ added: [folder], removed: [] });
        return folder;
    }

    /** Set workspace name */
    _setName(name: string | undefined): void {
        this._name = name;
    }

    /** Set workspace file */
    _setWorkspaceFile(uri: Uri | undefined): void {
        this._workspaceFile = uri;
    }

    /** Set trust state */
    _setTrusted(trusted: boolean): void {
        const wasTrusted = this._isTrusted;
        this._isTrusted = trusted;
        if (!wasTrusted && trusted) {
            this._onDidGrantWorkspaceTrust.fire();
        }
    }

    /** Add a configuration value */
    _setConfiguration(section: string, key: string, value: any): void {
        if (!this._configuration.has(section)) {
            this._configuration.set(section, new MockWorkspaceConfiguration(section));
        }
        this._configuration.get(section)!._set(key, value);
        this._onDidChangeConfiguration.fire({
            affectsConfiguration: (s) => s.startsWith(section),
        });
    }

    /** Add a text document */
    _addTextDocument(document: TextDocument): void {
        this._textDocuments.push(document);
        this._onDidOpenTextDocument.fire(document);
    }

    /** Close a text document */
    _closeTextDocument(document: TextDocument): void {
        const index = this._textDocuments.indexOf(document);
        if (index !== -1) {
            this._textDocuments.splice(index, 1);
            if (document instanceof MockTextDocument) {
                document._setClosed(true);
            }
            this._onDidCloseTextDocument.fire(document);
        }
    }

    /** Get file system for testing */
    _getFileSystem(): MockFileSystem {
        return this._fs;
    }

    /** Get all file system watchers */
    _getFileSystemWatchers(): MockFileSystemWatcher[] {
        return [...this._fileSystemWatchers];
    }

    /** Reset all state */
    _reset(): void {
        this._workspaceFolders = [];
        this._textDocuments = [];
        this._configuration.clear();
        this._rootConfiguration = new MockWorkspaceConfiguration();
        this._fs._clear();
        this._fileSystemWatchers = [];
        this._name = undefined;
        this._workspaceFile = undefined;
        this._isTrusted = true;
    }
}

export const workspace = new MockWorkspace();
