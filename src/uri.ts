/**
 * Uri - Mock implementation of VS Code Uri
 */

import * as path from 'path';

export class Uri {
    private constructor(
        public readonly scheme: string,
        public readonly authority: string,
        public readonly path: string,
        public readonly query: string,
        public readonly fragment: string
    ) {}

    static parse(value: string, strict?: boolean): Uri {
        // Simple URI parsing
        const match = value.match(
            /^([a-zA-Z][a-zA-Z0-9+.-]*):(?:\/\/([^/?#]*))?([^?#]*)(?:\?([^#]*))?(?:#(.*))?$/
        );

        if (match) {
            return new Uri(
                match[1] || '',
                match[2] || '',
                match[3] || '',
                match[4] || '',
                match[5] || ''
            );
        }

        if (strict) {
            throw new Error(`Invalid URI: ${value}`);
        }

        // Assume it's a file path
        return Uri.file(value);
    }

    static file(filePath: string): Uri {
        // Normalize the path
        let normalizedPath = filePath.replace(/\\/g, '/');

        // Ensure absolute path starts with /
        if (normalizedPath[0] !== '/') {
            normalizedPath = '/' + normalizedPath;
        }

        return new Uri('file', '', normalizedPath, '', '');
    }

    static from(components: {
        scheme: string;
        authority?: string;
        path?: string;
        query?: string;
        fragment?: string;
    }): Uri {
        return new Uri(
            components.scheme,
            components.authority || '',
            components.path || '',
            components.query || '',
            components.fragment || ''
        );
    }

    static joinPath(base: Uri, ...pathSegments: string[]): Uri {
        const joinedPath = path.posix.join(base.path, ...pathSegments);
        return base.with({ path: joinedPath });
    }

    get fsPath(): string {
        // Convert URI path to file system path
        let fsPath = this.path;

        // On Windows, remove leading slash if followed by drive letter
        if (process.platform === 'win32' && fsPath.match(/^\/[a-zA-Z]:/)) {
            fsPath = fsPath.slice(1);
        }

        // Convert forward slashes to backslashes on Windows
        if (process.platform === 'win32') {
            fsPath = fsPath.replace(/\//g, '\\');
        }

        return fsPath;
    }

    with(change: {
        scheme?: string;
        authority?: string;
        path?: string;
        query?: string;
        fragment?: string;
    }): Uri {
        return new Uri(
            change.scheme ?? this.scheme,
            change.authority ?? this.authority,
            change.path ?? this.path,
            change.query ?? this.query,
            change.fragment ?? this.fragment
        );
    }

    toString(skipEncoding?: boolean): string {
        let result = '';

        if (this.scheme) {
            result += this.scheme + ':';
        }

        if (this.authority || this.scheme === 'file') {
            result += '//';
            if (this.authority) {
                result += this.authority;
            }
        }

        result += skipEncoding ? this.path : encodeURI(this.path);

        if (this.query) {
            result +=
                '?' + (skipEncoding ? this.query : encodeURIComponent(this.query));
        }

        if (this.fragment) {
            result +=
                '#' +
                (skipEncoding ? this.fragment : encodeURIComponent(this.fragment));
        }

        return result;
    }

    toJSON(): any {
        return {
            $mid: 1,
            scheme: this.scheme,
            authority: this.authority,
            path: this.path,
            query: this.query,
            fragment: this.fragment,
            fsPath: this.fsPath,
            external: this.toString(),
        };
    }
}
