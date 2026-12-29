// @vitest-environment jsdom
import React, {act} from 'react';
import {type Root, createRoot} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {ThemeProvider, configure} from '@gravity-ui/uikit';
import {QueryResultsTable} from '../../src/components/QueryResultsTable';
import {QueryResults} from '../../src/modules/QueryResults';
import {NavigationPreview} from '../../src/modules/NavigationPreview';
import type {QueryResultsTableProps} from '../../src/types/queryResults';

const copied = vi.hoisted(() => vi.fn());
vi.mock('@gravity-ui/uikit', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@gravity-ui/uikit')>();
    return {
        ...actual,
        ClipboardButton: ({text, 'aria-label': label}: {text: string; 'aria-label': string}) => (
            <button aria-label={label} onClick={() => copied(text)}>
                Copy
            </button>
        ),
    };
});
type Row = {value: unknown};
const columns: QueryResultsTableProps<Row>['columns'] = [
    {name: 'value', type: ['DataType', 'Utf8']},
];
const initialRows = [{value: 'hello'}];
const incomplete = () => ({isIncomplete: true});
function deferred() {
    let resolve!: () => void;
    let reject!: (error: Error) => void;
    const promise = new Promise<void>((yes, no) => {
        resolve = yes;
        reject = no;
    });
    return {promise, resolve, reject};
}

