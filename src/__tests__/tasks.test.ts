import { tasks, Task } from '../tasks';
import { testing } from '../index';

describe('tasks mock', () => {
    afterEach(() => {
        testing.resetAllMocks();
    });

    test('register provider and fetch tasks', async () => {
        const provider = {
            provideTasks: () => [new Task({ type: 't' }, 1 as any, 'n', 's')],
            resolveTask: (t: any) => t,
        };

        const disp = tasks.registerTaskProvider('t', provider as any);
        const fetched = await tasks.fetchTasks({ type: 't' });
        expect(fetched.length).toBeGreaterThan(0);

        const providers = tasks._getProviders('t');
        expect(providers).toContain(provider);

        disp.dispose();
        const after = tasks._getProviders('t');
        expect(after).not.toContain(provider);
    });

    test('execute task and simulate end', async () => {
        const task = new Task({ type: 'x' }, 1 as any, 'tt', 'src');
        const exec = await tasks.executeTask(task);
        expect(tasks.taskExecutions).toContainEqual(exec);

        tasks._simulateTaskEnd(exec);
        expect(tasks.taskExecutions).not.toContainEqual(exec);
    });
});
