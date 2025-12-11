import { languages } from '../languages';
import { Uri } from '../uri';
import { Diagnostic } from '../position';
import { DiagnosticSeverity } from '../enums';
import { createMockTextDocument } from '../textDocument';
import { Range, Position } from '../position';

describe('languages mock', () => {
    test('diagnostic collection set/get and languages.getDiagnostics', () => {
        const col = languages.createDiagnosticCollection('testcol');
        const uri = Uri.parse('file:///a');
        const diag = new Diagnostic(
            new Range(new Position(0, 0), new Position(0, 1)),
            'msg',
            DiagnosticSeverity.Warning
        );

        col.set(uri, [diag]);

        const got = col.get(uri);
        expect(got).toBeDefined();
        expect(got).toHaveLength(1);
        expect(got![0].message).toBe('msg');

        // languages.getDiagnostics(resource)
        const fromLang = languages.getDiagnostics(uri) as readonly Diagnostic[];
        expect(fromLang).toHaveLength(1);

        // languages.getDiagnostics() without resource returns entries
        const all = languages.getDiagnostics() as [Uri, readonly Diagnostic[]][];
        expect(Array.isArray(all)).toBe(true);
        const entry = all.find(([u]) => u.toString() === uri.toString());
        expect(entry).toBeDefined();

        // cleanup
        col.clear();
    });

    test('register/unregister provider and _getProviders', () => {
        const provider = { provideHover: () => null } as any;
        const disp = languages.registerHoverProvider('plaintext', provider);

        const providers = languages._getProviders('hover');
        expect(providers).toContain(provider);

        disp.dispose();
        const after = languages._getProviders('hover');
        expect(after).not.toContain(provider);
    });

    test('language ids and matching', async () => {
        const langs = await languages.getLanguages();
        expect(langs).toContain('plaintext');

        languages._addLanguageId('xlang');
        const langs2 = await languages.getLanguages();
        expect(langs2).toContain('xlang');

        const doc = createMockTextDocument('', { languageId: 'plaintext' });
        await languages.setTextDocumentLanguage(doc as any, 'xlang');
        expect(doc.languageId).toBe('xlang');

        const score = languages.match('xlang', doc as any);
        expect(score).toBeGreaterThan(0);
    });

    test('language status item and diagnostics change event', () => {
        const item = languages.createLanguageStatusItem('my-id', {});
        expect(item.id).toBe('my-id');
        expect(typeof item.dispose).toBe('function');

        const uri = Uri.parse('file:///diag');
        let fired = false;
        const disp = languages.onDidChangeDiagnostics((e) => {
            fired = true;
            expect(e.uris[0].toString()).toBe(uri.toString());
        });

        languages._fireDiagnosticsChanged([uri]);
        expect(fired).toBe(true);
        disp.dispose();
    });
});
