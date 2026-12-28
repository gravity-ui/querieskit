import React, {useCallback, useMemo} from 'react';
import BaseDataTable, {type Column, type SortOrder} from '@gravity-ui/react-data-table';
import {Text, Tooltip} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import {DataTable} from '../DataTable';
import {EmptyContent} from '../EmptyContent';
import type {
    QueryResultColumn,
    QueryResultFooterRow,
    QueryResultsTableProps,
} from '../../types/queryResults';
import {formatQueryResultType, isQueryResultNumericType} from './helpers/formatQueryResultType';
import {preserveSortPriority} from './helpers/preserveSortPriority';
import {QueryResultCell} from './internal/QueryResultCell';
import i18n from './i18n';

import '@gravity-ui/unipika/dist/unipika.css';
import './QueryResultsTable.scss';

const block = cn('qp-query-results-table');
const DEFAULT_MAX_VISIBLE_LINES = 5;
const EMPTY_SORT_ORDER: SortOrder[] = [];
const EMPTY_FOOTER_ROWS: never[] = [];

type TableRow<TRow extends Record<string, unknown>> = {
    row: TRow;
    index: number;
    footer?: QueryResultFooterRow<TRow>;
};

export type {QueryResultsTableProps} from '../../types/queryResults';

export function QueryResultsTable<TRow extends Record<string, unknown>>(
    props: QueryResultsTableProps<TRow>,
) {
    const {rows, columns, errorContent, className, loading, loaded} = props;
    const footerRows = props.footerRows ?? EMPTY_FOOTER_ROWS;
    const isLoaded = !loading && (loaded ?? true);

    if (errorContent) {
        return (
            <Text color="danger" className={block('error', className)}>
                {errorContent}
            </Text>
        );
    }

    if (isLoaded && rows.length + footerRows.length > 0 && columns.length === 0) {
        return (
            <div className={block(null, className)}>
                <EmptyContent variant="no-data" title={i18n('title_no-selected-columns')} />
            </div>
        );
    }

    return <QueryResultsTableContent {...props} footerRows={footerRows} loaded={isLoaded} />;
}

type QueryResultsTableContentProps<TRow extends Record<string, unknown>> =
    QueryResultsTableProps<TRow> & {
        footerRows: Array<QueryResultFooterRow<TRow>>;
        loaded: boolean;
    };

