import cn from 'bem-cn-lite';
import React, {useState} from 'react';
import {EmptyContent} from '../../components/EmptyContent';
import {FieldsSelector} from '../../components/FieldsSelector';
import {useListKey} from '../../helpers/useListKey';
import type {QueriesListProps} from '../../types/queriesListProps';
import type {QueryListRow, QueryListSearchConfig} from '../../types/queryList';
import {HistoryComparisonActions} from '../HistoryComparisonActions';
import {HistoryHeader} from '../HistoryHeader';
import {HistoryLayout} from '../HistoryLayout';
import {RowsList} from '../RowsList';
import './QueriesList.scss';
export type {QueriesListProps} from '../../types/queriesListProps';

const block = cn('qp-queries-list');

const getPanelEmptyContent = (hasSearchOrFilter: boolean, emptyContent: React.ReactNode) => {
    if (hasSearchOrFilter) return <EmptyContent variant="nothing-found" />;
    if (emptyContent === undefined) return <EmptyContent variant="no-data" />;
    return emptyContent;
};

export const QueriesList = <T extends QueryListRow>({
    title,
    logo,
    search,
    filter,
    headerActions,
    isFilterActive,
    items,
    rowMinWidth,
    selectedRowId,
    editing,
    comparison,
    visibleFields,
    getRowActions,
    renderRow,
    onListItemClick,
    hasMore,
    loading,
    error,
    onLoadMore,
    renderLink,
    className,
    variant = 'default',
    emptyContent,
    hideSearchWhenEmpty = false,
}: QueriesListProps<T>) => {
    const [localSearch, setLocalSearch] = useState(() => ({
        value: search.value ?? '',
        fullSearch: search.fullSearch ?? false,
    }));
    const searchValue = search.value ?? localSearch.value;
    const fullSearch = search.fullSearch ?? localSearch.fullSearch;
    const handleSearchUpdate: QueryListSearchConfig['onUpdate'] = (data) => {
        setLocalSearch(data);
        search.onUpdate(data);
    };
    const fullSearchAvailable = search.fullSearchAvailable !== false;
    const showSearchResults = Boolean(fullSearchAvailable && fullSearch && searchValue.trim());
    const rowVariant = showSearchResults ? 'search' : 'default';
    const listKey = useListKey(items, rowVariant, Boolean(onLoadMore));

    const isPanel = variant !== 'default';
    const hasSearchOrFilter =
        Boolean(searchValue.trim()) || filter?.isChanged === true || isFilterActive === true;
    const hasError = error !== undefined && error !== null && typeof error !== 'boolean';
    const hideSearch =
        hideSearchWhenEmpty && !items.length && !loading && !hasSearchOrFilter && !hasError;
    const errorContent = hasError ? (
        <div className={block('error', {inline: items.length > 0})}>{error}</div>
    ) : null;
    const resolvedEmptyContent = isPanel
        ? getPanelEmptyContent(hasSearchOrFilter, emptyContent)
        : emptyContent;
    const rowStyle =
        rowMinWidth !== undefined && !showSearchResults
            ? ({
                  '--qp-lazy-list-item-min-width': `${rowMinWidth}px`,
                  '--qp-lazy-list-item-overflow': 'clip',
              } as React.CSSProperties)
            : undefined;
    const rows = (
        <RowsList
            key={listKey}
            className={hasError ? block('rows-with-error') : undefined}
            items={items}
            rowVariant={rowVariant}
            selectedRowId={selectedRowId}
            visibleFields={visibleFields}
            editing={editing}
            comparison={comparison}
            getRowActions={getRowActions}
            renderRow={renderRow}
            showFiltersHint={Boolean(filter) || isFilterActive === true}
            emptyContent={hasError ? errorContent : resolvedEmptyContent}
            hasMore={hasError ? false : hasMore}
            loading={loading}
            onLoadMore={onLoadMore}
            renderLink={renderLink}
            onItemClick={onListItemClick}
        />
    );

    return (
        <HistoryLayout
            variant={variant}
            className={block({panel: isPanel}, className)}
            title={title}
            logo={logo}
            header={
                !hideSearch && (
                    <HistoryHeader
                        variant={variant}
                        className={block('header')}
                        actions={
                            (headerActions || visibleFields) && (
                                <>
                                    {headerActions}
                                    {visibleFields && (
                                        <FieldsSelector
                                            buttonView={isPanel ? 'flat' : 'normal'}
                                            {...visibleFields}
                                        />
                                    )}
                                </>
                            )
                        }
                        search={searchValue}
                        fullSearch={fullSearch}
                        fullSearchAvailable={fullSearchAvailable}
                        hasClear={search.hasClear}
                        filter={filter}
                        onUpdate={handleSearchUpdate}
                    />
                )
            }
            footer={
                comparison && (
                    <HistoryComparisonActions
                        comparison={comparison}
                        className={block('comparison-actions')}
                    />
                )
            }
        >
            {items.length > 0 && errorContent}
            {isPanel ? (
                <div className={block('body', {'has-items': items.length > 0})} style={rowStyle}>
                    {rows}
                </div>
            ) : (
                rows
            )}
        </HistoryLayout>
    );
};
