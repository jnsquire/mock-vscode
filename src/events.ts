/**
 * Event Emitter - Core event system for VS Code API mocks
 */

export interface Event<T> {
    (listener: (e: T) => any, thisArgs?: any, disposables?: Disposable[]): Disposable;
}

export interface Disposable {
    dispose(): any;
}

/**
 * MockDisposable - a lightweight Disposable used by mock implementations.
 * Returned by mock APIs to allow simulated resource cleanup in tests.
 */
export class MockDisposable implements Disposable {
    private _isDisposed = false;
    private _onDispose?: () => void;

    constructor(onDispose?: () => void) {
        this._onDispose = onDispose;
    }

    dispose(): void {
        if (!this._isDisposed) {
            this._isDisposed = true;
            this._onDispose?.();
        }
    }

    get isDisposed(): boolean {
        return this._isDisposed;
    }

    static from(...disposables: { dispose(): any }[]): Disposable {
        return new MockDisposable(() => {
            disposables.forEach((d) => d.dispose());
        });
    }
}

export type EventListener<T> = (e: T) => any;

/**
 * EventEmitter - a simple event emitter implementation used by the mocks.
 * Provides `event` and `fire` helpers to simulate VS Code event emitters.
 */
export class EventEmitter<T> {
    private _listeners: Array<{ listener: EventListener<T>; thisArgs?: any }> = [];
    private _disposed = false;

    get event(): Event<T> {
        return (
            listener: EventListener<T>,
            thisArgs?: any,
            disposables?: Disposable[]
        ): Disposable => {
            if (this._disposed) {
                return new MockDisposable();
            }

            const entry = { listener, thisArgs };
            this._listeners.push(entry);

            const disposable = new MockDisposable(() => {
                const index = this._listeners.indexOf(entry);
                if (index !== -1) {
                    this._listeners.splice(index, 1);
                }
            });

            if (disposables) {
                disposables.push(disposable);
            }

            return disposable;
        };
    }

    fire(event: T): void {
        if (this._disposed) {
            return;
        }

        const listeners = [...this._listeners];
        for (const { listener, thisArgs } of listeners) {
            try {
                listener.call(thisArgs, event);
            } catch (e) {
                console.error('Error in event listener:', e);
            }
        }
    }

    dispose(): void {
        this._disposed = true;
        this._listeners = [];
    }

    /** Test affordance: Check if there are any listeners */
    get listenerCount(): number {
        return this._listeners.length;
    }

    /** Test affordance: Check if the emitter has been disposed */
    get isDisposed(): boolean {
        return this._disposed;
    }

    /** Test affordance: Clear all listeners without disposing */
    clearListeners(): void {
        this._listeners = [];
    }
}

/**
 * Cancellation Token for async operations
 */
export interface CancellationToken {
    isCancellationRequested: boolean;
    onCancellationRequested: Event<any>;
}

/**
 * CancellationTokenSource - mock cancellation token source used in tests.
 * Mirrors the VS Code cancellation API for use by mock consumers.
 */
export class CancellationTokenSource {
    private _token: MockCancellationToken;
    private _emitter = new EventEmitter<any>();

    constructor() {
        this._token = new MockCancellationToken(this._emitter.event);
    }

    get token(): CancellationToken {
        return this._token;
    }

    cancel(): void {
        this._token._cancel();
        this._emitter.fire(undefined);
    }

    dispose(): void {
        this._emitter.dispose();
    }
}

/**
 * MockCancellationToken - internal mock implementation of `CancellationToken`.
 */
class MockCancellationToken implements CancellationToken {
    private _isCancellationRequested = false;

    constructor(public readonly onCancellationRequested: Event<any>) {}

    get isCancellationRequested(): boolean {
        return this._isCancellationRequested;
    }

    _cancel(): void {
        this._isCancellationRequested = true;
    }
}

/** A cancellation token that is never cancelled */
export const CancellationTokenNone: CancellationToken = Object.freeze({
    isCancellationRequested: false,
    onCancellationRequested: () => new MockDisposable(),
});
