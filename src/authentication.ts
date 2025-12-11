/**
 * Mock implementation of the VS Code authentication namespace
 */
import { EventEmitter, MockDisposable } from './events';
import type { Thenable } from './types';

export interface AuthenticationSessionAccountInformation {
    readonly id: string;
    readonly label: string;
}

export interface AuthenticationSession {
    readonly id: string;
    readonly accessToken: string;
    readonly account: AuthenticationSessionAccountInformation;
    readonly scopes: readonly string[];
    readonly idToken?: string;
}

export interface AuthenticationSessionsChangeEvent {
    readonly provider: AuthenticationProviderInformation;
}

export interface AuthenticationProviderInformation {
    readonly id: string;
    readonly label: string;
}

export interface AuthenticationGetSessionOptions {
    account?: AuthenticationSessionAccountInformation;
    clearSessionPreference?: boolean;
    createIfNone?: boolean | AuthenticationGetSessionPresentationOptions;
    forceNewSession?: boolean | AuthenticationGetSessionPresentationOptions;
    silent?: boolean;
}

export interface AuthenticationGetSessionPresentationOptions {
    detail?: string;
}

export interface AuthenticationProviderOptions {
    readonly supportsMultipleAccounts?: boolean;
}

export interface AuthenticationProviderSessionOptions {
    account?: AuthenticationSessionAccountInformation;
}

export interface AuthenticationProviderAuthenticationSessionsChangeEvent {
    readonly added: readonly AuthenticationSession[];
    readonly removed: readonly AuthenticationSession[];
    readonly changed: readonly AuthenticationSession[];
}

export interface AuthenticationProvider {
    readonly onDidChangeSessions: import('./events').Event<AuthenticationProviderAuthenticationSessionsChangeEvent>;
    getSessions(
        scopes: readonly string[],
        options: AuthenticationProviderSessionOptions
    ): Thenable<AuthenticationSession[]>;
    createSession(
        scopes: readonly string[],
        options: AuthenticationProviderSessionOptions
    ): Thenable<AuthenticationSession>;
    removeSession(sessionId: string): Thenable<void>;
}

// Type for WWW-Authenticate based auth requests
export interface AuthenticationWwwAuthenticateRequest {
    wwwAuthenticate: string;
    fallbackScopes?: readonly string[];
}

// Storage for mock state
const registeredProviders = new Map<
    string,
    {
        provider: AuthenticationProvider;
        label: string;
        options?: AuthenticationProviderOptions;
    }
>();

const mockSessions = new Map<string, AuthenticationSession[]>();

const onDidChangeSessionsEmitter =
    new EventEmitter<AuthenticationSessionsChangeEvent>();

/**
 * Mock authentication namespace
 */
export const authentication = {
    /**
     * An event which fires when the authentication sessions of an authentication provider have been added, removed, or changed.
     */
    onDidChangeSessions: onDidChangeSessionsEmitter.event,

    /**
     * Get all accounts for a specific provider.
     */
    getAccounts(
        providerId: string
    ): Thenable<readonly AuthenticationSessionAccountInformation[]> {
        const sessions = mockSessions.get(providerId) || [];
        const accounts = sessions.map((s) => s.account);
        // Deduplicate by account id
        const uniqueAccounts = Array.from(
            new Map(accounts.map((a) => [a.id, a])).values()
        );
        return Promise.resolve(uniqueAccounts);
    },

    /**
     * Get an authentication session matching the desired scopes.
     */
    getSession(
        providerId: string,
        scopes: readonly string[] | AuthenticationWwwAuthenticateRequest,
        options?: AuthenticationGetSessionOptions
    ): Thenable<AuthenticationSession | undefined> {
        const sessions = mockSessions.get(providerId) || [];
        const scopeArray: readonly string[] = Array.isArray(scopes)
            ? scopes
            : (scopes as AuthenticationWwwAuthenticateRequest).fallbackScopes || [];

        // Find a session that has all requested scopes
        const matchingSession = sessions.find((session) =>
            scopeArray.every((scope: string) => session.scopes.includes(scope))
        );

        if (matchingSession) {
            return Promise.resolve(matchingSession);
        }

        // If createIfNone or forceNewSession is set and we have a provider, we would create one
        // For mock purposes, just return undefined
        if (options?.createIfNone || options?.forceNewSession) {
            const provider = registeredProviders.get(providerId);
            if (provider) {
                return provider.provider.createSession(scopeArray, {
                    account: options.account,
                });
            }
        }

        return Promise.resolve(undefined);
    },

    /**
     * Register an authentication provider.
     */
    registerAuthenticationProvider(
        id: string,
        label: string,
        provider: AuthenticationProvider,
        options?: AuthenticationProviderOptions
    ): MockDisposable {
        registeredProviders.set(id, { provider, label, options });

        return new MockDisposable(() => {
            registeredProviders.delete(id);
        });
    },

    // ===== Test Affordances =====

    /**
     * Set mock sessions for a provider (for testing)
     */
    _setMockSessions(providerId: string, sessions: AuthenticationSession[]): void {
        mockSessions.set(providerId, sessions);
    },

    /**
     * Get registered providers (for testing)
     */
    _getRegisteredProviders(): Map<
        string,
        { provider: AuthenticationProvider; label: string }
    > {
        return new Map(registeredProviders);
    },

    /**
     * Fire a session change event (for testing)
     */
    _fireSessionsChanged(provider: AuthenticationProviderInformation): void {
        onDidChangeSessionsEmitter.fire({ provider });
    },

    /**
     * Create a mock session (helper for testing)
     */
    _createMockSession(
        id: string,
        accessToken: string,
        accountId: string,
        accountLabel: string,
        scopes: string[]
    ): AuthenticationSession {
        return {
            id,
            accessToken,
            account: { id: accountId, label: accountLabel },
            scopes,
        };
    },

    /**
     * Reset all mock state
     */
    _reset(): void {
        registeredProviders.clear();
        mockSessions.clear();
    },
};
