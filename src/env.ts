/**
 * Env namespace - Mock implementation of VS Code env API
 */

import { EventEmitter } from './events';
import { Uri } from './uri';
import { UIKind, LogLevel } from './enums';

interface Thenable<T> {
    then<TResult>(
        onfulfilled?: ((value: T) => TResult | Thenable<TResult>) | undefined | null,
        onrejected?: ((reason: any) => TResult | Thenable<TResult>) | undefined | null
    ): Thenable<TResult>;
}

export interface Clipboard {
    readText(): Thenable<string>;
    writeText(value: string): Thenable<void>;
}

/**
 * MockClipboard - in-memory clipboard mock used by the env mock.
 */
export class MockClipboard implements Clipboard {
    private _content = '';

    readText(): Thenable<string> {
        return Promise.resolve(this._content);
    }

    writeText(value: string): Thenable<void> {
        this._content = value;
        return Promise.resolve();
    }

    // Test affordance
    _getContent(): string {
        return this._content;
    }

    _clear(): void {
        this._content = '';
    }
}

export interface TelemetryLogger {
    readonly onDidChangeEnableStates: import('./events').Event<TelemetryLogger>;
    readonly isUsageEnabled: boolean;
    readonly isErrorsEnabled: boolean;
    logUsage(eventName: string, data?: Record<string, any>): void;
    logError(eventNameOrException: string | Error, data?: Record<string, any>): void;
    dispose(): void;
}

/**
 * MockEnv - mock implementation of the `env` namespace providing
 * environment values and helpers for tests.
 */
export class MockEnv {
    private _appName = 'Visual Studio Code';
    private _appRoot = '/mock/vscode';
    private _appHost = 'desktop';
    private _uriScheme = 'vscode';
    private _language = 'en';
    private _clipboard = new MockClipboard();
    private _machineId = 'mock-machine-id';
    private _sessionId = 'mock-session-id';
    private _isNewAppInstall = false;
    private _isTelemetryEnabled = true;
    private _remoteName: string | undefined;
    private _shell = process.platform === 'win32' ? 'powershell.exe' : '/bin/bash';
    private _uiKind = UIKind.Desktop;
    private _logLevel = LogLevel.Info;

    private _onDidChangeLogLevel = new EventEmitter<LogLevel>();
    private _onDidChangeTelemetryEnabled = new EventEmitter<boolean>();
    private _onDidChangeShell = new EventEmitter<string>();

    get onDidChangeLogLevel() {
        return this._onDidChangeLogLevel.event;
    }
    get onDidChangeTelemetryEnabled() {
        return this._onDidChangeTelemetryEnabled.event;
    }
    get onDidChangeShell() {
        return this._onDidChangeShell.event;
    }

    get appName(): string {
        return this._appName;
    }

    get appRoot(): string {
        return this._appRoot;
    }

    get appHost(): string {
        return this._appHost;
    }

    get uriScheme(): string {
        return this._uriScheme;
    }

    get language(): string {
        return this._language;
    }

    get clipboard(): Clipboard {
        return this._clipboard;
    }

    get machineId(): string {
        return this._machineId;
    }

    get sessionId(): string {
        return this._sessionId;
    }

    get isNewAppInstall(): boolean {
        return this._isNewAppInstall;
    }

    get isTelemetryEnabled(): boolean {
        return this._isTelemetryEnabled;
    }

    get remoteName(): string | undefined {
        return this._remoteName;
    }

    get shell(): string {
        return this._shell;
    }

    get uiKind(): UIKind {
        return this._uiKind;
    }

    get logLevel(): LogLevel {
        return this._logLevel;
    }

    openExternal(target: Uri): Thenable<boolean> {
        // Mock - just return true
        return Promise.resolve(true);
    }

    asExternalUri(target: Uri): Thenable<Uri> {
        return Promise.resolve(target);
    }

    createTelemetryLogger(sender: any, options?: any): TelemetryLogger {
        return {
            onDidChangeEnableStates: new EventEmitter<TelemetryLogger>().event,
            isUsageEnabled: this._isTelemetryEnabled,
            isErrorsEnabled: this._isTelemetryEnabled,
            logUsage: () => {},
            logError: () => {},
            dispose: () => {},
        };
    }

    // Test affordances

    _setAppName(name: string): void {
        this._appName = name;
    }

    _setAppRoot(root: string): void {
        this._appRoot = root;
    }

    _setLanguage(language: string): void {
        this._language = language;
    }

    _setMachineId(id: string): void {
        this._machineId = id;
    }

    _setSessionId(id: string): void {
        this._sessionId = id;
    }

    _setTelemetryEnabled(enabled: boolean): void {
        this._isTelemetryEnabled = enabled;
        this._onDidChangeTelemetryEnabled.fire(enabled);
    }

    _setRemoteName(name: string | undefined): void {
        this._remoteName = name;
    }

    _setShell(shell: string): void {
        this._shell = shell;
        this._onDidChangeShell.fire(shell);
    }

    _setUIKind(kind: UIKind): void {
        this._uiKind = kind;
    }

    _setLogLevel(level: LogLevel): void {
        this._logLevel = level;
        this._onDidChangeLogLevel.fire(level);
    }

    _getClipboard(): MockClipboard {
        return this._clipboard;
    }

    _reset(): void {
        this._appName = 'Visual Studio Code';
        this._appRoot = '/mock/vscode';
        this._appHost = 'desktop';
        this._uriScheme = 'vscode';
        this._language = 'en';
        this._clipboard._clear();
        this._machineId = 'mock-machine-id';
        this._sessionId = 'mock-session-id';
        this._isNewAppInstall = false;
        this._isTelemetryEnabled = true;
        this._remoteName = undefined;
        this._shell = process.platform === 'win32' ? 'powershell.exe' : '/bin/bash';
        this._uiKind = UIKind.Desktop;
        this._logLevel = LogLevel.Info;
    }
}

export const env = new MockEnv();
