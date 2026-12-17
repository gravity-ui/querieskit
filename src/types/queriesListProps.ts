import type {HistoryFilterConfig} from './historyFilter';
import type React from 'react';
import type {QueryListPanelOptions} from './listPanel';
import type {
    QueryListComparisonConfig,
    QueryListEditingConfig,
    QueryListItem,
    QueryListLinkRenderer,
    QueryListRow,
    QueryListRowAction,
    QueryListRowRenderData,
    QueryListSearchConfig,
    QueryListVisibleFieldsConfig,
} from './queryList';

export type QueriesListProps<T extends QueryListRow> = QueryListPanelOptions & {
    className?: string;
    title: React.ReactNode;
    logo?: React.ReactNode;
    search: QueryListSearchConfig;
    filter?: HistoryFilterConfig;
    headerActions?: React.ReactNode;
    /** Additional filtering controlled by the consumer. */
    isFilterActive?: boolean;
    items: QueryListItem<T>[];
    /**
     * Minimum row width in pixels for panel lists outside full-text search.
     */
    rowMinWidth?: number;
    selectedRowId?: T['id'];
    editing?: QueryListEditingConfig<T>;
    comparison?: QueryListComparisonConfig<T>;
    visibleFields?: QueryListVisibleFieldsConfig<T>;
    getRowActions?: (item: T) => QueryListRowAction<T>[];
    renderRow: (data: QueryListRowRenderData<T>) => React.ReactNode;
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
