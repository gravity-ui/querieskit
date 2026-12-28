import React, {useCallback, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {Flex, Text} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import {QueryResultsTable} from '../../components/QueryResultsTable';
import type {QueryResultsProps, QueryResultsView} from '../../types/queryResults';
import {QueryResultsSchema} from './internal/QueryResultsSchema';
import {QueryResultsToolbar} from './internal/QueryResultsToolbar';

import './QueryResults.scss';

const block = cn('qp-query-results');

export type {QueryResultsProps} from '../../types/queryResults';

export function QueryResults<TRow extends Record<string, unknown>>({
    columns,
    rows,
    totalRows = rows.length,
    loading,
    errorContent,
    rowKey,
    footerRows,
    renderColumnHeader,
    sortOrder,
    onSort,
    startIndex,
    visibleRowIndex,
    transposed = false,
    onTransposedChange,
    displayIndices,
    stripedRows,
    stickyHead,
    formatterSettings,
    formatterControls,
    maxVisibleLines,
    collapseAfterLines,
    maxInlineTextLength,
    getCellValue,
    getFormattedValue,
    renderCellContent,
    getCellOptions,
    getCellType,
    onCellPreview,
    title,
    toolbarContent,
    hideViewSwitcher,
    hideRowCount,
    renderToolbar,
    footerContent,
    actions,
    pagination,
    columnVisibility,
    view: controlledView,
    defaultView = 'result',
    onViewChange,
    renderSchema,
    className,
}: QueryResultsProps<TRow>) {
    const [uncontrolledView, setUncontrolledView] = useState<QueryResultsView>(defaultView);
    const view = controlledView ?? uncontrolledView;
    const toolbarRef = useRef<HTMLDivElement>(null);
    const [toolbarHeight, setToolbarHeight] = useState(0);
    const displayedColumns = useMemo(() => {
        if (columnVisibility?.value === undefined) return columns;
        const byName = new Map(columns.map((column) => [column.name, column]));
        return [...new Set(columnVisibility.value)].flatMap((name) => {
            const column = byName.get(name);
            return column ? [column] : [];
        });
    }, [columns, columnVisibility?.value]);

    const handleViewChange = useCallback(
        (nextView: string) => {
            const next = nextView as QueryResultsView;
            if (controlledView === undefined) {
                setUncontrolledView(next);
            }
            onViewChange?.(next);
        },
        [controlledView, onViewChange],
    );

    const schema = renderSchema?.({columns});
    let content: React.ReactNode;

    if (errorContent) {
        content = <Text color="danger">{errorContent}</Text>;
    } else if (view === 'schema') {
        content = schema ?? (
            <QueryResultsSchema
                columns={columns}
                loading={loading}
                displayIndices={displayIndices}
                stripedRows={stripedRows}
                stickyHead={stickyHead}
                stickyTop={toolbarHeight}
            />
        );
    } else {
        content = (
            <QueryResultsTable
                className={block('table')}
                columns={displayedColumns}
                rows={rows}
                loading={loading}
                rowKey={rowKey}
                footerRows={footerRows}
                renderColumnHeader={renderColumnHeader}
                sortOrder={sortOrder}
                onSort={onSort}
                startIndex={startIndex}
                visibleRowIndex={visibleRowIndex}
                transposed={transposed}
                displayIndices={displayIndices}
                stripedRows={stripedRows}
                stickyHead={stickyHead}
                stickyTop={toolbarHeight}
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
        );
    }

    const defaultToolbar = (
        <QueryResultsToolbar
            columns={columns}
            view={view}
            onViewChange={handleViewChange}
            visibleRows={rows.length}
            totalRows={totalRows}
            hideViewSwitcher={hideViewSwitcher}
            hideRowCount={hideRowCount}
            toolbarContent={toolbarContent}
            pagination={pagination}
            formatterSettings={formatterSettings}
            formatterControls={formatterControls}
            actions={actions}
            transposed={transposed}
            onTransposedChange={onTransposedChange}
            loading={loading}
            errorContent={errorContent}
            footerRows={footerRows}
            hasVisibleColumns={displayedColumns.length > 0}
            columnVisibility={columnVisibility}
        />
    );
    const toolbar = renderToolbar ? renderToolbar({view, defaultToolbar}) : defaultToolbar;
    const hasToolbar = toolbar !== null && toolbar !== undefined && toolbar !== false;

    useLayoutEffect(() => {
        const toolbarElement = toolbarRef.current;
        if (!toolbarElement || stickyHead === false) {
            setToolbarHeight(0);
            return undefined;
        }

        const measure = () => setToolbarHeight(toolbarElement.getBoundingClientRect().height);
        measure();
        if (!globalThis.ResizeObserver) return undefined;

        const observer = new ResizeObserver(measure);
        observer.observe(toolbarElement);
        return () => observer.disconnect();
    }, [view, stickyHead, hasToolbar]);

    return (
        <Flex direction="column" className={block(null, className)}>
            {title && <Text variant="subheader-1">{title}</Text>}
            {hasToolbar && (
                <Flex
                    ref={toolbarRef}
                    gap={2}
                    wrap
                    alignItems="center"
                    className={block('toolbar')}
                >
                    {toolbar}
                </Flex>
            )}
            <div className={block('content')}>{content}</div>
            {view === 'result' &&
                !errorContent &&
                footerContent !== null &&
                footerContent !== undefined && (
                    <div className={block('footer')}>{footerContent}</div>
                )}
        </Flex>
    );
}
