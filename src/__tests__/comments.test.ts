import { comments } from '../comments';
import { testing } from '../index';
import { Uri } from '../uri';

describe('comments mock', () => {
    afterEach(() => {
        testing.resetAllMocks();
    });

    test('create controller and comment thread', () => {
        const ctrl = comments.createCommentController('c1', 'label');
        expect(ctrl.id).toBe('c1');

        const comment = comments._createMockComment('body', 'author');
        const thread = ctrl.createCommentThread(
            Uri.file('/f'),
            { start: 0, end: 1, isEmpty: false, with: (c: any) => c } as any,
            [comment]
        );
        expect(thread.comments.length).toBe(1);

        thread.dispose();
        expect(comments._getController('c1')).toBeDefined();
    });
});
