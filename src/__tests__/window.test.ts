import { window } from '../window';
import { testing } from '../index';

describe('MockWindow', () => {
    beforeEach(() => {
        testing.resetAllMocks();
    });

    it('creates and manipulates output channels', () => {
        const ch = window.createOutputChannel('test');
        ch.append('hello');
        ch.appendLine(' world');
        expect(ch._getContent()).toBe('hello world\n');
        ch.replace('x');
        expect(ch._getContent()).toBe('x');
        ch.clear();
        expect(ch._getContent()).toBe('');
        ch.dispose();
        expect(ch._isDisposed()).toBe(true);
    });

    it('creates terminal and sends text', async () => {
        const term = window.createTerminal('t');
        term.sendText('echo hi');
        const sent = term._getSentText();
        expect(sent.length).toBe(1);
        expect(sent[0].text).toBe('echo hi');
        const pid = (await term.processId) as number;
        expect(typeof pid).toBe('number');
        term.dispose();
        expect(term._isDisposed()).toBe(true);
    });
});
