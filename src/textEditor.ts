/**
 * TextEditor - Mock implementation of VS Code TextEditor
 */

import { TextDocument, MockTextDocument } from './textDocument';
import { Position, Range, Selection } from './position';
import { SnippetString } from './textEdit';
import {
    EndOfLine,
    TextEditorCursorStyle,
    TextEditorLineNumbersStyle,
    TextEditorRevealType,
} from './enums';
import { EventEmitter } from './events';
import { DecorationOptions, TextEditorDecorationType } from './types';

export interface TextEditorEdit {
    replace(location: Position | Range | Selection, value: string): void;
    insert(location: Position, value: string): void;
    delete(location: Range | Selection): void;
    setEndOfLine(endOfLine: EndOfLine): void;
}

export interface TextEditorOptions {
    tabSize?: number | string;
    insertSpaces?: boolean | string;
    cursorStyle?: TextEditorCursorStyle;
    lineNumbers?: TextEditorLineNumbersStyle;
}

export interface TextEditorVisibleRanges {
    readonly ranges: readonly Range[];
}

export interface TextEditor {
    readonly document: TextDocument;
    selection: Selection;
    selections: readonly Selection[];
    readonly visibleRanges: readonly Range[];
    options: TextEditorOptions;
    readonly viewColumn?: import('./enums').ViewColumn;

    edit(
        callback: (editBuilder: TextEditorEdit) => void,
        options?: { undoStopBefore: boolean; undoStopAfter: boolean }
    ): Thenable<boolean>;

    insertSnippet(
        snippet: SnippetString,
        location?: Position | Range | readonly Position[] | readonly Range[],
        options?: { undoStopBefore: boolean; undoStopAfter: boolean }
    ): Thenable<boolean>;

    setDecorations(
        decorationType: TextEditorDecorationType,
        rangesOrOptions: readonly Range[] | readonly DecorationOptions[]
    ): void;

    revealRange(range: Range, revealType?: TextEditorRevealType): void;

    show(column?: import('./enums').ViewColumn): void;
    hide(): void;
}

interface Thenable<T> {
    then<TResult>(
        onfulfilled?: ((value: T) => TResult | Thenable<TResult>) | undefined | null,
        onrejected?: ((reason: any) => TResult | Thenable<TResult>) | undefined | null
    ): Thenable<TResult>;
}

/**
 * MockTextEditorEdit - helper used by `MockTextEditor` to apply edits.
 * Mirrors the `TextEditorEdit` behavior used in edit callbacks.
 */
class MockTextEditorEdit implements TextEditorEdit {
    private _edits: Array<{
        type: 'replace' | 'insert' | 'delete' | 'eol';
        location?: Position | Range;
        value?: string;
        eol?: EndOfLine;
    }> = [];

    replace(location: Position | Range | Selection, value: string): void {
        const range =
            location instanceof Position ? new Range(location, location) : location;
        this._edits.push({ type: 'replace', location: range, value });
    }

    insert(location: Position, value: string): void {
        this._edits.push({ type: 'insert', location, value });
    }

    delete(location: Range | Selection): void {
        this._edits.push({ type: 'delete', location });
    }

    setEndOfLine(endOfLine: EndOfLine): void {
        this._edits.push({ type: 'eol', eol: endOfLine });
    }

    _getEdits() {
        return this._edits;
    }
}

export interface MockTextEditorOptions {
    document: TextDocument;
    selection?: Selection;
    selections?: Selection[];
    options?: TextEditorOptions;
    viewColumn?: import('./enums').ViewColumn;
}

/**
 * MockTextEditor - a mock implementation of VS Code's `TextEditor`.
 * Provides a minimal editor surface for testing commands and edits.
 */
export class MockTextEditor implements TextEditor {
    private _document: TextDocument;
    private _selection: Selection;
    private _selections: Selection[];
    private _options: TextEditorOptions;
    private _viewColumn?: import('./enums').ViewColumn;
    private _visibleRanges: Range[];
    private _decorations: Map<string, (Range | DecorationOptions)[]> = new Map();
    private _onDidChangeSelection = new EventEmitter<{
        textEditor: TextEditor;
        selections: readonly Selection[];
        kind?: import('./enums').TextEditorSelectionChangeKind;
    }>();
    private _isVisible = true;

    constructor(options: MockTextEditorOptions) {
        this._document = options.document;
        this._selection = options.selection ?? new Selection(0, 0, 0, 0);
        this._selections = options.selections ?? [this._selection];
        this._options = options.options ?? {
            tabSize: 4,
            insertSpaces: true,
            cursorStyle: TextEditorCursorStyle.Line,
            lineNumbers: TextEditorLineNumbersStyle.On,
        };
        this._viewColumn = options.viewColumn;
        this._visibleRanges = [
            new Range(0, 0, Math.min(50, this._document.lineCount - 1), 0),
        ];
    }

    get document(): TextDocument {
        return this._document;
    }

    get selection(): Selection {
        return this._selection;
    }

