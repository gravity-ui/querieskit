import React, {useCallback, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {Button, Flex, Icon, SegmentedRadioGroup, Text, Tooltip} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import {QueryResultsTable} from '../../components/QueryResultsTable';
import {FieldsSelector} from '../../components/FieldsSelector';
import type {QueryResultsProps, QueryResultsView} from '../../types/queryResults';
import {QueryResultsSchema} from './internal/QueryResultsSchema';
import {TransposeIcon} from './internal/TransposeIcon';
import i18n from './i18n';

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
    maxVisibleLines,
    collapseAfterLines,
    maxInlineTextLength,
    getCellValue,
    getCellOptions,
    getCellType,
    onCellPreview,
    title,
    toolbarContent,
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

    useLayoutEffect(() => {
        const toolbar = toolbarRef.current;
        if (!toolbar || stickyHead === false) return undefined;

        const measure = () => setToolbarHeight(toolbar.getBoundingClientRect().height);
        measure();
        if (!globalThis.ResizeObserver) return undefined;

        const observer = new ResizeObserver(measure);
        observer.observe(toolbar);
        return () => observer.disconnect();
    }, [view, stickyHead]);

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
                getCellOptions={getCellOptions}
                getCellType={getCellType}
                onCellPreview={onCellPreview}
            />
        );
    }

    return (
        <Flex direction="column" className={block(null, className)}>
            {title && <Text variant="subheader-1">{title}</Text>}
            <Flex ref={toolbarRef} gap={2} wrap alignItems="center" className={block('toolbar')}>
                <SegmentedRadioGroup
                    value={view}
                    onUpdate={handleViewChange}
                    width="auto"
                    size="m"
                    className={block('views')}
                >
                    <SegmentedRadioGroup.Option value="result">
                        {i18n('tab_result')}
                    </SegmentedRadioGroup.Option>
                    <SegmentedRadioGroup.Option value="schema">
                        {i18n('tab_schema')}
                    </SegmentedRadioGroup.Option>
                </SegmentedRadioGroup>
                <Text color="secondary" className={block('rows-info')}>
                    {i18n('context_rows-info', {
                        count: totalRows,
                        visible: rows.length,
                        total: totalRows,
                    })}
                </Text>
                {toolbarContent && <div className={block('toolbar-content')}>{toolbarContent}</div>}
                {view === 'result' && pagination?.hasMore && (
                    <Button
                        loading={pagination.loading}
                        disabled={pagination.loading}
                        onClick={() => {
                            if (pagination.hasMore && !pagination.loading) pagination.onLoadMore();
                        }}
                    >
                        {pagination.buttonLabel ?? i18n('action_load-more')}
                    </Button>
                )}
                {(actions || (view === 'result' && (onTransposedChange || columnVisibility))) && (
                    <Flex gap={2} alignItems="center" className={block('actions')}>
                        {actions}
                        {view === 'result' && onTransposedChange && (
                            <Tooltip content={i18n('action_transpose')}>
                                <Button
                                    view="flat"
                                    size="m"
                                    selected={transposed}
                                    aria-label={i18n('action_transpose')}
                                    aria-pressed={transposed}
                                    disabled={Boolean(
                                        loading ||
                                        errorContent ||
                                        rows.length === 0 ||
                                        displayedColumns.length === 0,
                                    )}
                                    onClick={() => onTransposedChange(!transposed)}
                                >
                                    <Icon data={TransposeIcon} size={16} />
                                </Button>
                            </Tooltip>
                        )}
                        {view === 'result' && columnVisibility && (
                            <FieldsSelector
                                fields={columns.map((column) => ({
                                    id: column.name,
                                    title: column.header ?? column.name,
                                    searchText:
                                        typeof column.header === 'string'
                                            ? column.header
                                            : column.name,
                                }))}
                                value={
                                    columnVisibility.value ?? columns.map((column) => column.name)
                                }
                                onChange={columnVisibility.onChange}
                                buttonLabel={columnVisibility.buttonLabel}
                                applyMode="explicit"
                                searchable
                                showSelectedCount
                            />
                        )}
                    </Flex>
                )}
            </Flex>
            <div className={block('content')}>{content}</div>
        </Flex>
    );
}
