/**
 * TextDocument - Mock implementation of VS Code TextDocument
 */

import { Uri } from './uri';
import { Position, Range } from './position';
import { EndOfLine } from './enums';
import type { Thenable } from './types';

export interface TextLine {
    readonly lineNumber: number;
    readonly text: string;
    readonly range: Range;
    readonly rangeIncludingLineBreak: Range;
    readonly firstNonWhitespaceCharacterIndex: number;
    readonly isEmptyOrWhitespace: boolean;
}

/**
 * MockTextLine - lightweight implementation of a text document line used by
 * the mock `MockTextDocument` for tests.
 */
class MockTextLine implements TextLine {
    constructor(
        public readonly lineNumber: number,
        public readonly text: string,
        private readonly eolLength: number
    ) {}

    get range(): Range {
        return new Range(this.lineNumber, 0, this.lineNumber, this.text.length);
    }

    get rangeIncludingLineBreak(): Range {
        return new Range(
            this.lineNumber,
            0,
            this.lineNumber,
            this.text.length + this.eolLength
        );
    }

    get firstNonWhitespaceCharacterIndex(): number {
        const match = this.text.match(/\S/);
        return match ? match.index! : this.text.length;
    }

    get isEmptyOrWhitespace(): boolean {
        return this.firstNonWhitespaceCharacterIndex === this.text.length;
    }
}

export interface TextDocument {
    readonly uri: Uri;
    readonly fileName: string;
    readonly isUntitled: boolean;
    readonly languageId: string;
    readonly version: number;
    readonly isDirty: boolean;
    readonly isClosed: boolean;
    readonly eol: EndOfLine;
    readonly lineCount: number;

    save(): Thenable<boolean>;
    lineAt(line: number): TextLine;
    lineAt(position: Position): TextLine;
    offsetAt(position: Position): number;
    positionAt(offset: number): Position;
    getText(range?: Range): string;
    getWordRangeAtPosition(position: Position, regex?: RegExp): Range | undefined;
    validateRange(range: Range): Range;
    validatePosition(position: Position): Position;
}

export interface MockTextDocumentOptions {
    uri?: Uri;
    fileName?: string;
    languageId?: string;
    content?: string;
    version?: number;
    isUntitled?: boolean;
    isDirty?: boolean;
    isClosed?: boolean;
    eol?: EndOfLine;
}

/**
 * MockTextDocument - a mock TextDocument implementation exposing the
 * subset of the VS Code TextDocument API needed for tests.
 */
export class MockTextDocument implements TextDocument {
    private _uri: Uri;
    private _languageId: string;
    private _version: number;
    private _content: string;
    private _isUntitled: boolean;
    private _isDirty: boolean;
    private _isClosed: boolean;
    private _eol: EndOfLine;
    private _lines: string[];

    constructor(options: MockTextDocumentOptions = {}) {
        this._uri = options.uri ?? Uri.file('/mock/document.txt');
        this._languageId = options.languageId ?? 'plaintext';
        this._version = options.version ?? 1;
        this._content = options.content ?? '';
        this._isUntitled = options.isUntitled ?? false;
        this._isDirty = options.isDirty ?? false;
        this._isClosed = options.isClosed ?? false;
        this._eol = options.eol ?? EndOfLine.LF;
        this._lines = this._splitLines(this._content);
    }

    private _splitLines(content: string): string[] {
        const eolChar = this._eol === EndOfLine.CRLF ? '\r\n' : '\n';
        const lines = content.split(eolChar);
        // Handle case where content ends with newline
        if (content.endsWith(eolChar)) {
            lines.pop();
        }
        return lines.length === 0 ? [''] : lines;
    }

    private _getEolLength(lineIndex: number): number {
        if (lineIndex >= this._lines.length - 1) {
            return 0;
        }
        return this._eol === EndOfLine.CRLF ? 2 : 1;
    }

    get uri(): Uri {
        return this._uri;
    }

    get fileName(): string {
        return this._uri.fsPath;
    }

    get isUntitled(): boolean {
        return this._isUntitled;
    }

