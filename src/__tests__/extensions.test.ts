import { extensions, MockExtensionContext, MockExtension } from '../extensions';
import { Uri } from '../uri';

describe('extensions mock', () => {
    test('register and get extension', async () => {
        const id = 'ext.test';
        const ext = extensions._registerExtension(
            id,
            Uri.file('/ext/test'),
            { name: id },
            { foo: 'bar' }
        );

        const found = extensions.getExtension(id);
        expect(found).toBeDefined();
        expect(found!.id).toBe(id);

        const all = extensions.all.map((e) => e.id);
        expect(all).toContain(id);

        // activation
        const exports = await found!.activate();
        expect((found as MockExtension<any>).isActive).toBe(true);
        expect(exports).toEqual({ foo: 'bar' });
    });

    test('unregister and reset', () => {
        const id = 'ext.to.remove';
        extensions._registerExtension(id);
        expect(extensions._getCount()).toBeGreaterThan(0);

        const removed = extensions._unregisterExtension(id);
        expect(removed).toBe(true);

        extensions._reset();
        expect(extensions._getCount()).toBe(0);
    });

    test('MockExtensionContext storage and secrets', async () => {
        const ctx = new MockExtensionContext({ extensionId: 'ctx.ext' });

        await ctx.workspaceState.update('k', 'v');
        expect(ctx.workspaceState.get('k')).toBe('v');

        await ctx.secrets.store('s', 'secret');
        expect(await ctx.secrets.get('s')).toBe('secret');

        ctx._reset();
        expect(ctx.workspaceState.get('k')).toBeUndefined();
    });
});
