/**
 * Tasks namespace - Mock implementation of VS Code tasks API
 */

import { EventEmitter, Disposable, MockDisposable } from './events';
import { Uri } from './uri';
import { TaskScope, TaskRevealKind, TaskPanelKind, ShellQuoting } from './enums';

interface Thenable<T> {
    then<TResult>(
        onfulfilled?: ((value: T) => TResult | Thenable<TResult>) | undefined | null,
        onrejected?: ((reason: any) => TResult | Thenable<TResult>) | undefined | null
    ): Thenable<TResult>;
}

export interface TaskDefinition {
    readonly type: string;
    [name: string]: any;
}

export interface TaskGroup {
    readonly id: string;
    readonly isDefault?: boolean;
}

export namespace TaskGroup {
    export const Clean = { id: 'clean' };
    export const Build = { id: 'build' };
    export const Rebuild = { id: 'rebuild' };
    export const Test = { id: 'test' };
}

export interface ProcessExecution {
    process: string;
    args: string[];
    options?: {
        cwd?: string;
        env?: { [key: string]: string };
    };
}

export interface ShellExecution {
    commandLine?: string;
    command?: string | ShellQuotedString;
    args?: (string | ShellQuotedString)[];
    options?: ShellExecutionOptions;
}

export interface ShellQuotedString {
    value: string;
    quoting: ShellQuoting;
}

export interface ShellExecutionOptions {
    executable?: string;
    shellArgs?: string[];
    shellQuoting?: any;
    cwd?: string;
    env?: { [key: string]: string };
}

export interface CustomExecution {
    callback: (resolvedDefinition: TaskDefinition) => Thenable<any>;
}

export interface RunOptions {
    reevaluateOnRerun?: boolean;
}

export interface TaskPresentationOptions {
    reveal?: TaskRevealKind;
    echo?: boolean;
    focus?: boolean;
    panel?: TaskPanelKind;
    showReuseMessage?: boolean;
    clear?: boolean;
    close?: boolean;
}

export class Task {
    definition: TaskDefinition;
    scope?: TaskScope | import('./workspace').WorkspaceFolder;
    name: string;
    source: string;
    execution?: ProcessExecution | ShellExecution | CustomExecution;
    isBackground: boolean;
    problemMatchers: string[];
    presentationOptions: TaskPresentationOptions;
    runOptions: RunOptions;
    group?: TaskGroup;
    detail?: string;

    constructor(
        definition: TaskDefinition,
        scope: TaskScope | import('./workspace').WorkspaceFolder,
        name: string,
        source: string,
        execution?: ProcessExecution | ShellExecution | CustomExecution,
        problemMatchers?: string | string[]
    ) {
        this.definition = definition;
        this.scope = scope;
        this.name = name;
        this.source = source;
        this.execution = execution;
        this.isBackground = false;
        this.problemMatchers = Array.isArray(problemMatchers)
            ? problemMatchers
            : problemMatchers
              ? [problemMatchers]
              : [];
        this.presentationOptions = {};
        this.runOptions = {};
    }
}

export interface TaskExecution {
    task: Task;
    terminate(): void;
}

/**
 * MockTaskExecution - represents a task execution instance in the mock
 * tasks implementation for testing task behaviors.
 */
class MockTaskExecution implements TaskExecution {
    private _terminated = false;

    constructor(public readonly task: Task) {}

    terminate(): void {
        this._terminated = true;
    }

    _isTerminated(): boolean {
        return this._terminated;
    }
}

export interface TaskStartEvent {
    readonly execution: TaskExecution;
}

export interface TaskEndEvent {
    readonly execution: TaskExecution;
}

export interface TaskProcessStartEvent {
    readonly execution: TaskExecution;
    readonly processId: number;
}

export interface TaskProcessEndEvent {
    readonly execution: TaskExecution;
    readonly exitCode: number | undefined;
}

export interface TaskProvider<T extends Task = Task> {
    provideTasks(token?: import('./events').CancellationToken): Thenable<T[]> | T[];
    resolveTask(
        task: T,
        token?: import('./events').CancellationToken
    ): Thenable<T | undefined> | T | undefined;
}

// Tasks namespace
/**
 * MockTasks - mock of the `tasks` namespace exposing task creation
 * and execution helpers for tests.
 */
class MockTasks {
    private _taskProviders: Map<string, TaskProvider[]> = new Map();
    private _taskExecutions: TaskExecution[] = [];

    private _onDidStartTask = new EventEmitter<TaskStartEvent>();
    private _onDidEndTask = new EventEmitter<TaskEndEvent>();
    private _onDidStartTaskProcess = new EventEmitter<TaskProcessStartEvent>();
    private _onDidEndTaskProcess = new EventEmitter<TaskProcessEndEvent>();

    get onDidStartTask() {
        return this._onDidStartTask.event;
    }
    get onDidEndTask() {
        return this._onDidEndTask.event;
    }
    get onDidStartTaskProcess() {
        return this._onDidStartTaskProcess.event;
    }
    get onDidEndTaskProcess() {
        return this._onDidEndTaskProcess.event;
    }

    get taskExecutions(): readonly TaskExecution[] {
        return this._taskExecutions;
    }

    registerTaskProvider(type: string, provider: TaskProvider): Disposable {
        if (!this._taskProviders.has(type)) {
            this._taskProviders.set(type, []);
        }
        this._taskProviders.get(type)!.push(provider);

        return new MockDisposable(() => {
            const providers = this._taskProviders.get(type);
            if (providers) {
                const index = providers.indexOf(provider);
                if (index !== -1) {
                    providers.splice(index, 1);
                }
            }
        });
    }

    fetchTasks(filter?: { type?: string }): Thenable<Task[]> {
        const allTasks: Task[] = [];

        const processProviders = async (providers: TaskProvider[]) => {
            for (const provider of providers) {
                const tasks = await Promise.resolve(provider.provideTasks());
                allTasks.push(...tasks);
            }
        };

        if (filter?.type) {
            const providers = this._taskProviders.get(filter.type) ?? [];
            return Promise.resolve(processProviders(providers)).then(() => allTasks);
        } else {
            const promises: Promise<void>[] = [];
            this._taskProviders.forEach((providers) => {
                promises.push(processProviders(providers));
            });
            return Promise.all(promises).then(() => allTasks);
        }
    }

    executeTask(task: Task): Thenable<TaskExecution> {
        const execution = new MockTaskExecution(task);
        this._taskExecutions.push(execution);

        this._onDidStartTask.fire({ execution });
        this._onDidStartTaskProcess.fire({ execution, processId: Date.now() });

        return Promise.resolve(execution);
    }

    // Test affordances

    _getProviders(type: string): TaskProvider[] {
        return this._taskProviders.get(type) ?? [];
    }

    _getAllProviders(): Map<string, TaskProvider[]> {
        return new Map(this._taskProviders);
    }

    _simulateTaskEnd(execution: TaskExecution, exitCode?: number): void {
        this._onDidEndTaskProcess.fire({ execution, exitCode });
        this._onDidEndTask.fire({ execution });

        const index = this._taskExecutions.indexOf(execution);
        if (index !== -1) {
            this._taskExecutions.splice(index, 1);
        }
    }

    _reset(): void {
        this._taskProviders.clear();
        this._taskExecutions = [];
    }
}

export const tasks = new MockTasks();
