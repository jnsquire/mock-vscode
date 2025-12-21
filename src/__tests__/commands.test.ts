import { commands } from '../commands';
import { testing } from '../index';

describe('commands mock', () => {
    beforeEach(() => {
        testing.resetAllMocks();
    });

    it('registers and executes a command', async () => {
        const disp = commands.registerCommand('sum', (a: number, b: number) => a + b);
        const res = await commands.executeCommand<number>('sum', 2, 3);
        expect(res).toBe(5);
        expect(commands._isRegistered('sum')).toBe(true);
        disp.dispose();
        expect(commands._isRegistered('sum')).toBe(false);
    });

    it('getCommands filters internal commands', async () => {
        commands.registerCommand('_internal', () => {});
        commands.registerCommand('public', () => {});
        const all = await commands.getCommands();
        expect(all).toEqual(expect.arrayContaining(['_internal', 'public']));
        const filtered = await commands.getCommands(true);
        expect(filtered).toEqual(expect.arrayContaining(['public']));
        expect(filtered).not.toContain('_internal');
    });

    it('execution log records and can be cleared', async () => {
        commands._reset();
        commands._simulateExecution('foo', 1, 2);
        const log = commands._getExecutionLog();
        expect(log.length).toBe(1);
        expect(log[0].command).toBe('foo');
        commands._clearExecutionLog();
        expect(commands._getExecutionLog().length).toBe(0);
    });
});
