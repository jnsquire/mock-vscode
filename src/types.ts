/**
 * Global types and interfaces used throughout the mock
 */

/**
 * Thenable is a common interface for promise-like objects
 */
export interface Thenable<T> {
    then<TResult>(
        onfulfilled?: ((value: T) => TResult | Thenable<TResult>) | undefined | null,
        onrejected?: ((reason: any) => TResult | Thenable<TResult>) | undefined | null
    ): Thenable<TResult>;
}

/**
 * Provider result type - matches VS Code's ProviderResult
 */
export type ProviderResult<T> = T | undefined | null | Thenable<T | undefined | null>;

/**
 * Command identifier
 */
export interface Command {
    title: string;
    command: string;
    tooltip?: string;
    arguments?: any[];
}

/**
 * Markdown string
 */
export class MarkdownString {
    value: string;
    isTrusted?: boolean | { enabledCommands: readonly string[] };
    supportThemeIcons?: boolean;
    supportHtml?: boolean;
    baseUri?: import('./uri').Uri;

    constructor(value?: string, supportThemeIcons?: boolean) {
        this.value = value ?? '';
        this.supportThemeIcons = supportThemeIcons;
    }

    appendText(value: string): MarkdownString {
        // Escape markdown special characters
        this.value += value.replace(/[\\`*_{}[\]()#+\-.!]/g, '\\$&');
        return this;
    }

    appendMarkdown(value: string): MarkdownString {
        this.value += value;
        return this;
    }

    appendCodeblock(value: string, language?: string): MarkdownString {
        this.value += '\n```' + (language ?? '') + '\n' + value + '\n```\n';
        return this;
    }
}

import type { DecorationRangeBehavior, OverviewRulerLane } from './enums';

/**
 * Theme color
 */
export class ThemeColor {
    constructor(public readonly id: string) {}
}

/**
 * Theme icon
 */
export class ThemeIcon {
    static readonly File = new ThemeIcon('file');
    static readonly Folder = new ThemeIcon('folder');

    constructor(
        public readonly id: string,
        public readonly color?: ThemeColor
    ) {}
}

/**
 * Color representation
 */
export class Color {
    constructor(
        public readonly red: number,
        public readonly green: number,
        public readonly blue: number,
        public readonly alpha: number
    ) {}
}

/**
 * Color Information
 */
export class ColorInformation {
    constructor(
        public range: import('./position').Range,
        public color: Color
    ) {}
}

/**
 * Color Presentation
 */
export class ColorPresentation {
    label: string;
    textEdit?: import('./textEdit').TextEdit;
    additionalTextEdits?: import('./textEdit').TextEdit[];

    constructor(label: string) {
        this.label = label;
    }
}

/**
 * Decoration options
 */
export interface DecorationRenderOptions {
    isWholeLine?: boolean;
    rangeBehavior?: DecorationRangeBehavior;
    overviewRulerLane?: OverviewRulerLane;
    light?: ThemableDecorationRenderOptions;
    dark?: ThemableDecorationRenderOptions;
    backgroundColor?: string | ThemeColor;
    outline?: string;
    outlineColor?: string | ThemeColor;
    outlineStyle?: string;
    outlineWidth?: string;
    border?: string;
    borderColor?: string | ThemeColor;
    borderRadius?: string;
    borderSpacing?: string;
    borderStyle?: string;
    borderWidth?: string;
    fontStyle?: string;
    fontWeight?: string;
    textDecoration?: string;
    cursor?: string;
    color?: string | ThemeColor;
    opacity?: string;
    letterSpacing?: string;
    gutterIconPath?: string | import('./uri').Uri;
    gutterIconSize?: string;
    overviewRulerColor?: string | ThemeColor;
    before?: ThemableDecorationAttachmentRenderOptions;
    after?: ThemableDecorationAttachmentRenderOptions;
}

export interface ThemableDecorationRenderOptions {
    backgroundColor?: string | ThemeColor;
    outline?: string;
    outlineColor?: string | ThemeColor;
    outlineStyle?: string;
    outlineWidth?: string;
    border?: string;
    borderColor?: string | ThemeColor;
    borderRadius?: string;
    borderSpacing?: string;
    borderStyle?: string;
    borderWidth?: string;
    fontStyle?: string;
    fontWeight?: string;
    textDecoration?: string;
    cursor?: string;
    color?: string | ThemeColor;
    opacity?: string;
    letterSpacing?: string;
    gutterIconPath?: string | import('./uri').Uri;
    gutterIconSize?: string;
    overviewRulerColor?: string | ThemeColor;
    before?: ThemableDecorationAttachmentRenderOptions;
    after?: ThemableDecorationAttachmentRenderOptions;
}

export interface ThemableDecorationAttachmentRenderOptions {
    contentText?: string;
    contentIconPath?: string | import('./uri').Uri;
    border?: string;
    borderColor?: string | ThemeColor;
    fontStyle?: string;
    fontWeight?: string;
    textDecoration?: string;
    color?: string | ThemeColor;
    backgroundColor?: string | ThemeColor;
    margin?: string;
    width?: string;
    height?: string;
}

export interface DecorationOptions {
    range: import('./position').Range;
    hoverMessage?:
        | import('./types').MarkdownString
        | import('./types').MarkdownString[]
        | string;
    renderOptions?: DecorationInstanceRenderOptions;
}

export interface DecorationInstanceRenderOptions {
    light?: ThemableDecorationAttachmentRenderOptions;
    dark?: ThemableDecorationAttachmentRenderOptions;
}

/**
 * Text editor decoration type
 */
export interface TextEditorDecorationType {
    readonly key: string;
    dispose(): void;
}

/**
 * MockTextEditorDecorationType - mock implementation of `TextEditorDecorationType`.
 * Used to test decoration-related behavior without VS Code internals.
 */
export class MockTextEditorDecorationType implements TextEditorDecorationType {
    private static _counter = 0;
    public readonly key: string;
    private _disposed = false;

    constructor(options: DecorationRenderOptions) {
        this.key = `decoration-${MockTextEditorDecorationType._counter++}`;
    }

    dispose(): void {
        this._disposed = true;
    }

    get isDisposed(): boolean {
        return this._disposed;
    }
}
