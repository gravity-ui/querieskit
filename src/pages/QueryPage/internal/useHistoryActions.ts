import type {VcsItem} from '../../../types/queriesVcs';
import {useEffect, useState} from 'react';
import {createComparisonSelection} from '../../../helpers/queryComparisonSelection';
import type {ComparisonState} from '../../../helpers/queryComparisonSelection';
import type {QueryHistoryRow} from '../../../types/history';
import type {NavigationCluster, NavigationItem} from '../../../types/navigation';
import type {QueriesSidebarProps} from '../../../types/queriesSidebar';
import type {QueryPageHistoryActions} from '../../../types/queryPage';
import type {SavedQuery} from '../../../types/savedQueries';
import type {TutorialHistoryRow} from '../../../types/tutorial';
import i18n from '../i18n';

type HistoryState<T extends QueryHistoryRow> = {
    editingId?: T['id'];
    selection?: ComparisonState<T>;
};

export function useHistoryActions<
    THistory extends QueryHistoryRow,
    TSaved extends SavedQuery,
    TNavigation extends NavigationItem,
    TCluster extends NavigationCluster,
    TTutorial extends TutorialHistoryRow,
    TVcs extends VcsItem,
>(
    tabs: QueriesSidebarProps<THistory, TSaved, TNavigation, TCluster, TTutorial, TVcs>['tabs'],
    actions?: QueryPageHistoryActions<THistory>,
) {
    const [states, setStates] = useState<Record<string, HistoryState<THistory>>>({});

    const [pendingDelete, setPendingDelete] = useState<{item: THistory; tabId: string}>();
    const canDelete = Boolean(
        pendingDelete &&
        actions?.onDelete &&
        tabs.some(
            (tab) => tab.type === 'history' && Boolean(tab.props) && tab.id === pendingDelete.tabId,
        ),
    );
    useEffect(() => {
        if (!canDelete) setPendingDelete(undefined);
    }, [canDelete]);

    useEffect(() => {
        const historyIds = new Set(
            tabs.filter((tab) => tab.type === 'history' && tab.props).map((tab) => tab.id),
        );
        setStates((current) => {
            const removed = Object.keys(current).filter((id) => !historyIds.has(id));
            if (!removed.length) return current;
            const next = {...current};
            removed.forEach((id) => delete next[id]);
            return next;
        });
    }, [tabs]);

    const updateState = (
        id: string,
        update: (state: HistoryState<THistory>) => HistoryState<THistory>,
    ) => {
        setStates((current) => ({
            ...current,
            [id]: update(current[id] ?? {}),
        }));
    };

    const historyTabs: typeof tabs = tabs.map((tab) => {
        if (tab.type !== 'history' || !tab.props) return tab;
        const {props} = tab;
        const state = states[tab.id];
        const onCompare = actions?.onCompare;
        const selection = createComparisonSelection<THistory>({
            items: props.items,
            state: state?.selection ?? null,
            update: (change) => {
                updateState(tab.id, (value) => {
                    let next = change(value.selection ?? null);
                    // The single-action menu always promotes the remaining row to baseline.
                    if (next && !actions?.chooseComparisonSide && next.side === 'modified') {
                        next = {...next, side: 'original'};
                    }

                    return {...value, selection: next};
                });
            },
            onCompare:
                !props.comparison && onCompare
                    ? ({original, modified}) => onCompare(original, modified, tab.id)
                    : undefined,
        });
        const resetEditing = () =>
            updateState(tab.id, (value) => ({...value, editingId: undefined}));
        const externalEditing = props.editing?.rowId !== undefined;
        const canRename = !externalEditing && Boolean(actions?.onRename || props.editing?.onSubmit);
        const editingId = state?.editingId;
        const editingRowExists = props.items.some(
            (item) => !('header' in item) && item.id === editingId,
        );

        return {
            ...tab,
            props: {
                ...props,
                getRowActions:
                    props.getRowActions ??
                    ((row: THistory) => [
                        {
                            text: i18n('action_rename'),
                            disabled: !canRename,
                            onClick: (item: THistory) => {
                                if (canRename) {
                                    updateState(tab.id, (value) => ({
                                        ...value,
                                        editingId: item.id,
                                    }));
                                }
                            },
                        },
                        ...(actions?.chooseComparisonSide
                            ? selection.getComparisonActions(row)
                            : [
                                  {
                                      text: i18n('action_select-for-compare'),
                                      disabled: Boolean(props.comparison) || !onCompare,
                                      onClick: (item: THistory) =>
                                          selection.startComparison(item, 'original'),
                                  },
                              ]),
                        {
                            text: i18n('action_delete'),
                            theme: 'danger' as const,
                            disabled: !actions?.onDelete,
                            onClick: (item: THistory) => {
                                if (actions?.onDelete) setPendingDelete({item, tabId: tab.id});
                            },
                        },
                    ]),
                editing: externalEditing
                    ? props.editing
                    : {
                          ...props.editing,
                          rowId: editingRowExists ? editingId : undefined,
                          onSubmit: (item: THistory, title: string) => {
                              if (actions?.onRename) actions.onRename(item, title, tab.id);
                              else props.editing?.onSubmit?.(item, title);
                              resetEditing();
                          },
                          onCancel: (item: THistory) => {
                              props.editing?.onCancel?.(item);
                              resetEditing();
                          },
                      },
                comparison: props.comparison ?? selection.comparison,
            },
        };
    });

    return {
        tabs: historyTabs,
        deleteConfirmation: {
            item: canDelete ? pendingDelete?.item : undefined,
            onCancel: () => setPendingDelete(undefined),
            onConfirm: () => {
                if (!canDelete || !pendingDelete) return;
                setPendingDelete(undefined);
                actions?.onDelete?.(pendingDelete.item, pendingDelete.tabId);
            },
        },
    };
}