describe.each(['table', 'results', 'navigation'] as const)('%s standard cells', (surface) => {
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
    const button = (name: string) =>
        Array.from(container.querySelectorAll('button')).find(
            (node) => (node.getAttribute('aria-label') ?? node.textContent) === name,
        );
    function render(props: Partial<QueryResultsTableProps<Row>> = {}) {
        const {
            columns: resolvedColumns = columns,
            rows = initialRows,
            loading,
            loaded,
            errorContent,
            emptyVariant: _emptyVariant,
            className,
            ...settings
        } = props;
        let content: React.ReactNode;
        if (surface === 'navigation') {
            content = (
                <NavigationPreview
                    data={{columns: resolvedColumns, rows, loading, loaded, errorContent}}
                    className={className}
                    view={{stickyHead: false, ...settings}}
                    hideToolbar
                />
            );
        } else if (surface === 'results') {
            content = <QueryResults columns={columns} rows={initialRows} {...props} />;
        } else {
            content = (
                <QueryResultsTable
                    columns={columns}
                    rows={initialRows}
                    stickyHead={false}
                    {...props}
                />
            );
        }
        act(() =>
            root.render(
                <React.StrictMode>
                    <ThemeProvider>{content}</ThemeProvider>
                </React.StrictMode>,
            ),
        );
    }
    async function click(name: string) {
        expect(button(name)).toBeDefined();
        await act(async () => {
            button(name)!.click();
        });
    }
    it('uses the extracted value throughout the standard pipeline and retains source identities', async () => {
        const value = Object.freeze(['nested value']);
        const row = Object.freeze({value: Object.freeze({payload: value})});
        const type = ['ListType', ['DataType', 'Utf8']] as const;
        const getCellValue = vi.fn<NonNullable<QueryResultsTableProps<Row>['getCellValue']>>(
            ({value: raw}) => (raw as {payload: unknown}).payload,
        );
        const getCellType = vi.fn<NonNullable<QueryResultsTableProps<Row>['getCellType']>>(
            () => type,
        );
        const getCellOptions = vi.fn<NonNullable<QueryResultsTableProps<Row>['getCellOptions']>>(
            () => ({}),
        );
        const onCellPreview = vi.fn();
        render({rows: [row], getCellValue, getCellType, getCellOptions, onCellPreview});
        expect(container.textContent).toContain('nested value');
        await click('Copy');
        expect(copied.mock.calls[0][0]).toContain('nested value');
        render({
            rows: [row],
            getCellValue,
            getCellType,
            getCellOptions,
            onCellPreview,
            maxInlineTextLength: 0,
        });
        await click('Preview');
        for (const [context] of getCellValue.mock.calls) {
            expect(context).toEqual({row, value: row.value, index: 0, column: columns[0]});
            expect(context.row).toBe(row);
            expect(context.value).toBe(row.value);
        }
        for (const callback of [getCellType, getCellOptions, onCellPreview]) {
            const context = callback.mock.calls.at(-1)?.[0];
            expect(context).toMatchObject({row, value, index: 0, column: columns[0]});
            expect(context.row).toBe(row);
            expect(context.value).toBe(value);
        }
        expect(row.value.payload).toBe(value);
    });
    it.each([null, undefined, ''])(
        'passes an extracted %j literally without a raw-value fallback',
        (value) => {
            const getCellOptions = vi.fn<
                NonNullable<QueryResultsTableProps<Row>['getCellOptions']>
            >(() => ({}));
            render({getCellValue: () => value, getCellOptions});
            expect(getCellOptions).toHaveBeenCalled();
            expect(getCellOptions.mock.calls.at(-1)?.[0].value).toBe(value);
            expect(container.textContent).not.toContain('hello');
        },
    );
    it('preserves explicit metadata and clipboard overrides for extracted wire envelopes', async () => {
        const value = {val: 'partial', inc: true};
        const onCellPreview = vi.fn();
        render({
            getCellValue: () => value,
            formatterSettings: {treatValAsData: true},
            getCellOptions: () => ({isIncomplete: false, tag: 'application/data', copyText: ''}),
            maxInlineTextLength: 0,
            onCellPreview,
        });
        await click('Copy');
        expect(copied).toHaveBeenCalledWith('');
        await click('Preview');
        expect(onCellPreview.mock.calls[0][0]).toMatchObject({
            value,
            isIncomplete: false,
            tag: 'application/data',
        });
    });
    it('isolates accessor errors, skips dependent callbacks and recovers', () => {
        const getCellType = vi.fn<NonNullable<QueryResultsTableProps<Row>['getCellType']>>(
            () => columns[0].type,
        );
        const getCellOptions = vi.fn<NonNullable<QueryResultsTableProps<Row>['getCellOptions']>>(
            () => ({}),
        );
        const onCellPreview = vi.fn();
        render({
            getCellValue: () => {
                throw Error('accessor failed');
            },
            getCellType,
            getCellOptions,
            onCellPreview,
        });
        expect(container.querySelector('[role="alert"]')?.textContent).toBe(
            'Unable to format value',
        );
        expect(getCellType).not.toHaveBeenCalled();
        expect(getCellOptions).not.toHaveBeenCalled();
        expect(button('Copy')).toBeUndefined();
        expect(button('Preview')).toBeUndefined();
        render({getCellValue: () => 'recovered', getCellType, getCellOptions, onCellPreview});
        expect(container.querySelector('[role="alert"]')).toBeNull();
        expect(container.textContent).toContain('recovered');
    });
    it('invalidates preview across accessor failure and recovery with an undefined value', async () => {
        const old = deferred();
        const next = deferred();
        const onCellPreview = vi
            .fn()
            .mockReturnValueOnce(old.promise)
            .mockReturnValueOnce(next.promise);
        const props: Partial<QueryResultsTableProps<Row>> = {
            columns: [{name: 'value', type: ['NullType']}],
            getCellValue: () => undefined,
            getCellOptions: incomplete,
            onCellPreview,
        };
        render(props);
        await click('Preview');
        render({
            ...props,
            getCellValue: () => {
                throw Error('failed');
            },
        });
        expect(button('Preview')).toBeUndefined();
        render(props);
        await click('Preview');
        await act(async () => old.reject(Error('stale')));
        expect(button('Preview')?.disabled).toBe(true);
        expect(button('Retry preview')).toBeUndefined();
        expect(container.querySelector('[role="alert"]')).toBeNull();
        await act(async () => next.resolve());
        expect(button('Preview')?.disabled).toBe(false);
    });
    it('keeps expansion and pending preview when the accessor allocates an object', async () => {
        const getCellValue = () => ({val: 'one\ntwo\nthree\nfour\nfive\nsix'});
        const props: Partial<QueryResultsTableProps<Row>> = {
            getCellValue,
            formatterSettings: {treatValAsData: true},
        };
        render(props);
        await click('Show more');
        expect(button('Show less')?.getAttribute('aria-expanded')).toBe('true');
        await click('Copy');
        expect(button('Show less')).toBeDefined();
        const pending = deferred();
        const onCellPreview = vi.fn(() => pending.promise);
        render({...props, getCellOptions: incomplete, onCellPreview});
        await click('Preview');
        expect(button('Preview')?.disabled).toBe(true);
        await click('Preview');
        expect(onCellPreview).toHaveBeenCalledTimes(1);
        await act(async () => pending.reject(Error('failed')));
        expect(button('Retry preview')).toBeDefined();
    });
    it('renders an immutable source update after preview and allows copying the loaded value', async () => {
        type Cell = {payload: string; incomplete: boolean};
        const initialCell = Object.freeze({payload: 'partial', incomplete: true});
        const initialRow = Object.freeze({value: initialCell});
        const props: Partial<QueryResultsTableProps<Row>> = {
            rows: [initialRow],
            getCellValue: ({row}) => (row.value as Cell).payload,
            getCellOptions: ({row}) => ({isIncomplete: (row.value as Cell).incomplete}),
            onCellPreview: async ({row}) => {
                expect(row).toBe(initialRow);
                await Promise.resolve();
                render({...props, rows: [{value: {payload: 'loaded value', incomplete: false}}]});
            },
        };
        render(props);
        expect(button('Copy')).toBeUndefined();
        await click('Preview');
        expect(container.textContent).toContain('loaded value');
        expect(button('Preview')).toBeUndefined();
        await click('Copy');
        expect(copied.mock.calls[0][0]).toContain('loaded value');
        expect(initialRow.value).toBe(initialCell);
        expect(initialCell.payload).toBe('partial');
    });
    it('uses the effective cell type for display, copy and preview without changing the column', async () => {
        const preview = vi.fn();
        const type = ['ListType', ['DataType', 'Utf8']] as const;
        render({
            rows: [{value: ['typed value']}],
            getCellType: () => type,
            maxInlineTextLength: 0,
            onCellPreview: preview,
        });
        await click('Copy');
        expect(copied.mock.calls[0][0]).toContain('typed value');
        await click('Preview');
        expect(preview.mock.calls[0][0]).toMatchObject({type, column: columns[0]});
        render({getCellType: () => undefined});
        expect(container.textContent).toContain('hello');
    });
    it('does not resolve a type for a custom renderer', () => {
        const getCellType = vi.fn();
        render({
            columns: [{...columns[0], render: () => 'custom cell'}],
            getCellType,
        });
        expect(container.textContent).toContain('custom cell');
        expect(getCellType).not.toHaveBeenCalled();
    });
    it('invalidates a pending preview when the effective cell type changes', async () => {
        const pending = deferred();
        const onCellPreview = vi.fn(() => pending.promise);
        render({getCellOptions: incomplete, onCellPreview});
        await click('Preview');
        render({
            getCellOptions: incomplete,
            onCellPreview,
            getCellType: () => ['DataType', 'String'],
        });
        await act(async () => pending.reject(new Error('stale preview')));
        expect(button('Retry preview')).toBeUndefined();
        expect(button('Preview')?.disabled).toBe(false);
    });
    it.each([5, 8, 9])(
        'collapses %i lines at threshold eight and preserves copy',
        async (lines) => {
            const value = Array.from({length: lines}, (_, i) => `line ${i}`).join('\n');
            const preview = vi.fn();
            render({
                rows: [{value}],
                maxVisibleLines: 5,
                collapseAfterLines: 8,
                onCellPreview: preview,
            });
            expect(Boolean(button('Show more'))).toBe(lines > 8);
            await click('Copy');
            const original = copied.mock.calls[0][0];
            expect(original).toContain('line 0');
            expect(original).toContain(`line ${lines - 1}`);
            if (lines > 8) {
                await click('Show more');
                expect(button('Show less')?.getAttribute('aria-expanded')).toBe('true');
                await click('Copy');
                expect(copied.mock.calls[1][0]).toBe(original);
                await click('Show less');
            }
            expect(preview).not.toHaveBeenCalled();
        },
    );
    it('lets custom content handle expansion while adjacent text still collapses', async () => {
        const value = '7\n12\n9';
        const openChart = vi.fn();
        render({
            rows: [{value}, {value: 'one\ntwo\nthree'}],
            formatterSettings: {copyMode: 'original'},
            maxVisibleLines: 1,
            getCellOptions: ({index}) => ({disableTextExpansion: index === 0}),
            renderCellContent: ({index}) =>
                index === 0 ? <button onClick={openChart}>Open chart</button> : undefined,
        });

        const chartRow = button('Open chart')?.closest('tr');
        expect(chartRow?.textContent).not.toContain('Show more');
        expect(chartRow?.querySelector('.qp-query-result-cell__content_collapsed')).toBeNull();
        await click('Open chart');
        expect(openChart).toHaveBeenCalledOnce();
        await click('Copy');
        expect(copied).toHaveBeenCalledWith(value);
        await click('Show more');
        expect(button('Show less')?.closest('tr')?.textContent).toContain('three');
    });
    it('resets local HTML expansion when text expansion is disabled', async () => {
        const getFormattedValue = () => ({html: 'Short', fullHtml: 'Complete', text: 'Complete'});
        render({getFormattedValue});
        await click('Show more');
        expect(container.textContent).toContain('Complete');

        render({getFormattedValue, getCellOptions: () => ({disableTextExpansion: true})});
        expect(container.textContent).toContain('Short');
        expect(button('Show less')).toBeUndefined();
        expect(button('Show more')).toBeUndefined();

        render({getFormattedValue});
        expect(button('Show more')).toBeDefined();
    });
    it('retains Preview for incomplete cells with text expansion disabled', async () => {
        const onCellPreview = vi.fn();
        render({
            getCellOptions: () => ({disableTextExpansion: true, isIncomplete: true}),
            onCellPreview,
        });

        await click('Preview');
        expect(onCellPreview).toHaveBeenCalledOnce();
        expect(button('Copy')).toBeUndefined();
    });
    it.each(['', 'href override'])('copies literal override %j', async (copyText) => {
        render({getCellOptions: () => ({copyText})});
        await click('Copy');
        expect(copied).toHaveBeenCalledWith(copyText);
    });
    it('shows incomplete warning without a dead action and hides copy', () => {
        render({getCellOptions: incomplete});
        expect(container.textContent).toContain('Value is incomplete');
        expect(button('Copy')).toBeUndefined();
        expect(button('Preview')).toBeUndefined();
    });
    it('keeps copy available when omitted null fields bring a struct below the list limit', async () => {
        render({
            rows: [{value: [[], 'hello']}],
            columns: [
                {
                    name: 'value',
                    type: [
                        'StructType',
                        [
                            ['missing', ['OptionalType', ['DataType', 'String']]],
                            ['present', ['DataType', 'String']],
                        ],
                    ],
                },
            ],
            formatterSettings: {maxListSize: 1},
            onCellPreview: vi.fn(),
        });

        expect(container.textContent).not.toContain('Value is incomplete');
        expect(button('Preview')).toBeUndefined();
        await click('Copy');
        expect(copied.mock.calls[0][0]).toContain('hello');
    });
    it('replaces incomplete tagged data with warning and passes resolved context', async () => {
        const preview = vi.fn();
        render({
            getCellOptions: () => ({isIncomplete: true, tag: 'image/png'}),
            onCellPreview: preview,
        });
        expect(container.textContent).toContain("Incomplete 'image/png' type");
        expect(container.textContent).not.toContain('hello');
        await click('Preview');
        expect(preview).toHaveBeenCalledWith({
            row: initialRows[0],
            type: columns[0].type,
            value: 'hello',
            index: 0,
            column: columns[0],
            isIncomplete: true,
            tag: 'image/png',
        });
        expect(container.textContent).toContain('Incomplete');
    });
    it('offers preview and full copy for a complete large placeholder', async () => {
        const preview = vi.fn();
        render({maxInlineTextLength: 3, onCellPreview: preview});
        expect(container.textContent).toContain('too large');
        await click('Preview');
        expect(preview.mock.calls[0][0].isIncomplete).toBe(false);
        await click('Copy');
        expect(copied.mock.calls[0][0]).toContain('hello');
    });
    it('locks synchronously against double clicks and retries rejected promises', async () => {
        const pending = deferred();
        const preview = vi.fn().mockReturnValueOnce(pending.promise).mockResolvedValue(undefined);
        render({getCellOptions: incomplete, onCellPreview: preview});
        act(() => {
            button('Preview')!.click();
            button('Preview')!.click();
        });
        expect(preview).toHaveBeenCalledTimes(1);
        expect(button('Preview')!.disabled).toBe(true);
        await act(async () => pending.reject(new Error('failed')));
        expect(container.querySelector('[role="alert"]')?.textContent).toContain(
            'Unable to preview',
        );
        await click('Retry preview');
        expect(preview).toHaveBeenCalledTimes(2);
        expect(container.querySelector('[role="alert"]')).toBeNull();
    });
    it('handles synchronous callback throws and supports keyboard focus', async () => {
        render({
            getCellOptions: incomplete,
            onCellPreview: () => {
                throw Error('sync');
            },
        });
        button('Preview')!.focus();
        expect(document.activeElement).toBe(button('Preview'));
        await click('Preview');
        expect(button('Retry preview')).toBeDefined();
    });
    it('preserves a pending preview and its error when equivalent columns are recreated', async () => {
        const pending = deferred();
        const preview = vi.fn().mockReturnValue(pending.promise);
        const rerender = () =>
            render({
                columns: [{name: 'value', type: ['DataType', 'Utf8']}],
                getCellOptions: incomplete,
                onCellPreview: preview,
            });

        rerender();
        await click('Preview');
        rerender();
        expect(button('Preview')?.disabled).toBe(true);
        await click('Preview');
        expect(preview).toHaveBeenCalledTimes(1);
        await act(async () => pending.reject(Error('failed')));
        expect(button('Retry preview')).toBeDefined();
        rerender();
        expect(button('Retry preview')).toBeDefined();
    });
    it('preserves expansion for equivalent types but resets it when the type changes', async () => {
        const rows = [{value: 'one\ntwo\nthree\nfour\nfive\nsix'}];
        const rerender = (type = 'Utf8') =>
            render({rows, columns: [{name: 'value', type: ['DataType', type]}]});

        rerender();
        await click('Show more');
        rerender();
        expect(button('Show less')?.getAttribute('aria-expanded')).toBe('true');
        rerender('String');
        expect(button('Show more')?.getAttribute('aria-expanded')).toBe('false');
    });
    it.each(['resolve', 'reject'] as const)(
        'ignores stale %s after a new row starts another request',
        async (completion) => {
            const old = deferred();
            const next = deferred();
            const preview = vi
                .fn()
                .mockReturnValueOnce(old.promise)
                .mockReturnValueOnce(next.promise);
            render({getCellOptions: incomplete, onCellPreview: preview});
            await click('Preview');
            render({rows: [{value: 'new'}], getCellOptions: incomplete, onCellPreview: preview});
            await click('Preview');
            await act(async () =>
                completion === 'resolve' ? old.resolve() : old.reject(Error('stale')),
            );
            expect(button('Preview')!.disabled).toBe(true);
            expect(container.querySelector('[role="alert"]')).toBeNull();
            await act(async () => next.resolve());
            expect(button('Preview')!.disabled).toBe(false);
        },
    );
    it('accepts loaded props and ignores rejection after unmount', async () => {
        const pending = deferred();
        render({getCellOptions: incomplete, onCellPreview: () => pending.promise});
        await click('Preview');
        render({rows: [{value: 'loaded'}]});
        expect(button('Copy')).toBeDefined();
        expect(button('Preview')).toBeUndefined();
        act(() => root.render(null));
        await act(async () => pending.reject(Error('late')));
        expect(container.textContent).toBe('');
    });
    it('bypasses standard options and invalid value formatting for custom render', () => {
        const options = vi.fn(() => {
            throw Error('must not run');
        });
        const getCellValue = vi.fn(() => {
            throw Error('must not run');
        });
        const customRender = vi.fn<
            NonNullable<QueryResultsTableProps<Row>['columns'][number]['render']>
        >(() => <span>Custom</span>);
        const rows = [{value: Symbol('invalid')}];
        render({
            columns: [{...columns[0], render: customRender}],
            rows,
            getCellValue,
            getCellOptions: options,
        });
        expect(container.textContent).toContain('Custom');
        expect(container.querySelector('[role="alert"]')).toBeNull();
        expect(options).not.toHaveBeenCalled();
        expect(getCellValue).not.toHaveBeenCalled();
        expect(customRender.mock.calls.at(-1)?.[0]).toMatchObject({
            row: rows[0],
            value: rows[0].value,
        });
    });
    it('renders object wire envelopes and detects server incompleteness', async () => {
        const value = {val: 'part', inc: true};
        const preview = vi.fn();
        render({
            rows: [{value}],
            formatterSettings: {treatValAsData: true},
            onCellPreview: preview,
        });
        expect(container.textContent).toContain('Value is incomplete');
        expect(button('Copy')).toBeUndefined();
        await click('Preview');
        expect(preview.mock.calls[0][0].value).toBe(value);
        expect(preview.mock.calls[0][0].isIncomplete).toBe(true);
    });
    it('keeps standard behavior beside a custom column', async () => {
        const preview = vi.fn();
        const options =
            vi.fn<NonNullable<QueryResultsTableProps<Row>['getCellOptions']>>(incomplete);
        render({
            columns: [
                {...columns[0], name: 'custom', render: () => <span>Custom neighbor</span>},
                columns[0],
            ],
            getCellOptions: options,
            onCellPreview: preview,
        });
        expect(container.textContent).toContain('Custom neighbor');
        expect(container.textContent).toContain('Value is incomplete');
        expect(options.mock.calls.every(([context]) => context.column.name === 'value')).toBe(true);
        await click('Preview');
        expect(preview.mock.calls[0][0].column).toBe(columns[0]);
    });
    it('preserves index defaults and forwards shared table appearance settings', () => {
        render();
        expect(container.querySelector('tbody tr')?.children.length).toBe(
            surface === 'navigation' ? 1 : 2,
        );
        expect(container.querySelector('.data-table_striped-rows')).not.toBeNull();
        render({displayIndices: true, stripedRows: false, stickyHead: false});
        expect(container.querySelector('.data-table_striped-rows')).toBeNull();
        expect(container.querySelector('.data-table__sticky_head')).toBeNull();
        expect(container.querySelector('tbody tr')?.children.length).toBe(2);
        render({displayIndices: false, stripedRows: true, stickyHead: 'fixed'});
        expect(container.querySelector('.data-table_striped-rows')).not.toBeNull();
        expect(container.querySelector('.data-table__sticky_head')).not.toBeNull();
        expect(container.querySelector('tbody tr')?.children.length).toBe(1);
    });
    it('preserves row identity by rowKey when rows are reordered', () => {
        const first = {value: 'one\ntwo\nthree\nfour\nfive\nsix'};
        const second = {value: 'other'};
        const rowKey = (row: Row) => String(row.value);
        render({rows: [first, second], rowKey});
        const firstRow = button('Show more')?.closest('tr');
        expect(firstRow).toBeDefined();
        render({rows: [second, first], rowKey});
        expect(button('Show more')?.closest('tr')).toBe(firstRow);
    });
    it('isolates malformed values within their cell', () => {
        render({columns: [{name: 'value', type: ['UnsupportedType']}], rows: [{value: 'bad'}]});
        expect(container.querySelector('[role="alert"]')?.textContent).toBe(
            'Unable to format value',
        );
    });
});
