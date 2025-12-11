/**
 * Position, Range, Selection, and related text position classes
 */

export class Position {
    constructor(
        public readonly line: number,
        public readonly character: number
    ) {
        if (line < 0) {
            throw new Error('line must be non-negative');
        }
        if (character < 0) {
            throw new Error('character must be non-negative');
        }
    }

    isBefore(other: Position): boolean {
        if (this.line < other.line) {
            return true;
        }
        if (this.line === other.line && this.character < other.character) {
            return true;
        }
        return false;
    }

    isBeforeOrEqual(other: Position): boolean {
        return this.isBefore(other) || this.isEqual(other);
    }

    isAfter(other: Position): boolean {
        return !this.isBeforeOrEqual(other);
    }

    isAfterOrEqual(other: Position): boolean {
        return !this.isBefore(other);
    }

    isEqual(other: Position): boolean {
        return this.line === other.line && this.character === other.character;
    }

    compareTo(other: Position): number {
        if (this.line < other.line) {
            return -1;
        }
        if (this.line > other.line) {
            return 1;
        }
        if (this.character < other.character) {
            return -1;
        }
        if (this.character > other.character) {
            return 1;
        }
        return 0;
    }

    translate(lineDelta?: number, characterDelta?: number): Position;
    translate(change: { lineDelta?: number; characterDelta?: number }): Position;
    translate(
        lineDeltaOrChange?: number | { lineDelta?: number; characterDelta?: number },
        characterDelta?: number
    ): Position {
        let lineDelta: number;
        let charDelta: number;

        if (typeof lineDeltaOrChange === 'object') {
            lineDelta = lineDeltaOrChange.lineDelta ?? 0;
            charDelta = lineDeltaOrChange.characterDelta ?? 0;
        } else {
            lineDelta = lineDeltaOrChange ?? 0;
            charDelta = characterDelta ?? 0;
        }

        const newLine = Math.max(0, this.line + lineDelta);
        const newChar = Math.max(0, this.character + charDelta);
        return new Position(newLine, newChar);
    }

    with(line?: number, character?: number): Position;
    with(change: { line?: number; character?: number }): Position;
    with(
        lineOrChange?: number | { line?: number; character?: number },
        character?: number
    ): Position {
        if (typeof lineOrChange === 'object') {
            return new Position(
                lineOrChange.line ?? this.line,
                lineOrChange.character ?? this.character
            );
        }
        return new Position(lineOrChange ?? this.line, character ?? this.character);
    }
}

export class Range {
    private _start: Position;
    private _end: Position;

    constructor(start: Position, end: Position);
    constructor(
        startLine: number,
        startCharacter: number,
        endLine: number,
        endCharacter: number
    );
    constructor(
        startOrStartLine: Position | number,
        endOrStartCharacter: Position | number,
        endLine?: number,
        endCharacter?: number
    ) {
        if (typeof startOrStartLine === 'number') {
            this._start = new Position(startOrStartLine, endOrStartCharacter as number);
            this._end = new Position(endLine!, endCharacter!);
        } else {
            this._start = startOrStartLine;
            this._end = endOrStartCharacter as Position;
        }

        // Ensure start is before or equal to end
        if (this._start.isAfter(this._end)) {
            const temp = this._start;
            this._start = this._end;
            this._end = temp;
        }
    }

    get start(): Position {
        return this._start;
    }

    get end(): Position {
        return this._end;
    }

    get isEmpty(): boolean {
        return this._start.isEqual(this._end);
    }

    get isSingleLine(): boolean {
        return this._start.line === this._end.line;
    }

    contains(positionOrRange: Position | Range): boolean {
        if (positionOrRange instanceof Position) {
            return (
                positionOrRange.isAfterOrEqual(this._start) &&
                positionOrRange.isBeforeOrEqual(this._end)
            );
        }
        return (
            this.contains(positionOrRange.start) && this.contains(positionOrRange.end)
        );
    }

    isEqual(other: Range): boolean {
        return this._start.isEqual(other.start) && this._end.isEqual(other.end);
    }

    intersection(range: Range): Range | undefined {
        const start = Position.prototype.isAfter.call(this._start, range.start)
            ? this._start
            : range.start;
        const end = Position.prototype.isBefore.call(this._end, range.end)
            ? this._end
            : range.end;

        if (start.isAfter(end)) {
            return undefined;
        }
        return new Range(start, end);
    }

    union(other: Range): Range {
        const start = this._start.isBefore(other.start) ? this._start : other.start;
        const end = this._end.isAfter(other.end) ? this._end : other.end;
        return new Range(start, end);
    }

    with(start?: Position, end?: Position): Range;
    with(change: { start?: Position; end?: Position }): Range;
    with(
        startOrChange?: Position | { start?: Position; end?: Position },
        end?: Position
    ): Range {
        if (startOrChange === undefined) {
            return this;
        }
        if (startOrChange instanceof Position) {
            return new Range(startOrChange, end ?? this._end);
        }
        return new Range(
            startOrChange.start ?? this._start,
            startOrChange.end ?? this._end
        );
    }
}

export class Selection extends Range {
    private _anchor: Position;
    private _active: Position;

    constructor(anchor: Position, active: Position);
    constructor(
        anchorLine: number,
        anchorCharacter: number,
        activeLine: number,
        activeCharacter: number
    );
    constructor(
        anchorOrAnchorLine: Position | number,
        activeOrAnchorCharacter: Position | number,
        activeLine?: number,
        activeCharacter?: number
    ) {
        let anchor: Position;
        let active: Position;

        if (typeof anchorOrAnchorLine === 'number') {
            anchor = new Position(
                anchorOrAnchorLine,
                activeOrAnchorCharacter as number
            );
            active = new Position(activeLine!, activeCharacter!);
        } else {
            anchor = anchorOrAnchorLine;
            active = activeOrAnchorCharacter as Position;
        }

        super(anchor, active);
        this._anchor = anchor;
        this._active = active;
    }

    get anchor(): Position {
        return this._anchor;
    }

    get active(): Position {
        return this._active;
    }

    get isReversed(): boolean {
        return this._anchor.isAfter(this._active);
    }
}

export class Location {
    constructor(
        public readonly uri: import('./uri').Uri,
        public readonly range: Range | Position
    ) {
        if (range instanceof Position) {
            this.range = new Range(range, range);
        }
    }
}

export class DiagnosticRelatedInformation {
    constructor(
        public location: Location,
        public message: string
    ) {}
}

export class Diagnostic {
    public range: Range;
    public message: string;
    public severity: import('./enums').DiagnosticSeverity;
    public source?: string;
    public code?:
        | string
        | number
        | { value: string | number; target: import('./uri').Uri };
    public relatedInformation?: DiagnosticRelatedInformation[];
    public tags?: import('./enums').DiagnosticTag[];

    constructor(
        range: Range,
        message: string,
        severity?: import('./enums').DiagnosticSeverity
    ) {
        this.range = range;
        this.message = message;
        this.severity = severity ?? 0; // DiagnosticSeverity.Error
    }
}
