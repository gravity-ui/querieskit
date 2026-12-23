// @vitest-environment jsdom

import React, {act} from 'react';
import {type Root, createRoot} from 'react-dom/client';
import {Button, ThemeProvider, configure} from '@gravity-ui/uikit';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {QueryComparison} from '../../src/modules/QueryComparison';
import type {QueryComparisonProps} from '../../src/types/queryComparison';

vi.mock('../../src/components/MonacoDiffEditor', () => ({
    MonacoDiffEditor: ({readOnly}: {readOnly: boolean}) => <textarea readOnly={readOnly} />,
}));

const items = [{id: 'query', title: 'Query', original: 'SELECT 1;', modified: 'SELECT 2;'}];

describe('QueryComparison', () => {
    let container: HTMLDivElement;
    let root: Root;

    beforeEach(() => {
        globalThis.IS_REACT_ACT_ENVIRONMENT = true;
        configure({lang: 'en'});
        container = document.createElement('div');
        document.body.append(container);
        root = createRoot(container);
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
    });

    function render(props: Partial<QueryComparisonProps>) {
        act(() => {
            root.render(
                <ThemeProvider>
                    <QueryComparison items={[]} {...props} />
                </ThemeProvider>,
            );
        });
    }

    function button(name: string) {
        return Array.from(container.querySelectorAll('button')).find(
            (element) => (element.getAttribute('aria-label') || element.textContent) === name,
        );
    }

    it('keeps all actions visible and disabled without callbacks by default', () => {
        render({readOnly: true});
        expect(button('Reset changes')?.disabled).toBe(true);
        expect(button('Save changes')?.disabled).toBe(true);
        expect(button('Create Query')?.disabled).toBe(true);
    });

    it('hides actions independently of editing and the mode switch', () => {
        render({items, onBlockChange: vi.fn(), actions: false});
        expect(button('Reset changes')).toBeUndefined();
        expect(button('Save changes')).toBeUndefined();
        expect(button('Create Query')).toBeUndefined();
        expect(container.querySelector('textarea')?.readOnly).toBe(false);
        expect(container.textContent).toContain('Split');
        expect(container.textContent).toContain('Unified');
    });

    it('allows creating a copy from a read-only comparison', () => {
        const onCreateQuery = vi.fn();
        render({items, readOnly: true, actions: {visibleActions: ['createQuery'], onCreateQuery}});
        expect(button('Reset changes')).toBeUndefined();
        expect(button('Save changes')).toBeUndefined();
        act(() => button('Create Query')?.click());
        expect(onCreateQuery).toHaveBeenCalledOnce();
    });

    it('shows loading before errors and only shows the empty state after loading', () => {
        render({loading: true, error: 'Failed'});
        expect(container.querySelector('[role="status"]')).toBeTruthy();
        expect(container.textContent).not.toContain('Failed');
        expect(container.textContent).not.toContain('No files to compare');

        render({loading: false, error: false});
        expect(container.querySelector('[role="status"]')).toBeNull();
        expect(container.textContent).toContain('No files to compare');
    });

    it('keeps version selection and the application retry control available on error', () => {
        const onChange = vi.fn();
        const retry = vi.fn();
        render({
            actions: false,
            versionSelection: {
                originalId: 'v1',
                modifiedId: 'v2',
                options: [
                    {id: 'v1', title: 'First'},
                    {id: 'v2', title: 'Second'},
                ],
                onChange,
            },
            error: <Button onClick={retry}>Retry</Button>,
        });
        expect(container.textContent).not.toContain('No files to compare');
        act(() => button('Swap versions')?.click());
        expect(onChange).toHaveBeenCalledExactlyOnceWith({originalId: 'v2', modifiedId: 'v1'});
        act(() => button('Retry')?.click());
        expect(retry).toHaveBeenCalledOnce();
    });

    it('preserves the mounted editor while refreshing and after a failed refresh', () => {
        render({items});
        const editor = container.querySelector('textarea');
        expect(editor).toBeTruthy();

        render({items, loading: true});
        expect(container.querySelector('[role="status"]')).toBeTruthy();
        expect(container.querySelector('textarea')).toBe(editor);

        render({items, error: 'Unable to refresh'});
        expect(container.textContent).toContain('Unable to refresh');
        expect(container.querySelector('textarea')).toBe(editor);
    });
});
