import { lm, LanguageModelToolResult } from '../lm';
import { testing } from '../index';

describe('lm mock', () => {
    afterEach(() => {
        testing.resetAllMocks();
    });

    test('register tool and invoke', async () => {
        const tool = {
            invoke: (options: any) =>
                Promise.resolve(new LanguageModelToolResult(['ok'])),
        } as any;

        const disp = lm.registerTool('t1', tool);
        const tools = lm._getTools();
        expect(tools.has('t1')).toBe(true);

        const res = await lm.invokeTool('t1', { input: {} } as any);
        expect(res).toBeDefined();

        disp.dispose();
        expect(lm._getTools().has('t1')).toBe(false);
    });

    test('add mock model and select', async () => {
        const model = lm._createMockModel('m1', 'v', 'f', ['r1']);
        lm._addMockModel(model);
        const selected = await lm.selectChatModels({ id: 'm1' });
        expect(selected.length).toBe(1);

        const count = await model.countTokens('abcd');
        expect(typeof count).toBe('number');
    });
});