function QueryResultsTableContent<TRow extends Record<string, unknown>>({
    columns,
    rows,
    footerRows,
    renderColumnHeader,
    loading,
    loaded: isLoaded,
    rowKey,
    sortOrder = EMPTY_SORT_ORDER,
    onSort,
    startIndex = 0,
    visibleRowIndex,
    transposed = false,
    formatterSettings,
    maxVisibleLines = DEFAULT_MAX_VISIBLE_LINES,
    collapseAfterLines = maxVisibleLines,
    maxInlineTextLength,
    getCellValue,
    getFormattedValue,
    renderCellContent,
    getCellOptions,
    getCellType,
    onCellPreview,
    emptyVariant,
    displayIndices = true,
    stripedRows = true,
    stickyHead = BaseDataTable.MOVING,
    stickyTop = 0,
    className,
}: QueryResultsTableContentProps<TRow>) {
    const resolvedStickyHead = stickyHead === false ? undefined : stickyHead;
    const renderHeader = useCallback(
        (column: QueryResultColumn<TRow>) => {
            if (renderColumnHeader) return renderColumnHeader(column);
            const type = formatQueryResultType(column.type);
            return (
                <Tooltip content={type}>
                    <span className={block('header')}>{column.header ?? column.name}</span>
                </Tooltip>
            );
        },
        [renderColumnHeader],
    );
    const renderCell = useCallback(
        (row: TRow, index: number, column: QueryResultColumn<TRow>, footer = false) =>
            column.render ? (
                column.render({
                    row,
                    index,
                    column,
                    value: row[column.name],
                    ...(footer ? {footer} : {}),
                })
            ) : (
                <QueryResultCell
                    row={row}
                    value={row[column.name]}
                    index={index}
                    column={column}
                    {...(footer ? {footer} : {})}
                    formatterSettings={formatterSettings}
                    maxVisibleLines={maxVisibleLines}
                    collapseAfterLines={collapseAfterLines}
                    maxInlineTextLength={maxInlineTextLength}
                    getCellValue={getCellValue}
                    getFormattedValue={getFormattedValue}
                    renderCellContent={renderCellContent}
                    getCellOptions={getCellOptions}
                    getCellType={getCellType}
                    onCellPreview={onCellPreview}
                />
            ),
        [
            formatterSettings,
            maxVisibleLines,
            collapseAfterLines,
            maxInlineTextLength,
            getCellValue,
            getFormattedValue,
            renderCellContent,
            getCellOptions,
            getCellType,
            onCellPreview,
        ],
    );
    const getRowLabel = useCallback(
        (row: TRow, index: number) =>
            visibleRowIndex ? visibleRowIndex(row, index) : startIndex + index,
        [visibleRowIndex, startIndex],
    );
    const tableRows = useMemo<Array<TableRow<TRow>>>(
        () => rows.map((row, index) => ({row, index})),
        [rows],
    );
    const tableFooterRows = useMemo<Array<TableRow<TRow>>>(
        () =>
            isLoaded ? footerRows.map((footer, index) => ({row: footer.row, index, footer})) : [],
        [footerRows, isLoaded],
    );
    const getTableRowKey = useCallback(
        ({row, index, footer}: TableRow<TRow>) => {
            if (footer) return `footer:${footer.id}`;
            let key: unknown;
            if (rowKey) {
                key = rowKey(row, index);
            } else {
                key = Object.prototype.hasOwnProperty.call(row, 'id') ? row.id : index;
            }
            return `row:${typeof key}:${key}`;
        },
        [rowKey],
    );
    const customIndices = displayIndices && (Boolean(visibleRowIndex) || footerRows.length > 0);
    const tableColumns = useMemo<Array<Column<TableRow<TRow>>>>(() => {
        const result: Array<Column<TableRow<TRow>>> = columns.map((column) => ({
            name: column.name,
            width: column.width,
            align:
                column.align ??
                (isQueryResultNumericType(column.type)
                    ? (formatterSettings?.numberAlign ?? BaseDataTable.LEFT)
                    : undefined),
            sortable: column.sortable === true,
            headerTitle: renderColumnHeader ? undefined : formatQueryResultType(column.type),
            header: renderHeader(column),
            render: ({row: item}) => renderCell(item.row, item.index, column, Boolean(item.footer)),
        }));
        if (customIndices) {
            // The upstream visibleRowIndex type only accepts numbers. A regular
            // column supports formatted string labels without a type assertion.
            const occupiedNames = new Set([
                ...columns.map((column) => column.name),
                ...sortOrder.map((rule) => rule.columnId),
            ]);
            let name = '__query_results_index';
            while (occupiedNames.has(name)) name += '_';
            result.unshift({
                name,
                header: '#',
                sortable: false,
                className: block('index'),
                render: ({row: item}) =>
                    item.footer
                        ? (item.footer.label ?? item.footer.id)
                        : getRowLabel(item.row, item.index),
            });
        }
        if (loading && result.length === 0 && !displayIndices) {
            // Even without a schema or index column the loading skeleton needs
            // a cell; otherwise the upstream table renders zero-height rows.
            result.push({name: '__query_results_loading', header: '', sortable: false});
        }
        return result;
    }, [
        columns,
        formatterSettings?.numberAlign,
        renderHeader,
        renderColumnHeader,
        renderCell,
        customIndices,
        sortOrder,
        getRowLabel,
        loading,
        displayIndices,
    ]);
    const transposedColumns = useMemo<Array<Column<QueryResultColumn<TRow>>>>(() => {
        if (!transposed) return [];
        return [
            {
                name: 'field',
                header: i18n('field_name'),
                sortable: false,
                render: ({row: column}) => renderHeader(column),
            },
            ...[...tableRows, ...tableFooterRows].map((item): Column<QueryResultColumn<TRow>> => {
                const {row, index, footer} = item;
                const key = getTableRowKey(item);
                return {
                    name: key,
                    header: footer ? (footer.label ?? footer.id) : getRowLabel(row, index),
                    sortable: false,
                    // Upstream keys body cells by column position rather than
                    // column name. Scope state to the source row identity too.
                    render: ({row: column}) => (
                        <React.Fragment key={key}>
                            {renderCell(row, index, column, Boolean(footer))}
                        </React.Fragment>
                    ),
                };
            }),
        ];
    }, [
        transposed,
        tableRows,
        tableFooterRows,
        getTableRowKey,
        getRowLabel,
        renderHeader,
        renderCell,
    ]);
    const handleSort = useCallback(
        (next: SortOrder | SortOrder[] | undefined) => {
            let nextOrder: SortOrder[] = [];
            if (Array.isArray(next)) nextOrder = next;
            else if (next) nextOrder = [next];
            onSort?.(preserveSortPriority(sortOrder, nextOrder));
        },
        [onSort, sortOrder],
    );

    const hasRows = rows.length > 0 || tableFooterRows.length > 0;

    const settings = {
        stripedRows,
        externalSort: true,
        stickyHead: resolvedStickyHead,
        stickyTop,
        syncHeadOnResize: Boolean(resolvedStickyHead),
    };

    return (
        <div className={block(null, className)}>
            {transposed ? (
                <DataTable<QueryResultColumn<TRow>>
                    key="transposed"
                    columns={transposedColumns}
                    data={hasRows ? columns : []}
                    loading={loading}
                    loaded={isLoaded}
                    emptyVariant={emptyVariant}
                    rowKey={(column) => column.name}
                    sortOrder={EMPTY_SORT_ORDER}
                    settings={{...settings, displayIndices: false, sortable: false}}
                />
            ) : (
                <DataTable<TableRow<TRow>>
                    key="regular"
                    columns={tableColumns}
                    data={columns.length > 0 ? tableRows : []}
                    footerData={tableFooterRows.length > 0 ? tableFooterRows : undefined}
                    loading={loading}
                    loaded={isLoaded}
                    emptyVariant={emptyVariant}
                    rowKey={getTableRowKey}
                    startIndex={startIndex}
                    sortOrder={sortOrder}
                    onSort={handleSort}
                    settings={{
                        ...settings,
                        displayIndices: displayIndices && !customIndices,
                        sortable: Boolean(onSort),
                    }}
                />
            )}
        </div>
    );
}
