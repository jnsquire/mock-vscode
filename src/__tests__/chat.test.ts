import { chat } from '../chat';
import { CancellationTokenNone } from '../events';
import { testing } from '../index';

describe('chat mock', () => {
    afterEach(() => {
        testing.resetAllMocks();
    });

    test('create participant and response stream', () => {
        const participant = chat.createChatParticipant(
            'p1',
            (req, ctx, response, token) => {
                response.markdown('hello');
                response.button({ title: 'run', command: 'do' });
                return {} as any;
            }
        );

        expect(chat._getParticipant('p1')).toBeDefined();

        const stream = chat._createMockResponseStream();
        const req = chat._createMockRequest('hi');
        // call handler directly
        participant.requestHandler(req, { history: [] }, stream, CancellationTokenNone);

        expect(stream.parts.length).toBeGreaterThanOrEqual(2);
        const md = stream.parts.find(
            (p) => (p as any).value && (p as any).value.value === 'hello'
        );
        expect(md).toBeDefined();
    });
});
