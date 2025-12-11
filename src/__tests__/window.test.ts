import { window } from '../window';

describe('MockWindow', () => {
    beforeEach(() => {
        window._reset();
    });

    it('creates and manipulates output channels', () => {
        const ch = window.createOutputChannel('test');
        ch.append('hello');
        ch.appendLine(' world');
        expect((ch as any)._getContent()).toBe('hello world\n');
        ch.replace('x');
        expect((ch as any)._getContent()).toBe('x');
        ch.clear();
        expect((ch as any)._getContent()).toBe('');
        ch.dispose();
        expect((ch as any)._isDisposed()).toBe(true);
    });

    it('creates terminal and sends text', async () => {
        const term = window.createTerminal('t');
        term.sendText('echo hi');
        const sent = (term as any)._getSentText();
        expect(sent.length).toBe(1);
        expect(sent[0].text).toBe('echo hi');
        const pid = (await term.processId) as number;
        expect(typeof pid).toBe('number');
        term.dispose();
        expect((term as any)._isDisposed()).toBe(true);
    });
});
