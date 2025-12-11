/**
 * Mock implementation of the VS Code lm (language model) namespace
 */
import { EventEmitter, MockDisposable } from './events';
import type { ProviderResult } from './types';
import type { CancellationToken } from './events';

// Language model chat message roles
export enum LanguageModelChatMessageRole {
    User = 1,
    Assistant = 2,
}

// Tool calling modes
export enum LanguageModelChatToolMode {
    Auto = 1,
    Required = 2,
}

export interface LanguageModelChatSelector {
    vendor?: string;
    family?: string;
    version?: string;
    id?: string;
}

export interface LanguageModelChat {
    readonly id: string;
    readonly vendor: string;
    readonly family: string;
    readonly version: string;
    readonly name: string;
    readonly maxInputTokens: number;
    sendRequest(
        messages: LanguageModelChatMessage[],
        options?: LanguageModelChatRequestOptions,
        token?: CancellationToken
    ): Thenable<LanguageModelChatResponse>;
    countTokens(
        text: string | LanguageModelChatMessage,
        token?: CancellationToken
    ): Thenable<number>;
}

export interface LanguageModelChatRequestOptions {
    justification?: string;
    modelOptions?: Record<string, unknown>;
    tools?: LanguageModelChatTool[];
    toolMode?: LanguageModelChatToolMode;
}

export interface LanguageModelChatResponse {
    readonly stream: AsyncIterable<unknown>;
    readonly text: AsyncIterable<string>;
}

export interface LanguageModelChatTool {
    readonly name: string;
    readonly description: string;
    readonly inputSchema?: object;
}

export interface LanguageModelToolInformation {
    readonly name: string;
    readonly description: string;
    readonly inputSchema: object;
    readonly tags: readonly string[];
}

export interface LanguageModelToolInvocationOptions<T> {
    readonly input: T;
    readonly toolInvocationToken: undefined;
    readonly tokenizationOptions?: LanguageModelToolTokenizationOptions;
}

export interface LanguageModelToolTokenizationOptions {
    readonly tokenBudget: number;
    countTokens(text: string, token?: CancellationToken): Thenable<number>;
}

export interface LanguageModelToolInvocationPrepareOptions<T> {
    readonly input: T;
}

export interface LanguageModelToolConfirmationMessages {
    title: string;
    message: string | import('./types').MarkdownString;
}

export interface PreparedToolInvocation {
    invocationMessage?: string | import('./types').MarkdownString;
    confirmationMessages?: LanguageModelToolConfirmationMessages;
}

export class LanguageModelToolResult {
    constructor(public readonly content: unknown[]) {}
}

export interface LanguageModelTool<T> {
    invoke(
        options: LanguageModelToolInvocationOptions<T>,
        token: CancellationToken
    ): ProviderResult<LanguageModelToolResult>;
    prepareInvocation?(
        options: LanguageModelToolInvocationPrepareOptions<T>,
        token: CancellationToken
    ): ProviderResult<PreparedToolInvocation>;
}

// Message parts
export class LanguageModelTextPart {
    constructor(public readonly value: string) {}
}

export class LanguageModelToolCallPart {
    constructor(
        public readonly callId: string,
        public readonly name: string,
        public readonly input: object
    ) {}
}

export class LanguageModelToolResultPart {
    constructor(
        public readonly callId: string,
        public readonly content: unknown[]
    ) {}
}

export class LanguageModelDataPart {
    constructor(
        public readonly data: Uint8Array,
        public readonly mimeType: string
    ) {}

    static image(data: Uint8Array, mime: string): LanguageModelDataPart {
        return new LanguageModelDataPart(data, mime);
    }

    static json(
        value: unknown,
        mime: string = 'application/json'
    ): LanguageModelDataPart {
        const bytes = new Uint8Array(Buffer.from(JSON.stringify(value), 'utf-8'));
        return new LanguageModelDataPart(bytes, mime);
    }

    static text(value: string, mime: string = 'text/plain'): LanguageModelDataPart {
        const bytes = new Uint8Array(Buffer.from(value, 'utf-8'));
        return new LanguageModelDataPart(bytes, mime);
    }
}

export type LanguageModelInputPart =
    | LanguageModelTextPart
    | LanguageModelToolResultPart
    | LanguageModelToolCallPart
    | LanguageModelDataPart;

export class LanguageModelChatMessage {
    public content: LanguageModelInputPart[];

    constructor(
        public readonly role: LanguageModelChatMessageRole,
        content: string | LanguageModelInputPart[],
        public readonly name?: string
    ) {
        if (typeof content === 'string') {
            this.content = [new LanguageModelTextPart(content)];
        } else {
            this.content = content;
        }
    }

    static User(
        content:
            | string
            | Array<
                  | LanguageModelTextPart
                  | LanguageModelToolResultPart
                  | LanguageModelDataPart
              >,
        name?: string
    ): LanguageModelChatMessage {
        return new LanguageModelChatMessage(
            LanguageModelChatMessageRole.User,
            content as string | LanguageModelInputPart[],
            name
        );
    }