    set selection(value: Selection) {
        this._selection = value;
        this._selections = [value];
        this._onDidChangeSelection.fire({
            textEditor: this,
            selections: this._selections,
        });
    }

    get selections(): readonly Selection[] {
        return this._selections;
    }

    set selections(value: readonly Selection[]) {
        this._selections = [...value];
        if (value.length > 0) {
            this._selection = value[0];
        }
        this._onDidChangeSelection.fire({
            textEditor: this,
            selections: this._selections,
        });
    }

    get visibleRanges(): readonly Range[] {
        return this._visibleRanges;
    }

    get options(): TextEditorOptions {
        return this._options;
    }

    set options(value: TextEditorOptions) {
        this._options = { ...this._options, ...value };
    }

    get viewColumn(): import('./enums').ViewColumn | undefined {
        return this._viewColumn;
    }

    edit(
        callback: (editBuilder: TextEditorEdit) => void,
        options?: { undoStopBefore: boolean; undoStopAfter: boolean }
    ): Thenable<boolean> {
        const editBuilder = new MockTextEditorEdit();
        callback(editBuilder);

        const edits = editBuilder._getEdits();

        if (this._document instanceof MockTextDocument) {
            let content = this._document._getContent();

            // Sort edits in reverse order to apply from end to start
            const sortedEdits = [...edits]
                .filter((e) => e.type !== 'eol')
                .sort((a, b) => {
                    const aRange =
                        a.location instanceof Range
                            ? a.location
                            : new Range(a.location as Position, a.location as Position);
                    const bRange =
                        b.location instanceof Range
                            ? b.location
                            : new Range(b.location as Position, b.location as Position);
                    return (
                        this._document.offsetAt(bRange.start) -
                        this._document.offsetAt(aRange.start)
                    );
                });

            for (const edit of sortedEdits) {
                const range =
                    edit.location instanceof Range
                        ? edit.location
                        : new Range(
                              edit.location as Position,
                              edit.location as Position
                          );

                const startOffset = this._document.offsetAt(range.start);
                const endOffset = this._document.offsetAt(range.end);

                const newText = edit.type === 'delete' ? '' : (edit.value ?? '');
                content =
                    content.substring(0, startOffset) +
                    newText +
                    content.substring(endOffset);
            }

            this._document._setContent(content);
        }

        return Promise.resolve(true);
    }

    insertSnippet(
        snippet: SnippetString,
        location?: Position | Range | readonly Position[] | readonly Range[],
        options?: { undoStopBefore: boolean; undoStopAfter: boolean }
    ): Thenable<boolean> {
        // Simplified snippet insertion - just insert the text without processing placeholders
        const text = snippet.value.replace(/\$\{?\d+[^}]*\}?/g, '');

        return this.edit((builder) => {
            if (location === undefined) {
                builder.replace(this._selection, text);
            } else if (location instanceof Position) {
                builder.insert(location, text);
            } else if (location instanceof Range) {
                builder.replace(location, text);
            } else if (Array.isArray(location)) {
                for (const loc of location) {
                    if (loc instanceof Position) {
                        builder.insert(loc, text);
                    } else {
                        builder.replace(loc, text);
                    }
                }
            }
        });
    }

    setDecorations(
        decorationType: TextEditorDecorationType,
        rangesOrOptions: readonly Range[] | readonly DecorationOptions[]
    ): void {
        this._decorations.set(decorationType.key, [...rangesOrOptions] as (
            | Range
            | DecorationOptions
        )[]);
    }

    revealRange(range: Range, revealType?: TextEditorRevealType): void {
        // Update visible ranges to include the revealed range
        this._visibleRanges = [range];
    }

    show(column?: import('./enums').ViewColumn): void {
        this._isVisible = true;
        if (column !== undefined) {
            this._viewColumn = column;
        }
    }

    hide(): void {
        this._isVisible = false;
    }

    // Test affordances

    /** Get decorations for a decoration type */
    _getDecorations(
        decorationType: TextEditorDecorationType
    ): (Range | DecorationOptions)[] {
        return this._decorations.get(decorationType.key) ?? [];
    }

    /** Check if the editor is visible */
    _isEditorVisible(): boolean {
        return this._isVisible;
    }

    /** Set visible ranges for testing */
    _setVisibleRanges(ranges: Range[]): void {
        this._visibleRanges = ranges;
    }

    /** Get the selection change event emitter */
    _getSelectionChangeEmitter() {
        return this._onDidChangeSelection;
    }

    /** Set view column */
    _setViewColumn(column: import('./enums').ViewColumn): void {
        this._viewColumn = column;
    }
}

/** Factory to create mock text editors */
export function createMockTextEditor(
    documentOrContent: TextDocument | string,
    options: Partial<Omit<MockTextEditorOptions, 'document'>> = {}
): MockTextEditor {
    const document =
        typeof documentOrContent === 'string'
            ? new MockTextDocument({ content: documentOrContent })
            : documentOrContent;

    return new MockTextEditor({
        document,
        ...options,
    });
}
