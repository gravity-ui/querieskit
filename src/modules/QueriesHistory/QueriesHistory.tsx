import React from 'react';
import cn from 'bem-cn-lite';
import {EmptyContent} from '../../components/EmptyContent';
import {QueriesList} from '../../modules/QueriesList';
import type {QueryHistoryRow} from '../../types/history';
import {HistoryRowContent} from './internal/HistoryRowContent';
import './QueriesHistory.scss';
import i18n from './i18n';

export type {QueriesHistoryProps} from '../../types/queriesHistory';
import type {QueriesHistoryProps} from '../../types/queriesHistory';

const block = cn('qp-query-history');

export const QueriesHistory = <T extends QueryHistoryRow>({
    title,
    logo,
    search,
    filter,
    items,
    rowMinWidth,
    selectedRowId,
    editing,
    comparison,
    visibleFields,
    renderRowItem,
    getRowActions,
    onListItemClick,
    hasMore,
    loading,
    error,
    onLoadMore,
    renderLink,
    className,
}: QueriesHistoryProps<T>) => {
    return (
        <QueriesList
            variant="panel"
            hideSearchWhenEmpty
            emptyContent={
                <EmptyContent
                    variant="no-data"
                    title={i18n('title_no-queries')}
                    description={i18n('context_save-first-query')}
                />
            }
            className={block(null, className)}
            title={title || i18n('title_history')}
            logo={logo}
            search={search}
            filter={filter}
            items={items}
            rowMinWidth={renderRowItem ? undefined : rowMinWidth}
            selectedRowId={selectedRowId}
            visibleFields={visibleFields}
            editing={editing}
            comparison={comparison}
            getRowActions={getRowActions}
            renderRow={(data) =>
                renderRowItem ? (
                    renderRowItem(data)
                ) : (
                    <HistoryRowContent {...data} stickyActions={rowMinWidth !== undefined} />
                )
            }
            onListItemClick={onListItemClick}
            hasMore={hasMore}
            loading={loading}
            error={error}
            onLoadMore={onLoadMore}
            renderLink={renderLink}
        />
    );
};
