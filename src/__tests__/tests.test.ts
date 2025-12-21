import { tests, TestRunProfileKind } from '../tests';
import { testing } from '../index';

describe('tests namespace mock', () => {
    beforeEach(() => {
        testing.resetAllMocks();
    });

    test('create controller, run and dispose', () => {
        const ctrl = tests.createTestController('t1', 'label');
        expect(ctrl.id).toBe('t1');

        const item = ctrl.createTestItem('i1', 'it');
        expect(item.id).toBe('i1');

        const run = ctrl.createTestRun(tests._createMockRequest());
        let disposed = false;
        run.onDidDispose(() => {
            disposed = true;
        });

        run.end();
        expect(disposed).toBe(true);
    });

    test('create run profile and dispose', () => {
        const ctrl = tests.createTestController('t2', 'label');
        const profile = ctrl.createRunProfile('p', TestRunProfileKind.Run, () => {});
        expect(profile.label).toBe('p');
        profile.dispose();
    });
});
