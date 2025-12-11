/**
 * Mock implementation of the VS Code chat namespace
 */
import { EventEmitter } from './events';
import type { ProviderResult, MarkdownString } from './types';
import type { CancellationToken } from './events';
import type { Uri } from './uri';
import type { Location } from './position';

// Command interface (also in commands module but defining here to avoid circular deps)
export interface Command {
    title: string;
    command: string;
    tooltip?: string;
    arguments?: unknown[];
}

// Chat result feedback kinds
export enum ChatResultFeedbackKind {
    Unhelpful = 0,
    Helpful = 1,
}

export interface ChatContext {
    readonly history: ReadonlyArray<ChatRequestTurn | ChatResponseTurn>;
}

export interface ChatRequestTurn {
    readonly prompt: string;
    readonly command?: string;
    readonly participant: string;
    readonly references: ChatPromptReference[];
    readonly toolReferences: readonly ChatLanguageModelToolReference[];
}

export interface ChatResponseTurn {
    readonly participant: string;
    readonly command?: string;
    readonly response: ReadonlyArray<
        | ChatResponseMarkdownPart
        | ChatResponseFileTreePart
        | ChatResponseAnchorPart
        | ChatResponseCommandButtonPart
    >;
    readonly result: ChatResult;
}

export interface ChatPromptReference {
    readonly id: string;
    readonly value: unknown;
    readonly modelDescription?: string;
    readonly range?: [start: number, end: number];
}

export interface ChatLanguageModelToolReference {
    readonly name: string;
    readonly range?: [start: number, end: number];
}

export interface ChatResult {
    readonly errorDetails?: ChatErrorDetails;
    readonly metadata?: Record<string, unknown>;
}

export interface ChatErrorDetails {
    readonly message: string;
    readonly responseIsFiltered?: boolean;
}

export interface ChatResultFeedback {
    readonly result: ChatResult;
    readonly kind: ChatResultFeedbackKind;
}

export interface ChatFollowup {
    prompt: string;
    label?: string;
    command?: string;
    participant?: string;
}

export interface ChatFollowupProvider {
    provideFollowups(
        result: ChatResult,
        context: ChatContext,
        token: CancellationToken
    ): ProviderResult<ChatFollowup[]>;
}

// Response stream parts
export class ChatResponseMarkdownPart {
    constructor(public readonly value: MarkdownString) {}
}

export class ChatResponseFileTreePart {
    constructor(
        public readonly value: ChatResponseFileTree[],
        public readonly baseUri: Uri
    ) {}
}

export interface ChatResponseFileTree {
    name: string;
    children?: ChatResponseFileTree[];
}

export class ChatResponseAnchorPart {
    constructor(
        public readonly value: Uri | Location,
        public readonly title?: string
    ) {}
}

export class ChatResponseProgressPart {
    constructor(public readonly value: string) {}
}

export class ChatResponseReferencePart {
    constructor(
        public readonly value: Uri | Location,
        public readonly iconPath?: Uri | { light: Uri; dark: Uri }
    ) {}
}

export class ChatResponseCommandButtonPart {
    constructor(public readonly value: Command) {}
}

export type ChatResponsePart =
    | ChatResponseMarkdownPart
    | ChatResponseFileTreePart
    | ChatResponseAnchorPart
    | ChatResponseProgressPart
    | ChatResponseReferencePart
    | ChatResponseCommandButtonPart;

export interface ChatResponseStream {
    markdown(value: string | MarkdownString): void;
    anchor(value: Uri | Location, title?: string): void;
    button(command: Command): void;
    filetree(value: ChatResponseFileTree[], baseUri: Uri): void;
    progress(value: string): void;
    reference(value: Uri | Location, iconPath?: Uri | { light: Uri; dark: Uri }): void;
    push(part: ChatResponsePart): void;
}

export interface ChatRequest {
    readonly prompt: string;
    readonly command: string;
    readonly references: readonly ChatPromptReference[];
    readonly toolReferences: readonly ChatLanguageModelToolReference[];
    readonly model: unknown; // LanguageModelChat
    readonly toolInvocationToken: never;
}

export type ChatRequestHandler = (
    request: ChatRequest,
    context: ChatContext,
    response: ChatResponseStream,
    token: CancellationToken
) => ProviderResult<ChatResult | void>;

export interface ChatParticipant {
    readonly id: string;
    requestHandler: ChatRequestHandler;
    followupProvider?: ChatFollowupProvider;
    iconPath?: Uri | { light: Uri; dark: Uri };
    readonly onDidReceiveFeedback: import('./events').Event<ChatResultFeedback>;
    dispose(): void;
}

// Storage for registered participants
const registeredParticipants = new Map<string, ChatParticipant>();

/**
 * Mock chat namespace
 */
export const chat = {
    /**
     * Create a chat participant with the given id and handler.
     */
    createChatParticipant(id: string, handler: ChatRequestHandler): ChatParticipant {
        const feedbackEmitter = new EventEmitter<ChatResultFeedback>();

        const participant: ChatParticipant = {
            id,
            requestHandler: handler,
            followupProvider: undefined,
            iconPath: undefined,
            onDidReceiveFeedback: feedbackEmitter.event,
            dispose: () => {
                registeredParticipants.delete(id);
                feedbackEmitter.dispose();
            },
        };

        registeredParticipants.set(id, participant);
        return participant;
    },

    // ===== Test Affordances =====

    /**
     * Get a registered participant (for testing)
     */
    _getParticipant(id: string): ChatParticipant | undefined {
        return registeredParticipants.get(id);
    },

    /**
     * Get all registered participants
     */
    _getAllParticipants(): Map<string, ChatParticipant> {
        return new Map(registeredParticipants);
    },

    /**
     * Create a mock chat request (for testing)
     */
    _createMockRequest(prompt: string, command?: string): ChatRequest {
        return {
            prompt,
            command: command || '',
            references: [],
            toolReferences: [],
            model: {},
            toolInvocationToken: undefined as never,
        };
    },

    /**
     * Create a mock response stream that collects responses (for testing)
     */
    _createMockResponseStream(): ChatResponseStream & { parts: ChatResponsePart[] } {
        const parts: ChatResponsePart[] = [];
        return {
            parts,
            markdown(value) {
                const md =
                    typeof value === 'string'
                        ? ({
                              value,
                              isTrusted: false,
                              supportThemeIcons: false,
                          } as MarkdownString)
                        : value;
                parts.push(new ChatResponseMarkdownPart(md));
            },
            anchor(value, title) {
                parts.push(new ChatResponseAnchorPart(value, title));
            },
            button(command) {
                parts.push(new ChatResponseCommandButtonPart(command));
            },
            filetree(value, baseUri) {
                parts.push(new ChatResponseFileTreePart(value, baseUri));
            },
            progress(value) {
                parts.push(new ChatResponseProgressPart(value));
            },
            reference(value, iconPath) {
                parts.push(new ChatResponseReferencePart(value, iconPath));
            },
            push(part) {
                parts.push(part);
            },
        };
    },

    /**
     * Reset all mock state
     */
    _reset(): void {
        registeredParticipants.forEach((p) => p.dispose());
        registeredParticipants.clear();
    },
};
