import React, {useCallback, useMemo} from 'react';
import BaseDataTable, {type Column, type SortOrder} from '@gravity-ui/react-data-table';
import {Text, Tooltip} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import {DataTable} from '../DataTable';
import {EmptyContent} from '../EmptyContent';
import type {QueryResultColumn, QueryResultsTableProps} from '../../types/queryResults';
import {formatQueryResultType, isQueryResultNumericType} from './helpers/formatQueryResultType';
import {preserveSortPriority} from './helpers/preserveSortPriority';
import {QueryResultCell} from './internal/QueryResultCell';
import i18n from './i18n';

import '@gravity-ui/unipika/dist/unipika.css';
import './QueryResultsTable.scss';

const block = cn('qp-query-results-table');
const DEFAULT_MAX_VISIBLE_LINES = 5;
const EMPTY_SORT_ORDER: SortOrder[] = [];

export type {QueryResultsTableProps} from '../../types/queryResults';

export function QueryResultsTable<TRow extends Record<string, unknown>>({
    columns,
    rows,
    loading,
    loaded,
    errorContent,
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
    getCellOptions,
    getCellType,
    onCellPreview,
    emptyVariant,
    displayIndices = true,
    stripedRows = true,
    stickyHead = BaseDataTable.MOVING,
    stickyTop = 0,
    className,
}: QueryResultsTableProps<TRow>) {
    const resolvedStickyHead = stickyHead === false ? undefined : stickyHead;
    const renderHeader = useCallback((column: QueryResultColumn<TRow>) => {
        const type = formatQueryResultType(column.type);
        return (
            <Tooltip content={type}>
                <span className={block('header')}>{column.header ?? column.name}</span>
            </Tooltip>
        );
    }, []);
    const renderCell = useCallback(
        (row: TRow, index: number, column: QueryResultColumn<TRow>) =>
            column.render ? (
                column.render({row, index, column, value: row[column.name]})
            ) : (
                <QueryResultCell
                    row={row}
                    value={row[column.name]}
                    index={index}
                    column={column}
                    formatterSettings={formatterSettings}
                    maxVisibleLines={maxVisibleLines}
                    collapseAfterLines={collapseAfterLines}
                    maxInlineTextLength={maxInlineTextLength}
                    getCellValue={getCellValue}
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
    const customIndices = displayIndices && Boolean(visibleRowIndex);
    const tableColumns = useMemo<Array<Column<TRow>>>(() => {
        const result: Array<Column<TRow>> = columns.map((column) => ({
            name: column.name,
            width: column.width,
            align:
                column.align ??
                (isQueryResultNumericType(column.type) ? BaseDataTable.LEFT : undefined),
            sortable: column.sortable === true,
            headerTitle: formatQueryResultType(column.type),
            header: renderHeader(column),
            render: ({row, index}) => renderCell(row, index, column),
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
                render: ({row, index}) => getRowLabel(row, index),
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
        renderHeader,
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
            ...rows.map((row, index): Column<QueryResultColumn<TRow>> => {
                const key = rowKey ? rowKey(row, index) : index;
                return {
                    name: `row:${typeof key}:${key}`,
                    header: getRowLabel(row, index),
                    sortable: false,
                    // Upstream keys body cells by column position rather than
                    // column name. Scope state to the source row identity too.
                    render: ({row: column}) => (
                        <React.Fragment key={`row:${typeof key}:${key}`}>
                            {renderCell(row, index, column)}
                        </React.Fragment>
                    ),
                };
            }),
        ];
    }, [transposed, rows, rowKey, getRowLabel, renderHeader, renderCell]);
    const handleSort = useCallback(
        (next: SortOrder | SortOrder[] | undefined) => {
            let nextOrder: SortOrder[] = [];
            if (Array.isArray(next)) nextOrder = next;
            else if (next) nextOrder = [next];
            onSort?.(preserveSortPriority(sortOrder, nextOrder));
        },
        [onSort, sortOrder],
    );

    if (errorContent) {
        return (
            <Text color="danger" className={block('error', className)}>
                {errorContent}
            </Text>
        );
    }

    const isLoaded = !loading && (loaded ?? true);
    if (isLoaded && rows.length > 0 && columns.length === 0) {
        return (
            <div className={block(null, className)}>
                <EmptyContent variant="no-data" title={i18n('title_no-selected-columns')} />
            </div>
        );
    }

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
                    data={rows.length > 0 ? columns : []}
                    loading={loading}
                    loaded={isLoaded}
                    emptyVariant={emptyVariant}
                    rowKey={(column) => column.name}
                    sortOrder={EMPTY_SORT_ORDER}
                    settings={{...settings, displayIndices: false, sortable: false}}
                />
            ) : (
                <DataTable<TRow>
                    key="regular"
                    columns={tableColumns}
                    data={columns.length > 0 ? rows : []}
                    loading={loading}
                    loaded={isLoaded}
                    emptyVariant={emptyVariant}
                    rowKey={rowKey}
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
