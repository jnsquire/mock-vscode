/**
 * Mock implementation of the VS Code scm (source control) namespace
 */
import type { Uri } from './uri';
import type { ProviderResult } from './types';
import type { CancellationToken } from './events';

export interface SourceControlInputBox {
    value: string;
    placeholder: string;
    enabled: boolean;
    visible: boolean;
}

export interface SourceControlResourceThemableDecorations {
    readonly iconPath?: string | Uri | import('./types').ThemeIcon;
}

export interface SourceControlResourceDecorations extends SourceControlResourceThemableDecorations {
    readonly strikeThrough?: boolean;
    readonly faded?: boolean;
    readonly tooltip?: string;
    readonly light?: SourceControlResourceThemableDecorations;
    readonly dark?: SourceControlResourceThemableDecorations;
}

export interface SourceControlResourceState {
    readonly resourceUri: Uri;
    readonly command?: import('./chat').Command;
    readonly decorations?: SourceControlResourceDecorations;
    readonly contextValue?: string;
}

export interface SourceControlResourceGroup {
    readonly id: string;
    label: string;
    hideWhenEmpty?: boolean;
    resourceStates: SourceControlResourceState[];
    readonly contextValue?: string;
    dispose(): void;
}

export interface QuickDiffProvider {
    provideOriginalResource(uri: Uri, token: CancellationToken): ProviderResult<Uri>;
}

export interface SourceControl {
    readonly id: string;
    readonly label: string;
    readonly rootUri: Uri | undefined;
    readonly inputBox: SourceControlInputBox;
    count?: number;
    quickDiffProvider?: QuickDiffProvider;
    commitTemplate?: string;
    acceptInputCommand?: import('./chat').Command;
    statusBarCommands?: import('./chat').Command[];
    createResourceGroup(id: string, label: string): SourceControlResourceGroup;
    dispose(): void;
}

// Storage
const registeredSourceControls = new Map<string, SourceControl>();

// Global input box
const globalInputBox: SourceControlInputBox = {
    value: '',
    placeholder: '',
    enabled: true,
    visible: true,
};

/**
 * Mock scm (source control) namespace
 */
export const scm = {
    /**
     * The input box for the repository that is currently selected.
     */
    get inputBox(): SourceControlInputBox {
        return globalInputBox;
    },

    /**
     * Creates a new source control instance.
     */
    createSourceControl(id: string, label: string, rootUri?: Uri): SourceControl {
        const resourceGroups: SourceControlResourceGroup[] = [];

        const inputBox: SourceControlInputBox = {
            value: '',
            placeholder: '',
            enabled: true,
            visible: true,
        };

        const sourceControl: SourceControl = {
            id,
            label,
            rootUri,
            inputBox,
            count: undefined,
            quickDiffProvider: undefined,
            commitTemplate: undefined,
            acceptInputCommand: undefined,
            statusBarCommands: undefined,

            createResourceGroup(
                groupId: string,
                groupLabel: string
            ): SourceControlResourceGroup {
                const group: SourceControlResourceGroup = {
                    id: groupId,
                    label: groupLabel,
                    hideWhenEmpty: undefined,
                    resourceStates: [],
                    contextValue: undefined,
                    dispose() {
                        const idx = resourceGroups.indexOf(group);
                        if (idx >= 0) {
                            resourceGroups.splice(idx, 1);
                        }
                    },
                };
                resourceGroups.push(group);
                return group;
            },

            dispose() {
                resourceGroups.forEach((g) => g.dispose());
                registeredSourceControls.delete(id);
            },
        };

        registeredSourceControls.set(id, sourceControl);
        return sourceControl;
    },

    // ===== Test Affordances =====

    /**
     * Get a registered source control (for testing)
     */
    _getSourceControl(id: string): SourceControl | undefined {
        return registeredSourceControls.get(id);
    },

    /**
     * Get all registered source controls
     */
    _getAllSourceControls(): Map<string, SourceControl> {
        return new Map(registeredSourceControls);
    },

    /**
     * Set the global input box value (for testing)
     */
    _setInputBoxValue(value: string): void {
        globalInputBox.value = value;
    },

    /**
     * Create a mock resource state (helper for testing)
     */
    _createMockResourceState(
        uri: Uri,
        decorations?: Partial<SourceControlResourceDecorations>
    ): SourceControlResourceState {
        return {
            resourceUri: uri,
            decorations: decorations as SourceControlResourceDecorations,
        };
    },

    /**
     * Reset all mock state
     */
    _reset(): void {
        registeredSourceControls.forEach((sc) => sc.dispose());
        registeredSourceControls.clear();
        globalInputBox.value = '';
        globalInputBox.placeholder = '';
        globalInputBox.enabled = true;
        globalInputBox.visible = true;
    },
};
