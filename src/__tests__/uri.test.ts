/**
 * Tests for Uri mock
 */

import { Uri } from '../uri';

describe('Uri', () => {
    describe('file()', () => {
        it('should create a file URI from a path', () => {
            const uri = Uri.file('/path/to/file.txt');
            expect(uri.scheme).toBe('file');
            expect(uri.path).toBe('/path/to/file.txt');
        });

        it('should handle Windows paths', () => {
            const uri = Uri.file('C:\\Users\\test\\file.txt');
            expect(uri.scheme).toBe('file');
            expect(uri.path).toBe('/C:/Users/test/file.txt');
        });
    });

    describe('parse()', () => {
        it('should parse a URI string', () => {
            const uri = Uri.parse('https://example.com/path?query=1#fragment');
            expect(uri.scheme).toBe('https');
            expect(uri.authority).toBe('example.com');
            expect(uri.path).toBe('/path');
            expect(uri.query).toBe('query=1');
            expect(uri.fragment).toBe('fragment');
        });

        it('should parse file URIs', () => {
            const uri = Uri.parse('file:///path/to/file.txt');
            expect(uri.scheme).toBe('file');
            expect(uri.path).toBe('/path/to/file.txt');
        });
    });

    describe('from()', () => {
        it('should create a URI from components', () => {
            const uri = Uri.from({
                scheme: 'custom',
                authority: 'host',
                path: '/path',
                query: 'key=value',
                fragment: 'section',
            });
            expect(uri.scheme).toBe('custom');
            expect(uri.authority).toBe('host');
            expect(uri.path).toBe('/path');
            expect(uri.query).toBe('key=value');
            expect(uri.fragment).toBe('section');
        });
    });

    describe('joinPath()', () => {
        it('should join path segments', () => {
            const base = Uri.file('/project');
            const joined = Uri.joinPath(base, 'src', 'file.ts');
            expect(joined.path).toBe('/project/src/file.ts');
        });
    });

    describe('with()', () => {
        it('should create a new URI with modified components', () => {
            const uri = Uri.file('/path/to/file.txt');
            const modified = uri.with({ path: '/new/path.txt' });
            expect(modified.path).toBe('/new/path.txt');
            expect(modified.scheme).toBe('file');
        });
    });

    describe('toString()', () => {
        it('should convert URI to string', () => {
            const uri = Uri.file('/path/to/file.txt');
            expect(uri.toString()).toContain('file://');
            expect(uri.toString()).toContain('/path/to/file.txt');
        });
    });

    describe('toJSON()', () => {
        it('should serialize to JSON', () => {
            const uri = Uri.file('/path/to/file.txt');
            const json = uri.toJSON();
            expect(json.scheme).toBe('file');
            expect(json.path).toBe('/path/to/file.txt');
        });
    });
});
