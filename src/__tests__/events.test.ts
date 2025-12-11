import {
    EventEmitter,
    MockDisposable,
    CancellationTokenSource,
    CancellationTokenNone,
} from '../events';

describe('EventEmitter & Disposable', () => {
    it('fires listeners and disposes them', () => {
        const emitter = new EventEmitter<string>();
        let called = false;

        const disp = emitter.event((v) => {
            called = true;
            expect(v).toBe('ping');
        });

        expect(emitter.listenerCount).toBe(1);
        emitter.fire('ping');
        expect(called).toBe(true);

        disp.dispose();
        expect(emitter.listenerCount).toBe(0);

        // firing after dispose should not throw or call
        called = false;
        emitter.fire('ping');
        expect(called).toBe(false);
    });

    it('MockDisposable.from disposes children', () => {
        let a = false;
        let b = false;
        const d1 = new MockDisposable(() => (a = true));
        const d2 = new MockDisposable(() => (b = true));

        const group = MockDisposable.from(d1, d2);
        group.dispose();
        expect(a).toBe(true);
        expect(b).toBe(true);
    });

    it('CancellationTokenSource cancels and fires', () => {
        const cts = new CancellationTokenSource();
        const token = cts.token;
        let fired = false;
        token.onCancellationRequested(() => {
            fired = true;
        });

        expect(token.isCancellationRequested).toBe(false);
        cts.cancel();
        expect(token.isCancellationRequested).toBe(true);
        expect(fired).toBe(true);
    });

    it('CancellationTokenNone is never cancelled', () => {
        expect(CancellationTokenNone.isCancellationRequested).toBe(false);
    });
});
