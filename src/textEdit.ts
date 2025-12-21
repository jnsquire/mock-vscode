/**
 * TextEdit - Text editing operations
 */

import { Position, Range } from './position';
import type { EndOfLine } from './enums';

export class TextEdit {
    range: Range;
    newText: string;
    newEol?: EndOfLine;

    constructor(range: Range, newText: string) {
        this.range = range;
        this.newText = newText;
    }

    static replace(range: Range, newText: string): TextEdit {
        return new TextEdit(range, newText);
    }

    static insert(position: Position, newText: string): TextEdit {
        return new TextEdit(new Range(position, position), newText);
    }

    static delete(range: Range): TextEdit {
        return new TextEdit(range, '');
    }

    static setEndOfLine(eol: EndOfLine): TextEdit {
        const edit = new TextEdit(new Range(0, 0, 0, 0), '');
        edit.newEol = eol;
        return edit;
    }
}

export class SnippetString {
    value: string;

    constructor(value?: string) {
        this.value = value ?? '';
    }

    appendText(value: string): SnippetString {
        // Escape special snippet characters
        this.value += value.replace(/[$}\\]/g, '\\$&');
        return this;
    }

    appendTabstop(number?: number): SnippetString {
        this.value += '$' + (number ?? 0);
        return this;
    }

    appendPlaceholder(
        value: string | ((snippet: SnippetString) => void),
        number?: number
    ): SnippetString {
        const idx = number ?? 0;
        if (typeof value === 'function') {
            const nested = new SnippetString();
            value(nested);
            this.value += '${' + idx + ':' + nested.value + '}';
        } else {
            this.value += '${' + idx + ':' + value.replace(/[$}\\]/g, '\\$&') + '}';
        }
        return this;
    }

    appendChoice(values: string[], number?: number): SnippetString {
        const idx = number ?? 0;
        const escaped = values.map((v) => v.replace(/[$}\\,|]/g, '\\$&'));
        this.value += '${' + idx + '|' + escaped.join(',') + '|}';
        return this;
    }

    appendVariable(
        name: string,
        defaultValue?: string | ((snippet: SnippetString) => void)
    ): SnippetString {
        if (defaultValue === undefined) {
            this.value += '${' + name + '}';
        } else if (typeof defaultValue === 'function') {
            const nested = new SnippetString();
            defaultValue(nested);
            this.value += '${' + name + ':' + nested.value + '}';
        } else {
            this.value +=
                '${' + name + ':' + defaultValue.replace(/[$}\\]/g, '\\$&') + '}';
        }
        return this;
    }
}

export interface WorkspaceEdit {
    readonly size: number;
    replace(uri: import('./uri').Uri, range: Range, newText: string): void;
    insert(uri: import('./uri').Uri, position: Position, newText: string): void;
    delete(uri: import('./uri').Uri, range: Range): void;
    has(uri: import('./uri').Uri): boolean;
    set(uri: import('./uri').Uri, edits: TextEdit[]): void;
    get(uri: import('./uri').Uri): TextEdit[];
    entries(): [import('./uri').Uri, TextEdit[]][];
}

/**
 * MockWorkspaceEdit - a mock WorkspaceEdit implementation for tests.
 * Allows building and applying synthetic edits in unit tests.
 */
export class MockWorkspaceEdit implements WorkspaceEdit {
    private _edits: Map<string, TextEdit[]> = new Map();
    private _uriMap: Map<string, import('./uri').Uri> = new Map();

    get size(): number {
        let count = 0;
        this._edits.forEach((edits) => (count += edits.length));
        return count;
    }

    replace(uri: import('./uri').Uri, range: Range, newText: string): void {
        this._getOrCreateEdits(uri).push(TextEdit.replace(range, newText));
    }

    insert(uri: import('./uri').Uri, position: Position, newText: string): void {
        this._getOrCreateEdits(uri).push(TextEdit.insert(position, newText));
    }

    delete(uri: import('./uri').Uri, range: Range): void {
        this._getOrCreateEdits(uri).push(TextEdit.delete(range));
    }

    has(uri: import('./uri').Uri): boolean {
        return this._edits.has(uri.toString());
    }

    set(uri: import('./uri').Uri, edits: TextEdit[]): void {
        const key = uri.toString();
        this._edits.set(key, [...edits]);
        this._uriMap.set(key, uri);
    }

    get(uri: import('./uri').Uri): TextEdit[] {
        return [...(this._edits.get(uri.toString()) ?? [])];
    }

    entries(): [import('./uri').Uri, TextEdit[]][] {
        const result: [import('./uri').Uri, TextEdit[]][] = [];
        this._edits.forEach((edits, key) => {
            const uri = this._uriMap.get(key);
            if (uri) {
                result.push([uri, [...edits]]);
            }
        });
        return result;
    }

    private _getOrCreateEdits(uri: import('./uri').Uri): TextEdit[] {
        const key = uri.toString();
        if (!this._edits.has(key)) {
            this._edits.set(key, []);
            this._uriMap.set(key, uri);
        }
        return this._edits.get(key)!;
    }

    /** Test affordance: Clear all edits */
    _clear(): void {
        this._edits.clear();
        this._uriMap.clear();
    }
}
