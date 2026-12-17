import type {HistoryFilterConfig} from './historyFilter';
import type React from 'react';
import type {
    QueryListComparisonConfig,
    QueryListEditingConfig,
    QueryListItem,
    QueryListLinkRenderer,
    QueryListRowAction,
    QueryListRowRenderData,
    QueryListSearchConfig,
    QueryListVisibleFieldsConfig,
} from './queryList';
import type {QueryHistoryRow} from './history';

export type QueriesHistoryProps<T extends QueryHistoryRow = QueryHistoryRow> = {
    className?: string;
    title?: string;
    logo?: React.ReactNode;
    search: QueryListSearchConfig;
    filter?: HistoryFilterConfig;
    items: QueryListItem<T>[];
    /**
     * Minimum width in pixels for built-in history rows. Keeps row actions in view.
     */
    rowMinWidth?: number;
    selectedRowId?: T['id'];
    editing?: QueryListEditingConfig<T>;
    comparison?: QueryListComparisonConfig<T>;
    visibleFields?: QueryListVisibleFieldsConfig<T>;
    renderRowItem?: (data: QueryListRowRenderData<T>) => React.ReactNode;
    getRowActions?: (item: T) => QueryListRowAction<T>[];
    onListItemClick?: (item: QueryListItem<T>) => void;
    hasMore?: boolean;
    loading?: boolean;
    /**
     * Application-owned load error. Replaces empty content, or appears above existing rows.
     * Initial loading takes priority; automatic pagination pauses until the error is cleared.
     * Null, undefined and false mean no error. The application owns retry and retains items.
     */
    error?: React.ReactNode;
    onLoadMore?: () => void;
    renderLink?: QueryListLinkRenderer;
};
