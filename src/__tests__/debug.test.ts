import { debug } from '../debug';
import { testing } from '../index';
import { SourceBreakpoint } from '../debug';
import { Position, Range, Location } from '../position';

describe('debug mock', () => {
    afterEach(() => {
        testing.resetAllMocks();
    });

    test('start and stop debugging and active session', async () => {
        const started = await debug.startDebugging(undefined, {
            type: 'mock',
            name: 'run',
            request: 'launch',
        });
        expect(started).toBe(true);
        expect(debug.activeDebugSession).toBeDefined();

        const sessions = debug._getDebugSessions();
        expect(sessions.length).toBeGreaterThan(0);

        await debug.stopDebugging();
        expect(debug.activeDebugSession).toBeUndefined();
    });

    test('breakpoints add/remove and events', () => {
        const bp = new SourceBreakpoint(
            new Location({} as any, new Range(new Position(0, 0), new Position(0, 1)))
        );
        debug.addBreakpoints([bp]);
        expect(debug.breakpoints).toContainEqual(bp);

        debug.removeBreakpoints([bp]);
        expect(debug.breakpoints.find((b) => b.id === bp.id)).toBeUndefined();
    });

    test('debug console append', () => {
        debug._getDebugConsole().append('x');
        debug._getDebugConsole().appendLine('y');
        const content = debug._getDebugConsole()._getContent();
        expect(content).toContain('x');
        expect(content).toContain('y');
    });
});
