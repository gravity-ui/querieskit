import React from 'react';
import {Button, Flex, Icon, SegmentedRadioGroup, Text, Tooltip} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import {QueryResultsSettings} from '../../QueryResultsSettings';
import {FieldsSelector} from '../../../components/FieldsSelector';
import type {QueryResultsProps, QueryResultsView} from '../../../types/queryResults';
import {TransposeIcon} from './TransposeIcon';
import i18n from '../i18n';

import './QueryResultsToolbar.scss';

const block = cn('qp-query-results-toolbar');

type QueryResultsToolbarProps<TRow extends Record<string, unknown>> = Pick<
    QueryResultsProps<TRow>,
    | 'columns'
    | 'hideViewSwitcher'
    | 'hideRowCount'
    | 'toolbarContent'
    | 'pagination'
    | 'totalRows'
    | 'formatterControls'
    | 'formatterSettings'
    | 'actions'
    | 'transposed'
    | 'onTransposedChange'
    | 'loading'
    | 'errorContent'
    | 'footerRows'
    | 'columnVisibility'
> & {
    view: QueryResultsView;
    onViewChange: (view: string) => void;
    visibleRows: number;
    hasVisibleColumns: boolean;
};

function getRowCountLabel<TRow extends Record<string, unknown>>({
    pagination,
    visibleRows,
    totalRows,
}: QueryResultsToolbarProps<TRow>) {
    if (totalRows === undefined) {
        return i18n(pagination ? 'context_rows-loaded' : 'context_rows', {count: visibleRows});
    }
    if (pagination?.mode === 'pages' && visibleRows > 0) {
        const offset = (pagination.page - 1) * pagination.pageSize;
        return i18n('context_rows-range', {
            count: totalRows,
            first: offset + 1,
            last: offset + visibleRows,
            total: totalRows,
        });
    }
    if (visibleRows === totalRows) {
        return i18n('context_rows', {count: totalRows});
    }
    return i18n('context_rows-info', {count: totalRows, visible: visibleRows, total: totalRows});
}

function QueryResultsToolbarActions<TRow extends Record<string, unknown>>({
    columns,
    view,
    actions,
    transposed,
    onTransposedChange,
    loading,
    errorContent,
    visibleRows,
    footerRows,
    hasVisibleColumns,
    formatterControls,
    formatterSettings,
    columnVisibility,
}: QueryResultsToolbarProps<TRow>) {
    if (
        !actions &&
        !(view === 'result' && (onTransposedChange || columnVisibility || formatterControls))
    ) {
        return null;
    }

    return (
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
                            (visibleRows === 0 && !footerRows?.length) ||
                            !hasVisibleColumns,
                        )}
                        onClick={() => onTransposedChange(!transposed)}
                    >
                        <Icon data={TransposeIcon} size={16} />
                    </Button>
                </Tooltip>
            )}
            {view === 'result' && formatterControls && (
                <QueryResultsSettings {...formatterControls} value={formatterSettings} />
            )}
            {view === 'result' && columnVisibility && (
                <FieldsSelector
                    fields={columns.map((column) => ({
                        id: column.name,
                        title: column.header ?? column.name,
                        searchText: typeof column.header === 'string' ? column.header : column.name,
                    }))}
                    value={columnVisibility.value ?? columns.map((column) => column.name)}
                    defaultValue={columnVisibility.defaultValue}
                    onChange={columnVisibility.onChange}
                    buttonLabel={columnVisibility.buttonLabel}
                    applyMode="explicit"
                    searchable
                    showSelectedCount
                    showButtonCount={columnVisibility.showSelectedCount}
                />
            )}
        </Flex>
    );
}

export function QueryResultsToolbar<TRow extends Record<string, unknown>>(
    props: QueryResultsToolbarProps<TRow>,
) {
    const {view, onViewChange, hideViewSwitcher, hideRowCount, toolbarContent, pagination} = props;

    return (
        <>
            {!hideViewSwitcher && (
                <SegmentedRadioGroup
                    value={view}
                    onUpdate={onViewChange}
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
            )}
            {!hideRowCount && (
                <Text color="secondary" className={block('rows-info')}>
                    {getRowCountLabel(props)}
                </Text>
            )}
            {toolbarContent && <div className={block('content')}>{toolbarContent}</div>}
            {view === 'result' && pagination?.mode !== 'pages' && pagination?.hasMore && (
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
            <QueryResultsToolbarActions {...props} />
        </>
    );
}
