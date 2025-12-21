/**
 * Commands namespace - Mock implementation of VS Code commands API
 */

import { Disposable, MockDisposable } from './events';
import type { Thenable } from './types';

type CommandCallback = (...args: any[]) => any;

interface RegisteredCommand {
    callback: CommandCallback;
    thisArg?: any;
}

/**
 * MockCommands - internal command registry used by the mock package.
 * Allows registering and executing commands during tests.
 */
class MockCommands {
    private _commands: Map<string, RegisteredCommand> = new Map();
    private _executionLog: Array<{ command: string; args: any[] }> = [];

    /**
     * Register a command
     */
    registerCommand(
        command: string,
        callback: CommandCallback,
        thisArg?: any
    ): Disposable {
        if (this._commands.has(command)) {
            console.warn(`Command '${command}' is already registered`);
        }

        this._commands.set(command, { callback, thisArg });

        return new MockDisposable(() => {
            this._commands.delete(command);
        });
    }

    /**
     * Register a text editor command
     */
    registerTextEditorCommand(
        command: string,
        callback: (
            textEditor: import('./textEditor').TextEditor,
            edit: import('./textEditor').TextEditorEdit,
            ...args: any[]
        ) => void,
        thisArg?: any
    ): Disposable {
        return this.registerCommand(command, callback, thisArg);
    }

    /**
     * Execute a command
     */
    executeCommand<T = unknown>(
        command: string,
        ...args: any[]
    ): Thenable<T | undefined> {
        this._executionLog.push({ command, args });

        const registered = this._commands.get(command);
        if (!registered) {
            return Promise.resolve(undefined);
        }

        try {
            const result = registered.callback.apply(registered.thisArg, args);
            if (result && typeof result.then === 'function') {
                return result;
            }
            return Promise.resolve(result);
        } catch (error) {
            return Promise.reject(error);
        }
    }

    /**
     * Get all registered commands
     */
    getCommands(filterInternal?: boolean): Thenable<string[]> {
        const commands = Array.from(this._commands.keys());
        if (filterInternal) {
            return Promise.resolve(commands.filter((cmd) => !cmd.startsWith('_')));
        }
        return Promise.resolve(commands);
    }

    // Test affordances

    /**
     * Check if a command is registered
     */
    _isRegistered(command: string): boolean {
        return this._commands.has(command);
    }

    /**
     * Get the execution log
     */
    _getExecutionLog(): Array<{ command: string; args: any[] }> {
        return [...this._executionLog];
    }

    /**
     * Clear the execution log
     */
    _clearExecutionLog(): void {
        this._executionLog = [];
    }

    /**
     * Reset all commands (clear registrations and log)
     */
    _reset(): void {
        this._commands.clear();
        this._executionLog = [];
    }

    /**
     * Get registered command count
     */
    _getRegisteredCount(): number {
        return this._commands.size;
    }

    /**
     * Simulate command execution for testing without requiring registration
     */
    _simulateExecution(command: string, ...args: any[]): void {
        this._executionLog.push({ command, args });
    }
}

export const commands = new MockCommands();
