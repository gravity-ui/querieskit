import React from 'react';
import {
    QueriesHistory,
    QueryComparison,
    type QueryComparisonSelection,
    type QueryHistoryRow,
    useQueryComparisonSelection,
} from '../../src';

type Revision = QueryHistoryRow & {revision: number};

declare function openComparison(left: number, right: number): void;

export const History = ({items}: {items: Revision[]}) => {
    const selection: QueryComparisonSelection<Revision> = useQueryComparisonSelection({
        items,
        onCompare: ({original, modified}) => {
            openComparison(original.revision, modified.revision);
        },
    });

    return (
        <QueriesHistory
            items={items}
            search={{onUpdate: () => {}}}
            comparison={selection.comparison}
            getRowActions={selection.getComparisonActions}
        />
    );
};

export const viewer = <QueryComparison items={[]} readOnly loading actions={false} />;
export const copy = <QueryComparison items={[]} actions={{visibleActions: ['createQuery']}} />;
// @ts-expect-error Unknown actions are not toolbar commands.
export const invalid = <QueryComparison items={[]} actions={{visibleActions: ['remove']}} />;
