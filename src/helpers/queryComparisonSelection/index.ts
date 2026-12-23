import {useState} from 'react';
import type {QueryHistoryRow} from '../../types/history';
import type {
    QueryComparisonSelection,
    QueryComparisonSelectionParams,
} from '../../types/queriesHistory';
import type {QueryComparisonSide} from '../../types/queryList';
import i18n from './i18n';

export type ComparisonState<T> = {
    pinned: T;
    side: QueryComparisonSide;
    other?: T;
} | null;

type SelectionParams<T extends QueryHistoryRow> = {
    state: ComparisonState<T>;
    update: (change: (current: ComparisonState<T>) => ComparisonState<T>) => void;
    items?: QueryComparisonSelectionParams<T>['items'];
    onCompare?: QueryComparisonSelectionParams<T>['onCompare'];
};

/**
 * Bind the same pair selection to a standalone history or a page's per-tab state.
 */
export function createComparisonSelection<T extends QueryHistoryRow>(
    params: SelectionParams<T>,
): QueryComparisonSelection<T> {
    const {state, update, items, onCompare} = params;
    const startComparison = (item: T, side: QueryComparisonSide) => {
        if (onCompare) {
            update(() => ({pinned: item, side}));
        }
    };
    const reset = () => update(() => null);
    const resolveRow = (row: T) => {
        return items?.find((item): item is T => !('header' in item) && item.id === row.id) ?? row;
    };
    const canCompare = Boolean(state?.other && onCompare);

    return {
        startComparison,
        canCompare,
        getComparisonActions: () => [
            {
                text: i18n('action_choose-baseline'),
                disabled: !onCompare,
                onClick: (item) => startComparison(item, 'original'),
            },
            {
                text: i18n('action_compare-with-baseline'),
                disabled: !onCompare,
                onClick: (item) => startComparison(item, 'modified'),
            },
        ],
        comparison: {
            enabled: Boolean(state),
            pinned: state ? {id: state.pinned.id, side: state.side} : undefined,
            comparedRowIds: state
                ? [state.pinned.id, ...(state.other ? [state.other.id] : [])]
                : [],
            onChange: (item, checked) => {
                update((current) => {
                    if (!current) {
                        return null;
                    }

                    const {pinned, side, other} = current;
                    if (checked) {
                        if (item.id === pinned.id || item.id === other?.id) {
                            return current;
                        }

                        return {pinned, side, other: item};
                    }
                    if (item.id === pinned.id) {
                        return other
                            ? {pinned: other, side: side === 'original' ? 'modified' : 'original'}
                            : null;
                    }

                    return item.id === other?.id ? {pinned, side} : current;
                });
            },
            onCancel: reset,
            onCompare: () => {
                if (!state?.other || !onCompare) {
                    return;
                }

                const pinned = resolveRow(state.pinned);
                const other = resolveRow(state.other);
                onCompare(
                    state.side === 'original'
                        ? {original: pinned, modified: other}
                        : {original: other, modified: pinned},
                );
                reset();
            },
        },
    };
}

export function useQueryComparisonSelection<T extends QueryHistoryRow = QueryHistoryRow>(
    params: QueryComparisonSelectionParams<T>,
): QueryComparisonSelection<T> {
    const [state, update] = useState<ComparisonState<T>>(null);

    return createComparisonSelection({...params, state, update});
}
