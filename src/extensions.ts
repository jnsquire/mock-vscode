/**
 * Extensions namespace - Mock implementation of VS Code extensions API
 */

import { EventEmitter, Disposable } from './events';
import { Uri } from './uri';
import { ExtensionKind, ExtensionMode } from './enums';

export interface Extension<T> {
    readonly id: string;
    readonly extensionUri: Uri;
    readonly extensionPath: string;
    readonly isActive: boolean;
    readonly packageJSON: any;
    readonly extensionKind: ExtensionKind;
    readonly exports: T;
    activate(): Thenable<T>;
}

interface Thenable<T> {
    then<TResult>(
        onfulfilled?: ((value: T) => TResult | Thenable<TResult>) | undefined | null,
        onrejected?: ((reason: any) => TResult | Thenable<TResult>) | undefined | null
    ): Thenable<TResult>;
}

export interface ExtensionContext {
    readonly subscriptions: { dispose(): any }[];
    readonly workspaceState: Memento;
    readonly globalState: Memento & { setKeysForSync(keys: readonly string[]): void };
    readonly secrets: SecretStorage;
    readonly extensionUri: Uri;
    readonly extensionPath: string;
    readonly environmentVariableCollection: any;
    readonly storagePath: string | undefined;
    readonly globalStoragePath: string;
    readonly logPath: string;
    readonly extensionMode: ExtensionMode;
    readonly extension: Extension<any>;
    asAbsolutePath(relativePath: string): string;
    readonly storageUri: Uri | undefined;
    readonly globalStorageUri: Uri;
    readonly logUri: Uri;
}

export interface Memento {
    keys(): readonly string[];
    get<T>(key: string): T | undefined;
    get<T>(key: string, defaultValue: T): T;
    update(key: string, value: any): Thenable<void>;
}

export interface SecretStorage {
    get(key: string): Thenable<string | undefined>;
    store(key: string, value: string): Thenable<void>;
    delete(key: string): Thenable<void>;
    onDidChange: import('./events').Event<{ key: string }>;
}

/**
 * MockMemento - simple key/value store used to mock extension storage
 * across activation scopes in tests.
 */
class MockMemento implements Memento {
    private _storage: Map<string, any> = new Map();

    keys(): readonly string[] {
        return Array.from(this._storage.keys());
    }

    get<T>(key: string, defaultValue?: T): T | undefined {
        if (this._storage.has(key)) {
            return this._storage.get(key) as T;
        }
        return defaultValue;
    }

    update(key: string, value: any): Thenable<void> {
        if (value === undefined) {
            this._storage.delete(key);
        } else {
            this._storage.set(key, value);
        }
        return Promise.resolve();
    }

    // Test affordance
    _clear(): void {
        this._storage.clear();
    }

    _getAll(): Map<string, any> {
        return new Map(this._storage);
    }
}

/**
 * MockGlobalMemento - global-scoped mock storage for extensions.
 */
class MockGlobalMemento extends MockMemento {
    private _syncKeys: Set<string> = new Set();

    setKeysForSync(keys: readonly string[]): void {
        this._syncKeys = new Set(keys);
    }

    _getSyncKeys(): Set<string> {
        return new Set(this._syncKeys);
    }
}

/**
 * MockSecretStorage - in-memory secret storage mock for testing.
 */
class MockSecretStorage implements SecretStorage {
    private _secrets: Map<string, string> = new Map();
    private _onDidChange = new EventEmitter<{ key: string }>();

    get onDidChange() {
        return this._onDidChange.event;
    }

    get(key: string): Thenable<string | undefined> {
        return Promise.resolve(this._secrets.get(key));
    }

    store(key: string, value: string): Thenable<void> {
        this._secrets.set(key, value);
        this._onDidChange.fire({ key });
        return Promise.resolve();
    }

    delete(key: string): Thenable<void> {
        this._secrets.delete(key);
        this._onDidChange.fire({ key });
        return Promise.resolve();
    }

    // Test affordance
    _clear(): void {
        this._secrets.clear();
    }

    _getAll(): Map<string, string> {
        return new Map(this._secrets);
    }
}

/**
 * MockExtension - represents a mock extension instance returned by the
 * `extensions` mock for activation and testing purposes.
 */
export class MockExtension<T> implements Extension<T> {
    private _isActive = false;
    private _exports: T;

    constructor(
        public readonly id: string,
        public readonly extensionUri: Uri,
        public readonly packageJSON: any = {},
        public readonly extensionKind: ExtensionKind = ExtensionKind.Workspace,
        exports?: T
    ) {
        this._exports = exports ?? ({} as T);
    }

