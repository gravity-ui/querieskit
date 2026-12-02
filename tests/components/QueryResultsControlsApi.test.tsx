// @vitest-environment jsdom
import React, {act} from 'react';
import {type Root, createRoot} from 'react-dom/client';
import {ThemeProvider, configure} from '@gravity-ui/uikit';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {QueryResults} from '../../src/modules/QueryResults';
import {QueryResultsTable} from '../../src/components/QueryResultsTable';
import type {QueryResultSortOrder, QueryResultsProps} from '../../src/types/queryResults';

const copied = vi.hoisted(() => vi.fn());
vi.mock('@gravity-ui/uikit', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@gravity-ui/uikit')>();
    return {
        ...actual,
        ClipboardButton: ({text}: {text: string}) => (
            <button aria-label="Copy" onClick={() => copied(text)} />
        ),
    };
});

type Row = {id: string; first: unknown; second: string};
const columns: QueryResultsProps<Row>['columns'] = [
    {name: 'first', type: ['DataType', 'Utf8'], sortable: true},
    {name: 'second', type: ['DataType', 'Utf8'], sortable: true},
];
const rows: Row[] = [
    {id: 'a', first: 'zebra', second: 'alpha'},
    {id: 'b', first: 'apple', second: 'beta'},
];
const rowKey = (row: Row) => row.id;

