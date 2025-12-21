import { l10n } from '../l10n';
import { testing } from '../index';
import { Uri } from '../uri';

describe('l10n mock', () => {
    afterEach(() => {
        testing.resetAllMocks();
    });

    test('bundle translation and placeholders', () => {
        const bundle = l10n._createMockBundle({
            hi: 'Hola',
            g: 'Hello {0} and {name}',
        });
        l10n._setBundle(bundle);
        l10n._setUri(Uri.file('/loc'));

        expect(l10n.bundle).toBeDefined();
        expect(l10n.t('hi')).toBe('Hola');
        expect(l10n.t({ message: 'g', args: ['X', { name: 'Y' }] } as any)).toContain(
            'Hello'
        );

        // positional
        expect(l10n.t('g', 'A', { name: 'B' })).toContain('Hello');
    });
});
