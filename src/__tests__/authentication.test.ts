import { authentication } from '../authentication';
import { testing } from '../index';

describe('authentication mock', () => {
    afterEach(() => {
        testing.resetAllMocks();
    });

    test('set mock sessions and getAccounts/getSession', async () => {
        const s = authentication._createMockSession('sid', 'token', 'acct', 'Account', [
            'a',
            'b',
        ]);
        authentication._setMockSessions('prov', [s]);

        const accounts = await authentication.getAccounts('prov');
        expect(accounts.length).toBe(1);
        expect(accounts[0].id).toBe('acct');

        const sess = await authentication.getSession('prov', ['a']);
        expect(sess).toBeDefined();
        expect(sess!.id).toBe('sid');
    });

    test('register provider and fire sessions changed event', () => {
        const provider = {
            onDidChangeSessions: (listener: any) => ({ dispose() {} }),
            getSessions: () => Promise.resolve([]),
            createSession: () =>
                Promise.resolve(
                    authentication._createMockSession('s2', 't', 'a2', 'A', [])
                ),
            removeSession: () => Promise.resolve(),
        } as any;

        const disp = authentication.registerAuthenticationProvider('p1', 'P', provider);
        expect(authentication._getRegisteredProviders().has('p1')).toBe(true);

        let fired = false;
        authentication.onDidChangeSessions(() => {
            fired = true;
        });
        authentication._fireSessionsChanged({ id: 'p1', label: 'P' });
        expect(fired).toBe(true);

        disp.dispose();
    });
});
