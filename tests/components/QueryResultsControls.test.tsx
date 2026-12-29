// @vitest-environment jsdom
import React, {act} from 'react';
import {type Root, createRoot} from 'react-dom/client';
import {ThemeProvider, configure} from '@gravity-ui/uikit';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {QueryResults} from '../../src/modules/QueryResults';
import type {QueryResultsProps} from '../../src/types/queryResults';

type Row = {first: string; second: string};
const columns: QueryResultsProps<Row>['columns'] = [
    {name: 'first', type: ['DataType', 'Utf8']},
    {name: 'second', type: ['DataType', 'Utf8']},
];

describe('QueryResults controls', () => {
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
        vi.unstubAllGlobals();
    });
    function render(props: Partial<QueryResultsProps<Row>> = {}) {
        act(() =>
            root.render(
                <ThemeProvider>
                    <QueryResults
                        columns={columns}
                        rows={[{first: 'alpha', second: 'beta'}]}
                        displayIndices={false}
                        stickyHead={false}
                        {...props}
                    />
                </ThemeProvider>,
            ),
        );
    }
    const button = (label: string) =>
        Array.from(document.querySelectorAll('button')).find(
            (node) => node.getAttribute('aria-label') === label || node.textContent === label,
        );
    it('preserves selected order, ignores missing IDs and keeps the full schema', () => {
        const onChange = vi.fn();
        const columnVisibility = {value: ['second', 'missing', 'first', 'second'], onChange};
        render({columnVisibility});
        expect(container.querySelector('thead')?.textContent).toBe('secondfirst');
        expect(onChange).not.toHaveBeenCalled();
        render({columnVisibility, view: 'schema'});
        expect(container.textContent).toContain('first');
        expect(container.textContent).toContain('second');
        expect(button('Configure visible fields')).toBeUndefined();
        expect(onChange).not.toHaveBeenCalled();
    });
    it('distinguishes an empty selection from all current columns', () => {
        const onChange = vi.fn();
        render({columnVisibility: {value: [], onChange}});
        expect(container.textContent).not.toContain('alpha');
        expect(container.textContent).not.toContain('beta');
        render({columns: columns.slice(0, 1), columnVisibility: {onChange}});
        expect(container.textContent).toContain('alpha');
        render({columnVisibility: {onChange}});
        expect(container.textContent).toContain('beta');
        render({columns: columns.slice(0, 1), columnVisibility: {value: ['second'], onChange}});
        expect(container.textContent).not.toContain('alpha');
        render({columnVisibility: {value: ['second'], onChange}});
        expect(container.textContent).toContain('beta');
        expect(onChange).not.toHaveBeenCalled();
    });
    it('loads only on demand, blocks while loading and retains rows and custom actions', () => {
        const onLoadMore = vi.fn();
        const pagination = {hasMore: true, onLoadMore, buttonLabel: 'Next page'};
        render({pagination, totalRows: 100, actions: <span>Download</span>});
        act(() => button('Next page')!.click());
        expect(onLoadMore).toHaveBeenCalledTimes(1);
        render({pagination: {...pagination, loading: true}});
        expect(button('Next page')?.disabled).toBe(true);
        act(() => button('Next page')!.click());
        expect(onLoadMore).toHaveBeenCalledTimes(1);
        expect(container.textContent).toContain('alpha');
        render({pagination: {...pagination, hasMore: false}, totalRows: 100});
        expect(button('Next page')).toBeUndefined();
        render({pagination, view: 'schema'});
        expect(button('Next page')).toBeUndefined();
    });
    it('can hide the button count while retaining the live draft count', () => {
        const columnVisibility = {onChange: vi.fn(), buttonLabel: 'Choose columns'};
        render({columnVisibility});
        expect(button('Choose columns')?.textContent).toContain('(2)');

        render({columnVisibility: {...columnVisibility, showSelectedCount: false}});
        const trigger = button('Choose columns');
        expect(trigger?.textContent).not.toContain('(2)');
        act(() => trigger?.click());
        expect(document.body.textContent).toContain('Selected 2');
        act(() =>
            document.querySelector<HTMLElement>('[role="checkbox"][aria-label="first"]')?.click(),
        );
        expect(document.body.textContent).toContain('Selected 1');
    });

    it('applies visibility only after explicit Apply', () => {
        const onChange = vi.fn();
        render({columnVisibility: {onChange, buttonLabel: 'Choose columns'}});
        act(() => button('Choose columns')!.click());
        const checkbox = document.querySelector<HTMLElement>(
            '[role="checkbox"][aria-label="first"]',
        );
        expect(checkbox).not.toBeNull();
        act(() => checkbox!.click());
        expect(onChange).not.toHaveBeenCalled();
        act(() => button('Apply')!.click());
        expect(onChange).toHaveBeenCalledWith(['second']);
    });
    it('treats a legacy cursor with page metadata as load more only', () => {
        const pagination = {page: 3, pageSize: 20, hasMore: true, onLoadMore: vi.fn()};
        render({pagination, displayIndices: true, totalRows: 100});
        expect(container.querySelector('tbody td')?.textContent).toBe('0');
        expect(container.querySelector('input[placeholder="Page #"]')).toBeNull();
        act(() => button('Load more')?.click());
        expect(pagination.onLoadMore).toHaveBeenCalledOnce();
    });

    it('distinguishes an unknown total from a fully loaded result', () => {
        render();
        expect(container.textContent).toContain('1 row');
        expect(container.textContent).not.toContain('1 of 1');
        const pagination = {mode: 'load-more' as const, hasMore: true, onLoadMore: vi.fn()};
        render({pagination});
        expect(container.textContent).toContain('Loaded 1 row');
        render({pagination, totalRows: 100});
        expect(container.textContent).toContain('1 of 100 rows');
    });

    it('counts source rows on a partial last page in both orientations', () => {
        const pagination = {mode: 'pages' as const, page: 3, pageSize: 10, onChange: vi.fn()};
        const rows = [
            {first: 'alpha', second: 'beta'},
            {first: 'gamma', second: 'delta'},
        ];
        render({rows, pagination, totalRows: 22});
        expect(container.textContent).toContain('21–22 of 22 rows');
        render({rows, pagination, totalRows: 22, transposed: true, startIndex: 300});
        expect(container.textContent).toContain('21–22 of 22 rows');
    });

    it('requests a source page without changing supplied rows or labels', () => {
        const onChange = vi.fn();
        const pagination = {mode: 'pages' as const, page: 2, pageSize: 10, onChange};
        const props = {pagination, totalRows: 35, displayIndices: true};
        render(props);
        expect(container.querySelector('tbody tr')?.textContent).toContain('10');
        act(() => button('3')!.click());
        expect(onChange).toHaveBeenCalledWith(3, 10);
        expect(container.textContent).toContain('alpha');
        render({...props, transposed: true});
        expect(container.querySelector('thead')?.textContent).toContain('10');
        render({...props, transposed: true, startIndex: 101});
        expect(container.querySelector('thead')?.textContent).toContain('101');
        render({...props, pagination: {...pagination, loading: true}});
        expect(container.textContent).toContain('alpha');
        expect(button('3')).toBeUndefined();
        render({...props, view: 'schema'});
        expect(button('3')).toBeUndefined();
    });

    it('requests formatter updates and keeps application settings controlled', () => {
        const onChange = vi.fn();
        vi.stubGlobal(
            'ResizeObserver',
            class {
                public observe() {}
                public unobserve() {}
                public disconnect() {}
            },
        );
        const props: Partial<QueryResultsProps<Row>> = {
            formatterSettings: {numberFormat: {precision: 2}, maxListSize: 8},
            formatterControls: {onChange, groups: ['numbers']},
        };
        render(props);
        act(() => button('Result formatting')!.click());
        expect(document.body.textContent).not.toContain('Copy formatted values');
        const grouping = Array.from(document.querySelectorAll('label')).find(
            (label) => label.textContent === 'Group digits',
        );
        act(() => grouping!.click());
        expect(onChange).toHaveBeenCalledWith({
            numberFormat: {precision: 2, useGrouping: true},
            maxListSize: 8,
        });
        render({...props, view: 'schema'});
        expect(button('Result formatting')).toBeUndefined();
    });
});
