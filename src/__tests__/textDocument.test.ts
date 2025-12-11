import { createMockTextDocument } from '../textDocument';
import { Position, Range } from '../position';

describe('MockTextDocument', () => {
    it('reports lines, offsets and positions correctly', () => {
        const doc = createMockTextDocument('first line\nsecond', {});
        expect(doc.lineCount).toBe(2);
        expect(doc.lineAt(0).text).toBe('first line');
        expect(doc.lineAt(1).text).toBe('second');

        const pos = new Position(1, 3);
        const offset = doc.offsetAt(pos);
        const round = doc.positionAt(offset);
        expect(round.line).toBe(pos.line);
        expect(round.character).toBe(pos.character);
    });

    it('getText with range returns substring', () => {
        const doc = createMockTextDocument('one\ntwo\nthree', {});
        const text = doc.getText(new Range(0, 2, 0, 3));
        expect(text).toBe('e');
    });

    it('setContent updates version and dirty flag', () => {
        const doc = createMockTextDocument('a', {});
        const v = doc.version;
        doc._setContent('hello\nworld');
        expect(doc.version).toBeGreaterThan(v);
        expect(doc.isDirty).toBe(true);
        expect(doc.lineCount).toBe(2);
    });
});