    get languageId(): string {
        return this._languageId;
    }

    get version(): number {
        return this._version;
    }

    get isDirty(): boolean {
        return this._isDirty;
    }

    get isClosed(): boolean {
        return this._isClosed;
    }

    get eol(): EndOfLine {
        return this._eol;
    }

    get lineCount(): number {
        return this._lines.length;
    }

    save(): Thenable<boolean> {
        this._isDirty = false;
        return Promise.resolve(true);
    }

    lineAt(lineOrPosition: number | Position): TextLine {
        const lineNumber =
            typeof lineOrPosition === 'number' ? lineOrPosition : lineOrPosition.line;

        if (lineNumber < 0 || lineNumber >= this._lines.length) {
            throw new Error(`Illegal value for line: ${lineNumber}`);
        }

        return new MockTextLine(
            lineNumber,
            this._lines[lineNumber],
            this._getEolLength(lineNumber)
        );
    }

    offsetAt(position: Position): number {
        const validPos = this.validatePosition(position);
        let offset = 0;

        for (let i = 0; i < validPos.line; i++) {
            offset += this._lines[i].length + this._getEolLength(i);
        }

        offset += validPos.character;
        return offset;
    }

    positionAt(offset: number): Position {
        let remaining = offset;
        let line = 0;

        while (line < this._lines.length) {
            const lineLength = this._lines[line].length + this._getEolLength(line);
            if (remaining < lineLength) {
                return new Position(
                    line,
                    Math.min(remaining, this._lines[line].length)
                );
            }
            remaining -= lineLength;
            line++;
        }

        // Beyond end of document
        const lastLine = this._lines.length - 1;
        return new Position(lastLine, this._lines[lastLine].length);
    }

    getText(range?: Range): string {
        if (!range) {
            return this._content;
        }

        const validRange = this.validateRange(range);
        const startOffset = this.offsetAt(validRange.start);
        const endOffset = this.offsetAt(validRange.end);
        return this._content.substring(startOffset, endOffset);
    }

    getWordRangeAtPosition(position: Position, regex?: RegExp): Range | undefined {
        const line = this.lineAt(position);
        const text = line.text;
        const wordRegex = regex ?? /\b[a-zA-Z_][a-zA-Z0-9_]*\b/g;

        let match: RegExpExecArray | null;
        while ((match = wordRegex.exec(text)) !== null) {
            const start = match.index;
            const end = start + match[0].length;
            if (start <= position.character && position.character <= end) {
                return new Range(position.line, start, position.line, end);
            }
        }

        return undefined;
    }

    validateRange(range: Range): Range {
        const start = this.validatePosition(range.start);
        const end = this.validatePosition(range.end);
        return new Range(start, end);
    }

    validatePosition(position: Position): Position {
        let line = position.line;
        let character = position.character;

        if (line < 0) {
            line = 0;
            character = 0;
        } else if (line >= this._lines.length) {
            line = this._lines.length - 1;
            character = this._lines[line].length;
        } else if (character < 0) {
            character = 0;
        } else if (character > this._lines[line].length) {
            character = this._lines[line].length;
        }

        return new Position(line, character);
    }

    // Test affordances

    /** Update the document content (for testing) */
    _setContent(content: string): void {
        this._content = content;
        this._lines = this._splitLines(content);
        this._version++;
        this._isDirty = true;
    }

    /** Set the dirty state */
    _setDirty(dirty: boolean): void {
        this._isDirty = dirty;
    }

    /** Set the closed state */
    _setClosed(closed: boolean): void {
        this._isClosed = closed;
    }

    /** Set the language ID */
    _setLanguageId(languageId: string): void {
        this._languageId = languageId;
    }

    /** Get the raw content */
    _getContent(): string {
        return this._content;
    }
}

/** Factory function to create mock documents easily */
export function createMockTextDocument(
    content: string,
    options: Omit<MockTextDocumentOptions, 'content'> = {}
): MockTextDocument {
    return new MockTextDocument({ ...options, content });
}
