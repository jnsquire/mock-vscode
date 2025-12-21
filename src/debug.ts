/**
 * Debug namespace - Mock implementation of VS Code debug API
 */

import { EventEmitter, Disposable, MockDisposable } from './events';
import { Uri } from './uri';
import type { DebugConsoleMode } from './enums';

interface Thenable<T> {
    then<TResult>(
        onfulfilled?: ((value: T) => TResult | Thenable<TResult>) | undefined | null,
        onrejected?: ((reason: any) => TResult | Thenable<TResult>) | undefined | null
    ): Thenable<TResult>;
}

export interface DebugConfiguration {
    type: string;
    name: string;
    request: string;
    [key: string]: any;
}

export interface DebugSession {
    readonly id: string;
    readonly type: string;
    readonly name: string;
    readonly workspaceFolder: import('./workspace').WorkspaceFolder | undefined;
    readonly configuration: DebugConfiguration;
    readonly parentSession?: DebugSession;
    customRequest(command: string, args?: any): Thenable<any>;
    getDebugProtocolBreakpoint(breakpoint: Breakpoint): Thenable<any>;
}

export interface Breakpoint {
    readonly id: string;
    readonly enabled: boolean;
    readonly condition?: string;
    readonly hitCondition?: string;
    readonly logMessage?: string;
}

export class SourceBreakpoint implements Breakpoint {
    readonly id: string;
    readonly enabled: boolean;
    readonly condition?: string;
    readonly hitCondition?: string;
    readonly logMessage?: string;
    readonly location: import('./position').Location;

    constructor(
        location: import('./position').Location,
        enabled?: boolean,
        condition?: string,
        hitCondition?: string,
        logMessage?: string
    ) {
        this.id = `bp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        this.location = location;
        this.enabled = enabled ?? true;
        this.condition = condition;
        this.hitCondition = hitCondition;
        this.logMessage = logMessage;
    }
}

export class FunctionBreakpoint implements Breakpoint {
    readonly id: string;
    readonly enabled: boolean;
    readonly condition?: string;
    readonly hitCondition?: string;
    readonly logMessage?: string;
    readonly functionName: string;

    constructor(
        functionName: string,
        enabled?: boolean,
        condition?: string,
        hitCondition?: string,
        logMessage?: string
    ) {
        this.id = `fbp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        this.functionName = functionName;
        this.enabled = enabled ?? true;
        this.condition = condition;
        this.hitCondition = hitCondition;
        this.logMessage = logMessage;
    }
}

export interface DebugAdapterExecutable {
    readonly command: string;
    readonly args: readonly string[];
    readonly options?: { env?: { [key: string]: string }; cwd?: string };
}

export interface DebugAdapterServer {
    readonly port: number;
    readonly host?: string;
}

export interface DebugAdapterDescriptorFactory {
    createDebugAdapterDescriptor(
        session: DebugSession,
        executable: DebugAdapterExecutable | undefined
    ): ProviderResult<DebugAdapterExecutable | DebugAdapterServer>;
}

export interface DebugConfigurationProvider {
    provideDebugConfigurations?(
        folder: import('./workspace').WorkspaceFolder | undefined,
        token?: import('./events').CancellationToken
    ): ProviderResult<DebugConfiguration[]>;
    resolveDebugConfiguration?(
        folder: import('./workspace').WorkspaceFolder | undefined,
        debugConfiguration: DebugConfiguration,
        token?: import('./events').CancellationToken
    ): ProviderResult<DebugConfiguration>;
    resolveDebugConfigurationWithSubstitutedVariables?(
        folder: import('./workspace').WorkspaceFolder | undefined,
        debugConfiguration: DebugConfiguration,
        token?: import('./events').CancellationToken
    ): ProviderResult<DebugConfiguration>;
}

type ProviderResult<T> = T | undefined | null | Thenable<T | undefined | null>;

export interface DebugConsole {
    append(value: string): void;
    appendLine(value: string): void;
}

/**
 * MockDebugConsole - lightweight debug console used by the mock debug
 * namespace to capture output during tests.
 */
export class MockDebugConsole implements DebugConsole {
    private _content = '';

    append(value: string): void {
        this._content += value;
    }

    appendLine(value: string): void {
        this._content += value + '\n';
    }

    _getContent(): string {
        return this._content;
    }

    _clear(): void {
        this._content = '';
    }
}

/**
 * MockDebugSession - a mock DebugSession representing a running debug
 * session for unit tests.
 */
export class MockDebugSession implements DebugSession {
    readonly id: string;
    readonly parentSession?: DebugSession;

    constructor(
        public readonly type: string,
        public readonly name: string,
        public readonly workspaceFolder:
            | import('./workspace').WorkspaceFolder
            | undefined,
        public readonly configuration: DebugConfiguration,
        parentSession?: DebugSession
    ) {
        this.id = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        this.parentSession = parentSession;
    }

    customRequest(command: string, args?: any): Thenable<any> {
        return Promise.resolve(undefined);
    }

    getDebugProtocolBreakpoint(breakpoint: Breakpoint): Thenable<any> {
        return Promise.resolve(undefined);
    }
}

// Debug namespace
/**
 * MockDebug - top-level mock for the `debug` namespace providing
 * session management and test affordances.
 */
export class MockDebug {
    private _activeDebugSession: DebugSession | undefined;
    private _activeDebugConsole = new MockDebugConsole();
    private _breakpoints: Breakpoint[] = [];
    private _debugSessions: DebugSession[] = [];
    private _configurationProviders: Map<string, DebugConfigurationProvider[]> =
        new Map();

