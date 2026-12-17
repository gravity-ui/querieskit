import type {QueryListRow, QueryListRowAction} from './queryList';

export type RowActionsMenuProps<T extends QueryListRow = QueryListRow> = {
    item: T;
    size?: 's' | 'm';
    actions?: QueryListRowAction<T>[];
};