    static Assistant(
        content:
            | string
            | Array<
                  | LanguageModelTextPart
                  | LanguageModelDataPart
                  | LanguageModelToolCallPart
              >,
        name?: string
    ): LanguageModelChatMessage {
        return new LanguageModelChatMessage(
            LanguageModelChatMessageRole.Assistant,
            content as string | LanguageModelInputPart[],
            name
        );
    }
}

export class LanguageModelError extends Error {
    readonly code: string;

    constructor(message?: string) {
        super(message);
        this.code = 'Unknown';
    }

    static NotFound(message?: string): LanguageModelError {
        const error = new LanguageModelError(message);
        (error as { code: string }).code = 'NotFound';
        return error;
    }

    static NoPermissions(message?: string): LanguageModelError {
        const error = new LanguageModelError(message);
        (error as { code: string }).code = 'NoPermissions';
        return error;
    }

    static Blocked(message?: string): LanguageModelError {
        const error = new LanguageModelError(message);
        (error as { code: string }).code = 'Blocked';
        return error;
    }
}

// Mock type
type Thenable<T> = PromiseLike<T>;

// Storage
const registeredTools = new Map<
    string,
    { tool: LanguageModelTool<unknown>; info: LanguageModelToolInformation }
>();
const mockModels: LanguageModelChat[] = [];
const onDidChangeChatModelsEmitter = new EventEmitter<void>();

/**
 * Mock lm (language model) namespace
 */
export const lm = {
    /**
     * The list of available language model tools.
     */
    get tools(): readonly LanguageModelToolInformation[] {
        return Array.from(registeredTools.values()).map((t) => t.info);
    },

    /**
     * Event fired when chat models change.
     */
    onDidChangeChatModels: onDidChangeChatModelsEmitter.event,

    /**
     * Select chat models that match the given selector.
     */
    selectChatModels(
        selector?: LanguageModelChatSelector
    ): Thenable<LanguageModelChat[]> {
        let models = [...mockModels];

        if (selector) {
            if (selector.id) {
                models = models.filter((m) => m.id === selector.id);
            }
            if (selector.vendor) {
                models = models.filter((m) => m.vendor === selector.vendor);
            }
            if (selector.family) {
                models = models.filter((m) => m.family === selector.family);
            }
            if (selector.version) {
                models = models.filter((m) => m.version === selector.version);
            }
        }

        return Promise.resolve(models);
    },

    /**
     * Invoke a tool by name.
     */
    invokeTool(
        name: string,
        options: LanguageModelToolInvocationOptions<object>,
        token?: CancellationToken
    ): Thenable<LanguageModelToolResult> {
        const registered = registeredTools.get(name);
        if (!registered) {
            return Promise.reject(new Error(`Tool '${name}' not found`));
        }

        const result = registered.tool.invoke(
            options,
            token || {
                isCancellationRequested: false,
                onCancellationRequested: () => ({ dispose: () => {} }),
            }
        );
        return Promise.resolve(result) as Thenable<LanguageModelToolResult>;
    },

    /**
     * Register a tool.
     */
    registerTool<T>(name: string, tool: LanguageModelTool<T>): MockDisposable {
        const info: LanguageModelToolInformation = {
            name,
            description: '',
            inputSchema: {},
            tags: [],
        };
        registeredTools.set(name, { tool: tool as LanguageModelTool<unknown>, info });

        return new MockDisposable(() => {
            registeredTools.delete(name);
        });
    },

    // ===== Test Affordances =====

    /**
     * Add a mock model (for testing)
     */
    _addMockModel(model: LanguageModelChat): void {
        mockModels.push(model);
        onDidChangeChatModelsEmitter.fire();
    },

    /**
     * Create a mock model (helper for testing)
     */
    _createMockModel(
        id: string,
        vendor: string,
        family: string,
        responses?: string[]
    ): LanguageModelChat {
        let responseIndex = 0;

        return {
            id,
            vendor,
            family,
            version: '1.0',
            name: `${vendor} ${family}`,
            maxInputTokens: 100000,

            sendRequest(
                _messages,
                _options,
                _token
            ): Thenable<LanguageModelChatResponse> {
                const response =
                    responses?.[responseIndex++ % (responses?.length || 1)] ||
                    'Mock response';

                return Promise.resolve({
                    stream: (async function* () {
                        yield new LanguageModelTextPart(response);
                    })(),
                    text: (async function* () {
                        yield response;
                    })(),
                });
            },

            countTokens(text, _token): Thenable<number> {
                const str = typeof text === 'string' ? text : JSON.stringify(text);
                // Simple approximation: ~4 chars per token
                return Promise.resolve(Math.ceil(str.length / 4));
            },
        };
    },

    /**
     * Get registered tools (for testing)
     */
    _getTools(): Map<
        string,
        { tool: LanguageModelTool<unknown>; info: LanguageModelToolInformation }
    > {
        return new Map(registeredTools);
    },

    /**
     * Reset all mock state
     */
    _reset(): void {
        registeredTools.clear();
        mockModels.length = 0;
    },
};
