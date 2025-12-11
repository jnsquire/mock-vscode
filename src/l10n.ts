/**
 * Mock implementation of the VS Code l10n (localization) namespace
 */
import type { Uri } from './uri';

// Bundle type - a record of message keys to translations
export type L10nBundle = Record<string, string>;

// Mock storage
let mockBundle: L10nBundle | undefined = undefined;
let mockUri: Uri | undefined = undefined;

/**
 * Mock l10n namespace for localization
 */
export const l10n = {
    /**
     * The bundle of localized strings. Will be undefined if no bundle was loaded.
     */
    get bundle(): L10nBundle | undefined {
        return mockBundle;
    },

    /**
     * The URI of the localization bundle that was loaded.
     */
    get uri(): Uri | undefined {
        return mockUri;
    },

    /**
     * Marks a string for localization. If a localized bundle is available
     * and contains a translation for the given message, the translation
     * will be returned. Otherwise the original message will be returned.
     */
    t(
        messageOrOptions:
            | string
            | {
                  message: string;
                  args?: Array<string | number | boolean> | Record<string, unknown>;
                  comment?: string | string[];
              },
        ...argsOrNamedArgs: unknown[]
    ): string {
        let message: string;
        let args:
            | Array<string | number | boolean>
            | Record<string, unknown>
            | undefined;

        if (typeof messageOrOptions === 'string') {
            message = messageOrOptions;
            if (
                argsOrNamedArgs.length === 1 &&
                typeof argsOrNamedArgs[0] === 'object' &&
                !Array.isArray(argsOrNamedArgs[0])
            ) {
                args = argsOrNamedArgs[0] as Record<string, unknown>;
            } else {
                args = argsOrNamedArgs as Array<string | number | boolean>;
            }
        } else {
            message = messageOrOptions.message;
            args = messageOrOptions.args;
        }

        // Look up translation if bundle exists
        let translated = mockBundle?.[message] ?? message;

        // Replace placeholders
        if (args) {
            if (Array.isArray(args)) {
                // Replace positional arguments {0}, {1}, etc.
                args.forEach((arg, index) => {
                    translated = translated.replace(
                        new RegExp(`\\{${index}\\}`, 'g'),
                        String(arg)
                    );
                });
            } else {
                // Replace named arguments {name}, {count}, etc.
                Object.entries(args).forEach(([key, value]) => {
                    translated = translated.replace(
                        new RegExp(`\\{${key}\\}`, 'g'),
                        String(value)
                    );
                });
            }
        }

        return translated;
    },

    // ===== Test Affordances =====

    /**
     * Set the mock bundle (for testing)
     */
    _setBundle(bundle: L10nBundle | undefined): void {
        mockBundle = bundle;
    },

    /**
     * Set the mock URI (for testing)
     */
    _setUri(uri: Uri | undefined): void {
        mockUri = uri;
    },

    /**
     * Create a mock bundle from key-value pairs (helper for testing)
     */
    _createMockBundle(translations: Record<string, string>): L10nBundle {
        return { ...translations };
    },

    /**
     * Reset all mock state
     */
    _reset(): void {
        mockBundle = undefined;
        mockUri = undefined;
    },
};
