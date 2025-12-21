import { scm } from '../scm';
import { testing } from '../index';
import { Uri } from '../uri';

describe('scm mock', () => {
    afterEach(() => {
        testing.resetAllMocks();
    });

    test('create source control and resource group', () => {
        const sc = scm.createSourceControl('s1', 'label', Uri.file('/repo'));
        expect(sc.id).toBe('s1');

        const group = sc.createResourceGroup('g1', 'group');
        expect(group.id).toBe('g1');

        const mockState = scm._createMockResourceState(Uri.file('/repo/file.txt'));
        group.resourceStates.push(mockState);
        expect(group.resourceStates.length).toBeGreaterThan(0);

        group.dispose();
        expect(scm._getSourceControl('s1')).toBeDefined();
    });

    test('global input box and reset', () => {
        scm._setInputBoxValue('hello');
        expect(scm.inputBox.value).toBe('hello');
        scm._reset();
        expect(scm.inputBox.value).toBe('');
    });
});
