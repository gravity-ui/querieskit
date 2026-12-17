// @vitest-environment jsdom
import React, {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {CheckboxGroupField} from '../../src/components/CheckboxGroupField';
import {SimpleForm} from '../../src/components/SimpleForm';

const items = [
    {id: 'running', title: 'Running'},
    {id: 'completed', title: 'Completed'},
];

describe('CheckboxGroupField', () => {
    let container: HTMLDivElement;
    let root: Root;

    beforeEach(() => {
        globalThis.IS_REACT_ACT_ENVIRONMENT = true;
        container = document.createElement('div');
        document.body.append(container);
        root = createRoot(container);
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
    });

    it('uses the available items for the mixed state and returns their ids in display order', () => {
        const onChange = vi.fn();
        act(() =>
            root.render(
                <CheckboxGroupField
                    items={items}
                    showSelectAll
                    value={['completed', 'removed']}
                    onChange={onChange}
                />,
            ),
        );
        const all = container.querySelector('input')!;
        expect(all.indeterminate).toBe(true);
        act(() => all.click());
        expect(onChange).toHaveBeenCalledExactlyOnceWith(['running', 'completed']);
    });

    it('disables select all for an empty list', () => {
        act(() =>
            root.render(
                <CheckboxGroupField items={[]} showSelectAll value={[]} onChange={vi.fn()} />,
            ),
        );
        const all = container.querySelector('input')!;
        expect(all.disabled).toBe(true);
        expect(all.checked).toBe(false);
    });

    it('keeps individual checkboxes as the SimpleForm default', () => {
        const onValuesChange = vi.fn();
        act(() =>
            root.render(
                <SimpleForm
                    fields={[{type: 'checkboxGroup', id: 'statuses', items}]}
                    onValuesChange={onValuesChange}
                />,
            ),
        );
        const controls = container.querySelectorAll('input');
        expect(controls).toHaveLength(2);
        act(() => controls[0].click());
        expect(onValuesChange).toHaveBeenCalledExactlyOnceWith({statuses: ['running']});
    });
});