describe.each(['table', 'results'] as const)('%s controlled result API', (surface) => {
    let container: HTMLDivElement;
    let root: Root;
    beforeEach(() => {
        globalThis.IS_REACT_ACT_ENVIRONMENT = true;
        configure({lang: 'en'});
        copied.mockClear();
        container = document.createElement('div');
        document.body.append(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
    });
    function render(props: Partial<QueryResultsProps<Row>> = {}) {
        const Component = surface === 'results' ? QueryResults<Row> : QueryResultsTable<Row>;
        act(() =>
            root.render(
                <ThemeProvider>
                    <Component
                        columns={columns}
                        rows={rows}
                        rowKey={rowKey}
                        stickyHead={false}
                        {...props}
                    />
                </ThemeProvider>,
            ),
        );
    }
    function header(name: string) {
        const result = Array.from(container.querySelectorAll('thead th')).find(
            (node) => node.textContent === name,
        );
        expect(result).toBeDefined();
        return result!;
    }
    function clickHeader(name: string, modifiers: MouseEventInit = {}) {
        act(() => {
            header(name).dispatchEvent(new MouseEvent('click', {bubbles: true, ...modifiers}));
        });
    }
    const bodyRows = () => Array.from(container.querySelectorAll('tbody tr'));
    const indexLabels = () => bodyRows().map((row) => row.children[0]?.textContent);
    const button = (label: string) =>
        Array.from(container.querySelectorAll('button')).find(
            (node) => node.getAttribute('aria-label') === label || node.textContent === label,
        );

    it('shows only accepted sort state and never rearranges externally supplied rows', () => {
        const onSort = vi.fn();
        render({sortOrder: [], onSort});
        const idleIcon = header('first').querySelector('.data-table__sort-icon')!.outerHTML;
        clickHeader('first');
        expect(onSort).toHaveBeenLastCalledWith([{columnId: 'first', order: 1}]);
        expect(header('first').querySelector('.data-table__sort-icon')!.outerHTML).toBe(idleIcon);
        render({sortOrder: [{columnId: 'first', order: 1}], onSort});
        const ascendingIcon = header('first').querySelector('.data-table__sort-icon')!.outerHTML;
        expect(ascendingIcon).not.toBe(idleIcon);
        expect(bodyRows()[0].textContent).toContain('zebra');
        expect(bodyRows()[1].textContent).toContain('apple');
        clickHeader('first');
        expect(onSort).toHaveBeenLastCalledWith([{columnId: 'first', order: -1}]);
        expect(header('first').querySelector('.data-table__sort-icon')!.outerHTML).toBe(
            ascendingIcon,
        );
        render({sortOrder: [{columnId: 'first', order: -1}], onSort});
        expect(header('first').querySelector('.data-table__sort-icon')!.outerHTML).not.toBe(
            ascendingIcon,
        );
        clickHeader('first');
        expect(onSort).toHaveBeenLastCalledWith([]);
        render({sortOrder: [], onSort});
        expect(header('first').querySelector('.data-table__sort-icon')!.outerHTML).toBe(idleIcon);
    });

    it.each(['ctrlKey', 'metaKey'] as const)(
        'preserves multicolumn priorities with %s',
        (modifier) => {
            const onSort = vi.fn();
            const first: QueryResultSortOrder = {columnId: 'first', order: 1};
            const second: QueryResultSortOrder = {columnId: 'second', order: 1};
            render({sortOrder: [first], onSort});
            clickHeader('second', {[modifier]: true});
            expect(onSort).toHaveBeenLastCalledWith([first, second]);
            render({sortOrder: [first, second], onSort});
            clickHeader('first', {[modifier]: true});
            expect(onSort).toHaveBeenLastCalledWith([{...first, order: -1}, second]);
            render({sortOrder: [{...first, order: -1}, second], onSort});
            clickHeader('first', {[modifier]: true});
            expect(onSort).toHaveBeenLastCalledWith([second]);
            render({sortOrder: [second], onSort});
            clickHeader('first', {[modifier]: true});
            expect(onSort).toHaveBeenLastCalledWith([second, first]);
            render({sortOrder: [second, first], onSort});
            clickHeader('first');
            expect(onSort).toHaveBeenLastCalledWith([{...first, order: -1}]);
        },
    );

    it('shows controlled sort indicators without a change callback', () => {
        render({sortOrder: [{columnId: 'first', order: -1}]});
        const icon = header('first').querySelector('.data-table__sort-icon');
        expect(icon).not.toBeNull();
        expect(icon?.classList.contains('data-table__sort-icon_shadow')).toBe(false);
        const before = icon?.outerHTML;
        clickHeader('first');
        expect(header('first').querySelector('.data-table__sort-icon')?.outerHTML).toBe(before);
    });

    it('preserves explicit priorities for numeric-looking column names', () => {
        const onSort = vi.fn();
        const numericColumns = [
            {...columns[0], name: '10'},
            {...columns[1], name: '2'},
        ];
        const numericRows = rows.map((row) => ({...row, '10': row.first, '2': row.second}));
        const sortOrder: QueryResultSortOrder[] = [
            {columnId: '10', order: 1},
            {columnId: '2', order: 1},
        ];
        render({columns: numericColumns, rows: numericRows, sortOrder, onSort});
        expect(
            header('10').querySelector('.data-table__sort-icon')?.getAttribute('data-index'),
        ).toBe('1');
        expect(
            header('2').querySelector('.data-table__sort-icon')?.getAttribute('data-index'),
        ).toBe('2');
        clickHeader('10', {ctrlKey: true});
        expect(onSort).toHaveBeenLastCalledWith([
            {columnId: '10', order: -1},
            {columnId: '2', order: 1},
        ]);
    });

    it('requires explicit column opt-in and does not retain an internal sort when omitted', () => {
        const onSort = vi.fn();
        render({
            columns: [
                {...columns[0], sortable: undefined},
                {...columns[1], sortable: false},
            ],
            onSort,
        });
        expect(container.querySelector('.data-table__sort-icon')).toBeNull();
        clickHeader('first');
        clickHeader('second');
        expect(onSort).not.toHaveBeenCalled();
        render({onSort});
        clickHeader('first');
        clickHeader('first');
        expect(onSort.mock.calls).toEqual([
            [[{columnId: 'first', order: 1}]],
            [[{columnId: 'first', order: 1}]],
        ]);
    });

    it('preserves controlled sort across empty results, a single row and schema changes', () => {
        const onSort = vi.fn();
        const sortOrder: QueryResultSortOrder[] = [{columnId: 'first', order: -1}];
        render({sortOrder, onSort});
        const icon = header('first').querySelector('.data-table__sort-icon')!.outerHTML;
        render({sortOrder, onSort, rows: []});
        render({sortOrder, onSort, rows: rows.slice(0, 1)});
        render({sortOrder, onSort, columns: columns.slice(1)});
        expect(onSort).not.toHaveBeenCalled();
        clickHeader('second', {ctrlKey: true});
        expect(onSort).toHaveBeenLastCalledWith([...sortOrder, {columnId: 'second', order: 1}]);
        render({sortOrder, onSort});
        expect(header('first').querySelector('.data-table__sort-icon')!.outerHTML).toBe(icon);
    });

    it('keeps visible numbering independent of row identity and input ordering', () => {
        render({startIndex: 41});
        expect(indexLabels()).toEqual(['41', '42']);
        const firstNode = bodyRows()[0];
        const visibleRowIndex = vi.fn((row: Row) => (row.id === 'a' ? '#901' : '#205'));
        render({rows: [...rows].reverse(), startIndex: 100, visibleRowIndex});
        expect(indexLabels()).toEqual(['#205', '#901']);
        expect(bodyRows()[1]).toBe(firstNode);
        expect(visibleRowIndex).toHaveBeenCalledWith(rows[1], 0);
        expect(visibleRowIndex).toHaveBeenCalledWith(rows[0], 1);
        render({startIndex: 2});
        expect(indexLabels()).toEqual(['2', '3']);
        expect(bodyRows()[0]).toBe(firstNode);
    });

    it('transposes original fields and labels source rows without enabling sorting', () => {
        const onSort = vi.fn();
        const sortOrder: QueryResultSortOrder[] = [{columnId: 'first', order: 1}];
        const settings = {transposed: true, startIndex: 31, sortOrder, onSort};
        render(settings);
        header('31');
        header('32');
        expect(bodyRows()).toHaveLength(2);
        expect(bodyRows()[0].textContent).toContain('first');
        expect(bodyRows()[0].textContent).toContain('zebra');
        expect(bodyRows()[0].textContent).toContain('apple');
        expect(bodyRows()[1].textContent).toContain('second');
        expect(container.querySelector('.data-table__sort-icon')).toBeNull();
        clickHeader('31');
        expect(onSort).not.toHaveBeenCalled();
        render({...settings, rows: [...rows, {id: 'c', first: 'pear', second: 'gamma'}]});
        header('33');
        expect(bodyRows()).toHaveLength(2);
        expect(bodyRows()[0].textContent).toContain('pear');
        render({...settings, visibleRowIndex: (row) => `source-${row.id}`});
        header('source-a');
        header('source-b');
        render({...settings, transposed: false});
        expect(header('first').querySelector('.data-table__sort-icon_shadow')).toBeNull();
        expect(onSort).not.toHaveBeenCalled();
    });

    it('preserves original cell context, effective type, copying and preview after transposition', async () => {
        const row = {id: 'source', first: {payload: ['value']}, second: 'unused'};
        const value = row.first.payload;
        const type = ['ListType', ['DataType', 'Utf8']] as const;
        const getCellValue = vi.fn(() => value);
        const getCellType = vi.fn(() => type);
        const getCellOptions = vi.fn(() => ({copyText: 'original clipboard'}));
        const onCellPreview = vi.fn();
        render({
            transposed: true,
            rows: [row],
            columns: columns.slice(0, 1),
            getCellValue,
            getCellType,
            getCellOptions,
            onCellPreview,
            maxInlineTextLength: 0,
        });
        expect(button('Copy')).toBeDefined();
        act(() => button('Copy')!.click());
        expect(copied).toHaveBeenCalledWith('original clipboard');
        expect(button('Preview')).toBeDefined();
        await act(async () => button('Preview')!.click());
        const original = {row, column: columns[0], index: 0};
        expect(getCellValue).toHaveBeenCalledWith({...original, value: row.first});
        expect(getCellType).toHaveBeenCalledWith({...original, value});
        expect(getCellOptions).toHaveBeenCalledWith({...original, value});
        expect(onCellPreview).toHaveBeenCalledWith({
            ...original,
            value,
            type,
            isIncomplete: false,
            tag: undefined,
        });
        expect(onCellPreview.mock.calls[0][0].row).toBe(row);
        expect(onCellPreview.mock.calls[0][0].column).toBe(columns[0]);
    });

    it('retains the input index for preview after external reordering and local expansion', async () => {
        const preview = vi.fn();
        const long = {id: 'long', first: 'one\ntwo\nthree\nfour\nfive\nsix', second: ''};
        render({transposed: true, rows: [rows[1], long], columns: columns.slice(0, 1)});
        expect(button('Show more')).toBeDefined();
        act(() => button('Show more')!.click());
        expect(button('Show less')).toBeDefined();
        render({
            transposed: true,
            rows: [rows[1], long],
            columns: columns.slice(0, 1),
            getCellOptions: ({row}) => ({isIncomplete: row.id === 'long'}),
            onCellPreview: preview,
        });
        await act(async () => button('Preview')!.click());
        expect(preview.mock.calls[0][0]).toMatchObject({row: long, column: columns[0], index: 1});
    });

    it('does not reuse another source row state when transposed columns reorder', () => {
        function StatefulCell({row}: {row: Row}) {
            const [initialId] = React.useState(row.id);
            return <span data-source-state>{`${row.id}:${initialId}`}</span>;
        }
        const column = {...columns[0], render: ({row}: {row: Row}) => <StatefulCell row={row} />};
        render({transposed: true, columns: [column]});
        const states = () =>
            Array.from(
                container.querySelectorAll('[data-source-state]'),
                (node) => node.textContent,
            );
        expect(states()).toEqual(['a:a', 'b:b']);
        render({transposed: true, columns: [column], rows: [...rows].reverse()});
        expect(states()).toEqual(['b:b', 'a:a']);
    });

    it('renders a loading indicator with no visible fields and indices disabled', () => {
        render({columns: [], rows: [], displayIndices: false, loading: true});
        expect(container.querySelector('.g-skeleton, .g-loader, .g-spin')).not.toBeNull();
        expect(container.textContent).not.toContain('__query_results_loading');
        expect(container.textContent).not.toContain('No data');
        expect(container.textContent).not.toContain('No columns selected');
    });

    it('calls custom column renderers with original context without the standard hooks', () => {
        const custom = vi.fn(
            ({row, index}: {row: Row; index: number}) => `custom-${row.id}-${index}`,
        );
        const column = {...columns[0], render: custom};
        const getCellValue = vi.fn();
        render({transposed: true, columns: [column], getCellValue});
        expect(container.textContent).toContain('custom-a-0');
        expect(container.textContent).toContain('custom-b-1');
        expect(custom).toHaveBeenCalledWith({row: rows[1], index: 1, column, value: rows[1].first});
        expect(getCellValue).not.toHaveBeenCalled();
    });

    it.each([false, true])(
        'prioritizes loading/error and source emptiness with transposed=%s',
        (transposed) => {
            render({transposed, columns: [], rows: []});
            expect(container.textContent).toContain('No data');
            expect(container.textContent).not.toContain('No columns selected');
            render({transposed, columns: []});
            expect(container.textContent).toContain('No columns selected');
            expect(container.textContent).not.toContain('No data');
            render({transposed, columns: [], rows: [], loading: true});
            expect(container.textContent).not.toContain('No data');
            expect(container.textContent).not.toContain('No columns selected');
            render({transposed, columns: [], loading: true});
            expect(container.textContent).not.toContain('No columns selected');
            render({transposed, columns: [], rows: [], errorContent: 'Request failed'});
            expect(container.textContent).toContain('Request failed');
            expect(container.textContent).not.toContain('No data');
            expect(container.textContent).not.toContain('No columns selected');
        },
    );

    if (surface === 'results') {
        const transposeButton = () =>
            container.querySelector<HTMLButtonElement>('button[aria-pressed]');

        it('offers the transpose control only with a callback in the result view', () => {
            render();
            expect(transposeButton()).toBeNull();
            render({transposed: true});
            expect(transposeButton()).toBeNull();
            const onTransposedChange = vi.fn();
            render({onTransposedChange});
            expect(transposeButton()).not.toBeNull();
            expect(transposeButton()?.getAttribute('aria-label')).toBeTruthy();
            render({onTransposedChange, view: 'schema'});
            expect(transposeButton()).toBeNull();
            expect(onTransposedChange).not.toHaveBeenCalled();
        });

        it('requests transpose changes without optimistically changing the controlled state', () => {
            const onTransposedChange = vi.fn();
            render({onTransposedChange});
            expect(transposeButton()?.getAttribute('aria-pressed')).toBe('false');
            act(() => transposeButton()?.click());
            expect(onTransposedChange).toHaveBeenLastCalledWith(true);
            expect(transposeButton()?.getAttribute('aria-pressed')).toBe('false');
            header('first');
            render({onTransposedChange, transposed: true});
            expect(transposeButton()?.getAttribute('aria-pressed')).toBe('true');
            header('0');
            act(() => transposeButton()?.click());
            expect(onTransposedChange).toHaveBeenLastCalledWith(false);
            expect(transposeButton()?.getAttribute('aria-pressed')).toBe('true');
            render({onTransposedChange, transposed: false});
            expect(transposeButton()?.getAttribute('aria-pressed')).toBe('false');
            header('first');
        });

        it.each<Partial<QueryResultsProps<Row>>>([
            {loading: true},
            {errorContent: 'Request failed'},
            {rows: []},
            {columns: []},
            {columnVisibility: {value: [], onChange: vi.fn()}},
        ])('disables the transpose control when transposition is unavailable: %j', (props) => {
            const onTransposedChange = vi.fn();
            render({...props, onTransposedChange});
            expect(transposeButton()?.disabled).toBe(true);
            act(() => transposeButton()?.click());
            expect(onTransposedChange).not.toHaveBeenCalled();
            render({onTransposedChange});
            expect(transposeButton()?.disabled).toBe(false);
        });

        it('keeps visibility, schema, counters and pagination in source coordinates', () => {
            const onChange = vi.fn();
            const onLoadMore = vi.fn();
            const settings = {
                transposed: true,
                totalRows: 100,
                columnVisibility: {value: ['second'], onChange, buttonLabel: 'Choose fields'},
                pagination: {hasMore: true, onLoadMore},
            };
            render(settings);
            expect(bodyRows()).toHaveLength(1);
            expect(bodyRows()[0].textContent).toContain('second');
            expect(bodyRows()[0].textContent).toContain('alpha');
            expect(container.textContent).toContain('2 of 100 rows');
            act(() => button('Load more')!.click());
            expect(onLoadMore).toHaveBeenCalledTimes(1);
            render({...settings, columnVisibility: {...settings.columnVisibility, value: []}});
            expect(container.textContent).toContain('No columns selected');
            expect(button('Choose fields')).toBeDefined();
            render({...settings, view: 'schema'});
            expect(container.textContent).toContain('first');
            expect(container.textContent).toContain('second');
            expect(container.textContent).not.toContain('zebra');
            expect(onChange).not.toHaveBeenCalled();
        });
    }
});