    private _onDidChangeActiveDebugSession = new EventEmitter<
        DebugSession | undefined
    >();
    private _onDidStartDebugSession = new EventEmitter<DebugSession>();
    private _onDidReceiveDebugSessionCustomEvent = new EventEmitter<{
        session: DebugSession;
        event: string;
        body?: any;
    }>();
    private _onDidTerminateDebugSession = new EventEmitter<DebugSession>();
    private _onDidChangeBreakpoints = new EventEmitter<{
        added: readonly Breakpoint[];
        removed: readonly Breakpoint[];
        changed: readonly Breakpoint[];
    }>();

    get onDidChangeActiveDebugSession() {
        return this._onDidChangeActiveDebugSession.event;
    }
    get onDidStartDebugSession() {
        return this._onDidStartDebugSession.event;
    }
    get onDidReceiveDebugSessionCustomEvent() {
        return this._onDidReceiveDebugSessionCustomEvent.event;
    }
    get onDidTerminateDebugSession() {
        return this._onDidTerminateDebugSession.event;
    }
    get onDidChangeBreakpoints() {
        return this._onDidChangeBreakpoints.event;
    }

    get activeDebugSession(): DebugSession | undefined {
        return this._activeDebugSession;
    }

    get activeDebugConsole(): DebugConsole {
        return this._activeDebugConsole;
    }

    get breakpoints(): readonly Breakpoint[] {
        return this._breakpoints;
    }

    registerDebugConfigurationProvider(
        debugType: string,
        provider: DebugConfigurationProvider,
        triggerKind?: number
    ): Disposable {
        if (!this._configurationProviders.has(debugType)) {
            this._configurationProviders.set(debugType, []);
        }
        this._configurationProviders.get(debugType)!.push(provider);

        return new MockDisposable(() => {
            const providers = this._configurationProviders.get(debugType);
            if (providers) {
                const index = providers.indexOf(provider);
                if (index !== -1) {
                    providers.splice(index, 1);
                }
            }
        });
    }

    registerDebugAdapterDescriptorFactory(
        debugType: string,
        factory: DebugAdapterDescriptorFactory
    ): Disposable {
        return new MockDisposable();
    }

    registerDebugAdapterTrackerFactory(debugType: string, factory: any): Disposable {
        return new MockDisposable();
    }

    startDebugging(
        folder: import('./workspace').WorkspaceFolder | undefined,
        nameOrConfiguration: string | DebugConfiguration,
        parentSessionOrOptions?:
            | DebugSession
            | {
                  parentSession?: DebugSession;
                  lifecycleManagedByParent?: boolean;
                  compact?: boolean;
                  consoleMode?: DebugConsoleMode;
              }
    ): Thenable<boolean> {
        const config: DebugConfiguration =
            typeof nameOrConfiguration === 'string'
                ? { type: 'mock', name: nameOrConfiguration, request: 'launch' }
                : nameOrConfiguration;

        let parentSession: DebugSession | undefined;
        if (parentSessionOrOptions instanceof MockDebugSession) {
            parentSession = parentSessionOrOptions;
        } else if (
            parentSessionOrOptions &&
            'parentSession' in parentSessionOrOptions
        ) {
            parentSession = parentSessionOrOptions.parentSession;
        }

        const session = new MockDebugSession(
            config.type,
            config.name,
            folder,
            config,
            parentSession
        );

        this._debugSessions.push(session);
        this._activeDebugSession = session;

        this._onDidStartDebugSession.fire(session);
        this._onDidChangeActiveDebugSession.fire(session);

        return Promise.resolve(true);
    }

    stopDebugging(session?: DebugSession): Thenable<void> {
        const targetSession = session ?? this._activeDebugSession;

        if (targetSession) {
            const index = this._debugSessions.indexOf(targetSession);
            if (index !== -1) {
                this._debugSessions.splice(index, 1);
            }

            this._onDidTerminateDebugSession.fire(targetSession);

            if (this._activeDebugSession === targetSession) {
                this._activeDebugSession = this._debugSessions[0];
                this._onDidChangeActiveDebugSession.fire(this._activeDebugSession);
            }
        }

        return Promise.resolve();
    }

    addBreakpoints(breakpoints: readonly Breakpoint[]): void {
        this._breakpoints.push(...breakpoints);
        this._onDidChangeBreakpoints.fire({
            added: breakpoints,
            removed: [],
            changed: [],
        });
    }

    removeBreakpoints(breakpoints: readonly Breakpoint[]): void {
        const removed: Breakpoint[] = [];
        for (const bp of breakpoints) {
            const index = this._breakpoints.findIndex((b) => b.id === bp.id);
            if (index !== -1) {
                removed.push(this._breakpoints.splice(index, 1)[0]);
            }
        }

        if (removed.length > 0) {
            this._onDidChangeBreakpoints.fire({
                added: [],
                removed,
                changed: [],
            });
        }
    }

    asDebugSourceUri(source: any, session?: DebugSession): Uri {
        return Uri.file(source.path ?? '/mock/debug/source');
    }

    // Test affordances

    _setActiveDebugSession(session: DebugSession | undefined): void {
        this._activeDebugSession = session;
        this._onDidChangeActiveDebugSession.fire(session);
    }

    _getDebugSessions(): DebugSession[] {
        return [...this._debugSessions];
    }

    _getDebugConsole(): MockDebugConsole {
        return this._activeDebugConsole;
    }

    _getConfigurationProviders(debugType: string): DebugConfigurationProvider[] {
        return this._configurationProviders.get(debugType) ?? [];
    }

    _fireCustomEvent(session: DebugSession, event: string, body?: any): void {
        this._onDidReceiveDebugSessionCustomEvent.fire({ session, event, body });
    }

    _reset(): void {
        this._activeDebugSession = undefined;
        this._activeDebugConsole._clear();
        this._breakpoints = [];
        this._debugSessions = [];
        this._configurationProviders.clear();
    }
}

export const debug = new MockDebug();
