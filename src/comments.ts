/**
 * Mock implementation of the VS Code comments namespace
 */
import type { ProviderResult, MarkdownString } from './types';
import type { CancellationToken } from './events';
import type { Uri } from './uri';
import type { Range } from './position';
import type { TextDocument } from './textDocument';

// Comment mode
export enum CommentMode {
    Editing = 0,
    Preview = 1,
}

// Comment thread state
export enum CommentThreadState {
    Unresolved = 0,
    Resolved = 1,
}

// Comment thread collapsible state
export enum CommentThreadCollapsibleState {
    Collapsed = 0,
    Expanded = 1,
}

export interface CommentAuthorInformation {
    name: string;
    iconPath?: Uri;
}

export interface CommentReaction {
    readonly label: string;
    readonly iconPath: string | Uri;
    readonly count: number;
    readonly authorHasReacted: boolean;
}

export interface Comment {
    body: string | MarkdownString;
    mode: CommentMode;
    author: CommentAuthorInformation;
    contextValue?: string;
    reactions?: CommentReaction[];
    label?: string;
    timestamp?: Date;
}

export interface CommentReply {
    thread: CommentThread;
    text: string;
}

export interface CommentThread {
    uri: Uri;
    range: Range;
    comments: readonly Comment[];
    collapsibleState: CommentThreadCollapsibleState;
    canReply: boolean | CommentAuthorInformation;
    contextValue?: string;
    label?: string;
    state?: CommentThreadState;
    dispose(): void;
}

export interface CommentingRanges {
    ranges?: Range[];
    enableFileComments: boolean;
}

export interface CommentingRangeProvider {
    provideCommentingRanges(
        document: TextDocument,
        token: CancellationToken
    ): ProviderResult<Range[] | CommentingRanges>;
}

export interface CommentOptions {
    prompt?: string;
    placeHolder?: string;
}

export interface CommentController {
    readonly id: string;
    readonly label: string;
    options?: CommentOptions;
    commentingRangeProvider?: CommentingRangeProvider;
    reactionHandler?: (comment: Comment, reaction: CommentReaction) => Thenable<void>;
    createCommentThread(
        uri: Uri,
        range: Range,
        comments: readonly Comment[]
    ): CommentThread;
    dispose(): void;
}

// Storage for controllers
const registeredControllers = new Map<string, CommentController>();

// Mock Thenable type
type Thenable<T> = PromiseLike<T>;

/**
 * Mock comments namespace
 */
export const comments = {
    /**
     * Creates a new comment controller.
     */
    createCommentController(id: string, label: string): CommentController {
        const threads: CommentThread[] = [];

        const controller: CommentController = {
            id,
            label,
            options: undefined,
            commentingRangeProvider: undefined,
            reactionHandler: undefined,

            createCommentThread(
                uri: Uri,
                range: Range,
                threadComments: readonly Comment[]
            ): CommentThread {
                const thread: CommentThread = {
                    uri,
                    range,
                    comments: [...threadComments],
                    collapsibleState: CommentThreadCollapsibleState.Expanded,
                    canReply: true,
                    contextValue: undefined,
                    label: undefined,
                    state: CommentThreadState.Unresolved,
                    dispose() {
                        const idx = threads.indexOf(thread);
                        if (idx >= 0) {
                            threads.splice(idx, 1);
                        }
                    },
                };
                threads.push(thread);
                return thread;
            },

            dispose() {
                threads.forEach((t) => t.dispose());
                registeredControllers.delete(id);
            },
        };

        registeredControllers.set(id, controller);
        return controller;
    },

    // ===== Test Affordances =====

    /**
     * Get a registered controller (for testing)
     */
    _getController(id: string): CommentController | undefined {
        return registeredControllers.get(id);
    },

    /**
     * Get all registered controllers
     */
    _getAllControllers(): Map<string, CommentController> {
        return new Map(registeredControllers);
    },

    /**
     * Create a mock comment (helper for testing)
     */
    _createMockComment(
        body: string,
        authorName: string,
        mode: CommentMode = CommentMode.Preview
    ): Comment {
        return {
            body,
            mode,
            author: { name: authorName },
        };
    },

    /**
     * Reset all mock state
     */
    _reset(): void {
        registeredControllers.forEach((c) => c.dispose());
        registeredControllers.clear();
    },
};
