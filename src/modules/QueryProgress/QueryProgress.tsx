import React, {Suspense, useCallback, useEffect, useMemo, useState} from 'react';
import {
    Circle,
    CircleCheck,
    CircleDashed,
    CircleMinus,
    CirclePlay,
    CircleXmark,
} from '@gravity-ui/icons';
import {Flex, Icon, Label, Loader, SegmentedRadioGroup} from '@gravity-ui/uikit';
import type {LabelProps} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';

import type {
    QueryGraphNodeStatus,
    QueryProgressProps,
    QueryProgressView,
} from '../../types/queryGraph';
import i18n from './i18n';

import './QueryProgress.scss';

const QueryGraph = React.lazy(() =>
    import('../../components/QueryGraph').then((module) => ({
        default: module.QueryGraph,
    })),
);
const QueryTimeline = React.lazy(() =>
    import('../QueryTimeline').then((module) => ({default: module.QueryTimeline})),
);
const EMPTY_TIMELINE_ITEMS: NonNullable<QueryProgressProps['timelineProps']>['items'] = [];
const block = cn('qp-query-progress');
const statuses: QueryGraphNodeStatus[] = [
    'not-started',
    'waiting',
    'running',
    'completed',
    'failed',
    'aborted',
];
const statusIcons = {
    'not-started': CircleDashed,
    waiting: Circle,
    running: CirclePlay,
    completed: CircleCheck,
    failed: CircleXmark,
    aborted: CircleMinus,
} satisfies Record<QueryGraphNodeStatus, typeof Circle>;

const statusThemes: Record<QueryGraphNodeStatus, LabelProps['theme']> = {
    'not-started': 'clear',
    waiting: 'normal',
    running: 'info',
    completed: 'success',
    failed: 'danger',
    aborted: 'normal',
};

export function QueryProgress({
    active = true,
    graphProps,
    timelineProps,
    view: controlledView,
    defaultView = 'graph',
    onViewChange,
    className,
}: QueryProgressProps) {
    const [uncontrolledView, setUncontrolledView] = useState(defaultView);
    const view = controlledView ?? uncontrolledView;
    const [hasOpenedGraph, setHasOpenedGraph] = useState(view === 'graph');
    const [hasOpenedTimeline, setHasOpenedTimeline] = useState(view === 'timeline');
    useEffect(() => {
        if (view === 'graph') setHasOpenedGraph(true);
        if (view === 'timeline') setHasOpenedTimeline(true);
    }, [view]);
    const counts = useMemo(() => {
        const result = Object.fromEntries(statuses.map((status) => [status, 0])) as Record<
            QueryGraphNodeStatus,
            number
        >;
        graphProps.nodes.forEach((node) => {
            if (node.kind === 'operation') result[node.status ?? 'not-started']++;
        });
        return result;
    }, [graphProps.nodes]);

    const updateView = useCallback(
        (value: string) => {
            const nextView = value as QueryProgressView;
            if (controlledView === undefined) setUncontrolledView(nextView);
            if (nextView === 'graph') setHasOpenedGraph(true);
            onViewChange?.(nextView);
        },
        [controlledView, onViewChange],
    );

    return (
        <Flex direction="column" className={block(null, className)}>
            <Flex alignItems="center" gap={4} className={block('toolbar')}>
                <SegmentedRadioGroup size="m" value={view} onUpdate={updateView}>
                    <SegmentedRadioGroup.Option value="graph">
                        {i18n('tab_graph')}
                    </SegmentedRadioGroup.Option>
                    <SegmentedRadioGroup.Option value="timeline">
                        {i18n('tab_timeline')}
                    </SegmentedRadioGroup.Option>
                </SegmentedRadioGroup>
                {view === 'graph' && (
                    <Flex gap={1} wrap className={block('statuses')}>
                        {statuses.map((status) => (
                            <Label
                                key={status}
                                size="xs"
                                theme={statusThemes[status]}
                                icon={<Icon data={statusIcons[status]} size={12} />}
                                value={counts[status]}
                            >
                                {i18n(`status_${status}`)}
                            </Label>
                        ))}
                    </Flex>
                )}
            </Flex>
            <div className={block('content')}>
                {(hasOpenedGraph || view === 'graph') && (
                    <div
                        className={block('view', {hidden: view !== 'graph'})}
                        hidden={view !== 'graph'}
                    >
                        <Suspense fallback={<Loader size="m" />}>
                            <QueryGraph
                                {...graphProps}
                                active={active && view === 'graph' && graphProps.active !== false}
                            />
                        </Suspense>
                    </div>
                )}
                {(hasOpenedTimeline || view === 'timeline') && (
                    <div
                        className={block('view', {timeline: true, hidden: view !== 'timeline'})}
                        hidden={view !== 'timeline'}
                    >
                        <Suspense fallback={<Loader size="m" />}>
                            <QueryTimeline
                                items={EMPTY_TIMELINE_ITEMS}
                                {...timelineProps}
                                active={
                                    active && view === 'timeline' && timelineProps?.active !== false
                                }
                            />
                        </Suspense>
                    </div>
                )}
            </div>
        </Flex>
    );
}
