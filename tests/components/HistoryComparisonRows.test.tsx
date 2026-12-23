// @vitest-environment jsdom

import {ThemeProvider} from '@gravity-ui/uikit';
import React, {act} from 'react';
import {type Root, createRoot} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {QueriesHistory} from '../../src/modules/QueriesHistory';
import type {QueryHistoryRow} from '../../src/types/history';
import type {LazyListProps} from '../../src/types/lazyListProps';
import type {QueryListComparisonConfig} from '../../src/types/queryList';

vi.mock('../../src/components/MonacoEditor', () => ({
    MonacoEditor: ({value}: {value?: string}) => <pre>{value}</pre>,
    MonacoLanguage: {YQL: 'yql'},
}));

vi.mock('../../src/components/LazyList', () => ({
    LazyList: ({items, renderItem, onItemClick}: LazyListProps<QueryHistoryRow>) => (
        <>
            {items.map((item, index) => (
                <div key={item.id} onClick={() => onItemClick?.(item, index)}>
                    {renderItem(item, index === 0, index)}
                </div>
            ))}
        </>
    ),
}));

const items: QueryHistoryRow[] = [
    {id: 'sales', title: 'Sales', height: 64, href: '/sales', status: 'completed'},
    {id: 'costs', title: 'Costs', height: 64, href: '/costs', status: 'completed'},
];

describe.each([
    {name: 'history', fullSearch: false},
    {name: 'full-text search', fullSearch: true},
])('comparison in $name', ({fullSearch}) => {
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

    const renderHistory = async (comparison?: QueryListComparisonConfig<QueryHistoryRow>) => {
        const onListItemClick = vi.fn();

        await act(async () => {
            root.render(
                <ThemeProvider>
                    <QueriesHistory
                        items={items}
                        search={{value: 'select', fullSearch, onUpdate: vi.fn()}}
                        comparison={comparison}
                        getRowActions={() => [{text: 'Compare', onClick: vi.fn()}]}
                        onListItemClick={onListItemClick}
                    />
                </ThemeProvider>,
            );
        });

        return onListItemClick;
    };

    it('shows row actions and links before selection starts', async () => {
        await renderHistory();

        expect(container.querySelector('a[href="/sales"]')).not.toBeNull();
        expect(container.querySelector('button[aria-label="More actions"]')).not.toBeNull();
    });

    it.each([
        {side: 'original', position: 'left'},
        {side: 'modified', position: 'right'},
    ] as const)('identifies the pinned $side row', async ({side, position}) => {
        await renderHistory({
            enabled: true,
            comparedRowIds: ['sales', 'costs'],
            pinned: {id: 'costs', side},
            onChange: vi.fn(),
            onCancel: vi.fn(),
            onCompare: vi.fn(),
        });

        const rows = container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
        expect(Array.from(rows, (row) => row.checked)).toStrictEqual([true, true]);
        expect(rows[0].getAttribute('aria-label')).toBe('Select Sales for comparison');
        expect(rows[1].getAttribute('aria-label')).toBe(`Costs pinned on the ${position}`);
        expect(container.textContent).toContain(`Pinned ${position}`);
    });

    it('toggles once per checkbox or label click without navigation', async () => {
        const onChange = vi.fn();
        const onListItemClick = await renderHistory({
            enabled: true,
            comparedRowIds: ['sales'],
            onChange,
            onCancel: vi.fn(),
            onCompare: vi.fn(),
        });

        expect(container.querySelector('a[href]')).toBeNull();
        expect(container.querySelector('button[aria-label="More actions"]')).toBeNull();
        const rows = container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
        act(() => rows[0].click());
        act(() => rows[1].labels?.[0].click());
        expect(onChange.mock.calls).toStrictEqual([
            [items[0], false],
            [items[1], true],
        ]);
        expect(onListItemClick).not.toHaveBeenCalled();
    });
});
