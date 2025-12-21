import { notebooks } from '../notebooks';
import { testing } from '../index';
import { Uri } from '../uri';
import { NotebookCellData, NotebookCellKind } from '../notebooks';

describe('notebooks mock', () => {
    afterEach(() => {
        testing.resetAllMocks();
    });

    test('create controller and dispose', () => {
        const controller = notebooks.createNotebookController('c1', 'nt', 'label');
        expect(controller.id).toBe('c1');

        const found = notebooks._getController('c1');
        expect(found).toBeDefined();

        controller.dispose();
        expect(notebooks._getController('c1')).toBeUndefined();
    });

    test('create mock notebook document and cell execution', async () => {
        const uri = Uri.file('/notebook/1');
        const doc = notebooks._createMockNotebookDocument(uri, 'nt', [
            new NotebookCellData(NotebookCellKind.Code, 'a=1', 'javascript'),
        ]);
        expect(doc.cellCount).toBe(1);

        const controller = notebooks.createNotebookController('c2', 'nt', 'label');
        const cell = doc.cellAt(0);
        const exec = controller.createNotebookCellExecution(cell);
        await exec.replaceOutput([], cell);
        await exec.appendOutput([], cell);
        await exec.clearOutput(cell);
    });
});