    get extensionPath(): string {
        return this.extensionUri.fsPath;
    }

    get isActive(): boolean {
        return this._isActive;
    }

    get exports(): T {
        return this._exports;
    }

    activate(): Thenable<T> {
        this._isActive = true;
        return Promise.resolve(this._exports);
    }

    // Test affordances
    _setActive(active: boolean): void {
        this._isActive = active;
    }

    _setExports(exports: T): void {
        this._exports = exports;
    }
}

export interface MockExtensionContextOptions {
    extensionId?: string;
    extensionUri?: Uri;
    extensionMode?: ExtensionMode;
    storagePath?: string;
    globalStoragePath?: string;
    logPath?: string;
}

/**
 * MockExtensionContext - mock implementation of `ExtensionContext`
 * used when activating mock extensions in tests.
 */
export class MockExtensionContext implements ExtensionContext {
    public readonly subscriptions: { dispose(): any }[] = [];
    public readonly workspaceState: MockMemento;
    public readonly globalState: MockGlobalMemento;
    public readonly secrets: MockSecretStorage;
    public readonly extensionUri: Uri;
    public readonly extensionMode: ExtensionMode;
    public readonly storagePath: string | undefined;
    public readonly globalStoragePath: string;
    public readonly logPath: string;
    public readonly extension: Extension<any>;
    public readonly environmentVariableCollection: any = {};

    constructor(options: MockExtensionContextOptions = {}) {
        this.extensionUri = options.extensionUri ?? Uri.file('/mock/extension');
        this.extensionMode = options.extensionMode ?? ExtensionMode.Test;
        this.storagePath = options.storagePath ?? '/mock/storage';
        this.globalStoragePath = options.globalStoragePath ?? '/mock/global-storage';
        this.logPath = options.logPath ?? '/mock/logs';

        this.workspaceState = new MockMemento();
        this.globalState = new MockGlobalMemento();
        this.secrets = new MockSecretStorage();

        this.extension = new MockExtension(
            options.extensionId ?? 'mock.extension',
            this.extensionUri
        );
    }

    get extensionPath(): string {
        return this.extensionUri.fsPath;
    }

    get storageUri(): Uri | undefined {
        return this.storagePath ? Uri.file(this.storagePath) : undefined;
    }

    get globalStorageUri(): Uri {
        return Uri.file(this.globalStoragePath);
    }

    get logUri(): Uri {
        return Uri.file(this.logPath);
    }

    asAbsolutePath(relativePath: string): string {
        return `${this.extensionPath}/${relativePath}`;
    }

    // Test affordances
    _reset(): void {
        this.subscriptions.forEach((d) => d.dispose());
        this.subscriptions.length = 0;
        (this.workspaceState as MockMemento)._clear();
        (this.globalState as MockGlobalMemento)._clear();
        (this.secrets as MockSecretStorage)._clear();
    }
}

// Extensions namespace
/**
 * MockExtensions - top-level mock for the `extensions` namespace,
 * exposing test-friendly extension management functions.
 */
class MockExtensions {
    private _extensions: Map<string, MockExtension<any>> = new Map();
    private _onDidChange = new EventEmitter<void>();

    get onDidChange() {
        return this._onDidChange.event;
    }

    get all(): readonly Extension<any>[] {
        return Array.from(this._extensions.values());
    }

    getExtension<T>(extensionId: string): Extension<T> | undefined {
        return this._extensions.get(extensionId) as Extension<T> | undefined;
    }

    // Test affordances

    /** Register a mock extension */
    _registerExtension<T>(
        id: string,
        extensionUri?: Uri,
        packageJSON?: any,
        exports?: T
    ): MockExtension<T> {
        const ext = new MockExtension<T>(
            id,
            extensionUri ?? Uri.file(`/extensions/${id}`),
            packageJSON ?? { name: id },
            ExtensionKind.Workspace,
            exports
        );
        this._extensions.set(id, ext);
        this._onDidChange.fire();
        return ext;
    }

    /** Unregister an extension */
    _unregisterExtension(id: string): boolean {
        const result = this._extensions.delete(id);
        if (result) {
            this._onDidChange.fire();
        }
        return result;
    }

    /** Reset all extensions */
    _reset(): void {
        this._extensions.clear();
        this._onDidChange.fire();
    }

    /** Get extension count */
    _getCount(): number {
        return this._extensions.size;
    }
}

export const extensions = new MockExtensions();
