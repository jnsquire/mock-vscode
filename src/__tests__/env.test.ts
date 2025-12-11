import { env } from '../env';
import { Uri } from '../uri';
import { LogLevel, UIKind } from '../enums';

describe('env mock', () => {
    test('clipboard read/write', async () => {
        await env.clipboard.writeText('hello');
        const text = await env.clipboard.readText();
        expect(text).toBe('hello');
        // test test affordance
        expect(env._getClipboard()._getContent()).toBe('hello');
        env._reset();
        expect(env._getClipboard()._getContent()).toBe('');
    });

    test('properties and events', () => {
        env._setAppName('MyApp');
        expect(env.appName).toBe('MyApp');

        let telemetryFired = false;
        env.onDidChangeTelemetryEnabled((v) => {
            telemetryFired = true;
            expect(v).toBe(false);
        });
        env._setTelemetryEnabled(false);
        expect(telemetryFired).toBe(true);

        let shellFired = false;
        env.onDidChangeShell((s) => {
            shellFired = true;
            expect(s).toBe('my-shell');
        });
        env._setShell('my-shell');
        expect(shellFired).toBe(true);

        env._setUIKind(UIKind.Web);
        expect(env.uiKind).toBe(UIKind.Web);

        env._setLogLevel(LogLevel.Debug);
        expect(env.logLevel).toBe(LogLevel.Debug);
    });
});
