import {BASE_ITEMS, min} from './QueriesHistory.stories.data';
import React, {useEffect, useState} from 'react';
import type {Meta, StoryObj} from '@storybook/react';
import {Alert, Button, SegmentedRadioGroup, Text} from '@gravity-ui/uikit';
import {HistoryGroupHeader, RowLink} from '../../components';
import {QueriesHistory, useQueryComparisonSelection} from './index';
import type {
    QueryListFieldKey,
    QueryListFilterConfig,
    QueryListItem,
    QueryListLinkRenderer,
    QueryListVisibleFieldsConfig,
} from '../../types/queryList';
import type {QueryHistoryRow} from '../../types/history';
import {action} from 'storybook/actions';

const LINK_ITEMS = BASE_ITEMS.map((item) =>
    'id' in item ? {...item, href: `/queries/${item.id}`} : item,
);

const PAGINATION_PAGES = [LINK_ITEMS.slice(0, 6), LINK_ITEMS.slice(6)];

const NARROW_HISTORY_START = Date.UTC(2024, 0, 15, 12, 0, 0);
const NARROW_HISTORY_ITEMS: QueryListItem<QueryHistoryRow>[] = [
    {
        id: 'five-minutes',
        title: 'Five-minute query',
        status: 'completed',
        engine: 'YQL',
        mode: 'Test',
        isPrivate: false,
        startTime: NARROW_HISTORY_START,
        endTime: NARROW_HISTORY_START + 5 * min,
        height: 52,
    },
    {
        id: 'three-hours',
        title: 'Three-hour query',
        status: 'completed',
        engine: 'YQL',
        mode: 'Test',
        isPrivate: true,
        startTime: NARROW_HISTORY_START,
        endTime: NARROW_HISTORY_START + 190 * min,
        height: 52,
    },
    {
        id: 'twenty-seven-hours',
        title: 'Twenty-seven-hour query',
        status: 'completed',
        engine: 'YQL',
        mode: 'Test',
        isPrivate: false,
        startTime: NARROW_HISTORY_START,
        endTime: NARROW_HISTORY_START + 1_635 * min,
        height: 52,
    },
];

type VisibleFields = QueryListVisibleFieldsConfig<QueryHistoryRow>['fields'];
const activeFields: QueryListFieldKey<QueryHistoryRow>[] = [
    'duration',
    'mode',
    'startTime',
    'engine',
    'isPrivate',
];
const fields: VisibleFields = [
    {
        id: 'duration',
        title: 'Duration',
    },
    {
        id: 'mode',
        title: 'Mode',
    },
    {
        id: 'startTime',
        title: 'Start time',
    },
    {
        id: 'engine',
        title: 'Engine',
    },
    {
        id: 'isPrivate',
        title: 'ACO',
    },
];

const filterFields: QueryListFilterConfig['fields'] = [
    {id: 'onlyMine', type: 'switch', title: 'My queries only', initialValue: true},
    {id: 'range', type: 'rangeDatePicker', title: 'Period'},
    {
        id: 'dialect',
        type: 'checkboxGroup',
        title: 'Dialect',
        initialValue: [],
        items: [
            {id: 'yql', title: 'YQL'},
            {id: 'sql', title: 'SQL'},
        ],
    },
];

const logFilterApply = action('onFilterApply');
const logFilterReset = action('onFilterReset');

const renderRouterLink: QueryListLinkRenderer = ({onClick, ...props}) => (
    <a
        {...props}
        data-router-link
        onClick={(event) => {
            onClick?.(event);

            if (
                event.defaultPrevented ||
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
            ) {
                return;
            }

            event.preventDefault();
            action('routerNavigate')(props.href);
        }}
    />
);

const meta: Meta<typeof QueriesHistory> = {
    title: 'Modules/QueriesHistory',
    component: QueriesHistory,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
    },
};

const operationFilterOptions = [
    {
        value: 'My',
        content: 'My',
    },
    {
        value: 'All',
        content: 'All',
    },
];

export default meta;
type Story = StoryObj<typeof QueriesHistory>;

const DefaultStory = ({width = 300}: {width?: number}) => {
    const [items, setItems] = useState([...LINK_ITEMS]);
    const [search, setSearch] = useState({value: '', fullSearch: false});
    const [visibleFields, setVisibleFields] =
        useState<QueryListFieldKey<QueryHistoryRow>[]>(activeFields);
    const {comparison, getComparisonActions} = useQueryComparisonSelection<QueryHistoryRow>({
        items,
        onCompare: action('onCompare'),
    });
    const [editingId, setEditingId] = useState<number | string | undefined>(undefined);

    const handleEditSubmit = (item: QueryHistoryRow, title: string) => {
        const index = items.findIndex((i) => 'id' in i && i.id === item.id);
        if (index < 0) return;

        const result = [...items];
        result[index] = {...result[index], title};
        setItems(result);
        setEditingId(undefined);
    };

    const handleEditCancel = () => {
        setEditingId(undefined);
    };

    const handleOnSearch = (data: {value: string; fullSearch: boolean}) => {
        setSearch(data);

        if (!data.value) {
            setItems(LINK_ITEMS);
            return;
        }

        const newItems = LINK_ITEMS.filter((item) => {
            if (!('id' in item)) return false;

            const title = item.title.toLowerCase();
            const query = item.query?.toLowerCase();
            const searchValue = data.value.toLowerCase();

            if (data.fullSearch) {
                return title.includes(searchValue) || query?.includes(searchValue);
            }

            return title.includes(searchValue);
        });
        setItems(newItems);
    };

    return (
        <div style={{width, height: 500}}>
            <QueriesHistory
                title="History"
                items={items}
                visibleFields={{value: visibleFields, fields, onChange: setVisibleFields}}
                search={{
                    value: search.value,
                    fullSearch: search.fullSearch,
                    hasClear: true,
                    onUpdate: handleOnSearch,
                }}
                filter={{
                    fields: filterFields,
                    onApply: logFilterApply,
                    onReset: logFilterReset('reset'),
                }}
                getRowActions={(row) => [
                    ...getComparisonActions(row),
                    {
                        text: 'Edit',
                        onClick: (item) => {
                            setEditingId(item.id);
                        },
                    },
                ]}
                comparison={comparison}
                editing={{
                    rowId: editingId,
                    onSubmit: handleEditSubmit,
                    onCancel: handleEditCancel,
                }}
                renderLink={renderRouterLink}
            />
        </div>
    );
};

const EmptyStory = () => {
    const [search, setSearch] = useState({value: '', fullSearch: false});

    return (
        <div style={{width: 300, height: 500}}>
            <QueriesHistory
                title="History"
                items={[]}
                search={{
                    value: search.value,
                    fullSearch: search.fullSearch,
                    hasClear: true,
                    onUpdate: setSearch,
                }}
            />
        </div>
    );
};

const WithHeaderStory = () => {
    const [search, setSearch] = useState({value: '', fullSearch: false});
    const [visibleFields, setVisibleFields] =
        useState<QueryListFieldKey<QueryHistoryRow>[]>(activeFields);

    return (
        <div style={{width: 300, height: 500}}>
            <QueriesHistory
                items={BASE_ITEMS}
                logo={<SegmentedRadioGroup options={operationFilterOptions} />}
                visibleFields={{value: visibleFields, fields, onChange: setVisibleFields}}
                filter={{
                    fields: filterFields,
                    onApply: logFilterApply,
                    onReset: logFilterReset('reset'),
                }}
                search={{
                    value: search.value,
                    fullSearch: search.fullSearch,
                    hasClear: true,
                    onUpdate: setSearch,
                }}
            />
        </div>
    );
};

const PaginatedStory = () => {
    const [items, setItems] = useState<QueryListItem<QueryHistoryRow>[]>(PAGINATION_PAGES[0]);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(false);

    const handleLoadMore = () => {
        const nextPage = PAGINATION_PAGES[page];

        if (loading || !nextPage) {
            return;
        }

        action('onLoadMore')(page);
        setLoading(true);

        window.setTimeout(() => {
            setItems((currentItems) => [...currentItems, ...nextPage]);
            setPage((currentPage) => currentPage + 1);
            setLoading(false);
        }, 1500);
    };

    return (
        <div style={{width: 300, height: 300}}>
            <QueriesHistory
                title="Paginated history"
                items={items}
                selectedRowId={2}
                loading={loading}
                hasMore={page < PAGINATION_PAGES.length}
                onLoadMore={handleLoadMore}
                search={{onUpdate: action('onSearchUpdate')}}
            />
        </div>
    );
};

const FullSearchUnavailableStory = () => {
    const [search, setSearch] = useState({value: 'Query', fullSearch: true});

    return (
        <div style={{width: 300, height: 500}}>
            <QueriesHistory
                title="Basic search only"
                items={LINK_ITEMS}
                search={{
                    ...search,
                    fullSearchAvailable: false,
                    hasClear: true,
                    onUpdate: (data) => {
                        action('onSearchUpdate')(data);
                        setSearch(data);
                    },
                }}
            />
        </div>
    );
};

const RouterLinksStory = () => {
    const [search, setSearch] = useState({value: '', fullSearch: false});

    return (
        <div style={{width: 500, height: 500}}>
            <QueriesHistory
                title="Router links"
                items={LINK_ITEMS}
                renderLink={renderRouterLink}
                search={{...search, hasClear: true, onUpdate: setSearch}}
            />
        </div>
    );
};

const CustomRowRendererStory = () => (
    <div style={{width: 300, height: 300}}>
        <QueriesHistory
            title="Custom row renderer"
            items={LINK_ITEMS.slice(0, 3)}
            renderLink={renderRouterLink}
            renderRowItem={({item, renderLink}) =>
                'header' in item ? (
                    <HistoryGroupHeader title={item.header} />
                ) : (
                    <RowLink href={item.href} renderLink={renderLink}>
                        <Text>{item.title}</Text>
                    </RowLink>
                )
            }
            search={{onUpdate: action('onSearchUpdate')}}
        />
    </div>
);

const NarrowDurationStory = () => (
    <div style={{width: 300, height: 300}}>
        <QueriesHistory
            title="Duration examples"
            items={NARROW_HISTORY_ITEMS}
            visibleFields={{value: activeFields, fields, onChange: action('onVisibleFieldsChange')}}
            search={{onUpdate: action('onSearchUpdate')}}
        />
    </div>
);

export const Default: Story = {render: () => <DefaultStory />};
export const Narrow: Story = {render: () => <DefaultStory width={240} />};

const comparisonRows = BASE_ITEMS.filter((item): item is QueryHistoryRow => 'id' in item);

const ComparisonExample = ({fullSearch = false}: {fullSearch?: boolean}) => {
    const [search, setSearch] = useState({value: fullSearch ? 'test_session' : '', fullSearch});
    const [result, setResult] = useState('');
    const value = search.value.toLowerCase();
    const items = comparisonRows.filter(
        (row) =>
            row.title.toLowerCase().includes(value) ||
            (search.fullSearch && row.query?.toLowerCase().includes(value)),
    );
    const {comparison, getComparisonActions, startComparison} = useQueryComparisonSelection({
        items,
        onCompare: ({original, modified}) => {
            setResult(`${original.title} → ${modified.title}`);
        },
    });

    return (
        <div style={{width: 420}}>
            <Button
                disabled={comparison.enabled}
                onClick={() => startComparison(comparisonRows[0], 'original')}
            >
                Use Query 1 as baseline
            </Button>
            <div style={{height: 450}}>
                <QueriesHistory
                    items={items}
                    search={{...search, hasClear: true, onUpdate: setSearch}}
                    comparison={comparison}
                    getRowActions={getComparisonActions}
                />
            </div>
            <output>{result}</output>
        </div>
    );
};

/** Choose either side from the row menu. The result shows the original query first. */
export const ComparisonSelection: Story = {render: () => <ComparisonExample />};

/** Pin Query 1, then search for SELECT 1 to choose Query 4 from a different result set. */
export const ComparisonInSearch: Story = {render: () => <ComparisonExample fullSearch />};

const ControlledComparisonExample = () => {
    const [selected, setSelected] = useState<QueryHistoryRow[]>([]);
    const [result, setResult] = useState('');
    const [search, setSearch] = useState({value: '', fullSearch: false});
    const items = comparisonRows.filter((row) =>
        row.title.toLowerCase().includes(search.value.toLowerCase()),
    );

    return (
        <div style={{width: 420}}>
            <div style={{height: 450}}>
                <QueriesHistory
                    items={items}
                    search={{...search, fullSearchAvailable: false, onUpdate: setSearch}}
                    getRowActions={() => [
                        {text: 'Start comparison', onClick: (row) => setSelected([row])},
                        {text: 'Show query text', onClick: (row) => setResult(row.query ?? '')},
                    ]}
                    comparison={{
                        enabled: selected.length > 0,
                        comparedRowIds: selected.map((row) => row.id),
                        onChange: (row, checked) => {
                            setSelected((current) =>
                                checked
                                    ? [...current.slice(-1), row]
                                    : current.filter((item) => item.id !== row.id),
                            );
                        },
                        onCancel: () => setSelected([]),
                        onCompare: () => {
                            setResult(selected.map((row) => row.title).join(' → '));
                            setSelected([]);
                        },
                    }}
                />
            </div>
            <output>{result}</output>
        </div>
    );
};

/** Use Start comparison in the menu. This example keeps the two most recent selections. */
export const ControlledComparison: Story = {render: () => <ControlledComparisonExample />};

export const Empty: Story = {render: () => <EmptyStory />};
export const InitialLoading: Story = {
    args: {
        title: 'Loading history',
        items: [],
        loading: true,
        search: {onUpdate: action('onSearchUpdate')},
    },
    decorators: [
        (StoryComponent) => (
            <div style={{width: 300, height: 500}}>
                <StoryComponent />
            </div>
        ),
    ],
};
export const Paginated: Story = {render: () => <PaginatedStory />};
export const LoadingMore: Story = {
    args: {
        title: 'Loading next page',
        items: LINK_ITEMS.slice(0, 3),
        loading: true,
        hasMore: true,
        onLoadMore: action('onLoadMore'),
        search: {onUpdate: action('onSearchUpdate')},
    },
    decorators: [
        (StoryComponent) => (
            <div style={{width: 300, height: 300}}>
                <StoryComponent />
            </div>
        ),
    ],
};
export const NarrowDuration: Story = {render: () => <NarrowDurationStory />};
export const FullSearchUnavailable: Story = {
    render: () => <FullSearchUnavailableStory />,
};
export const RouterLinks: Story = {render: () => <RouterLinksStory />};
export const CustomRowRenderer: Story = {render: () => <CustomRowRendererStory />};
export const WithHeader: Story = {render: () => <WithHeaderStory />};

// The application keeps successful data and owns retrying and clearing the error.
const LoadErrorStory = ({background = false}: {background?: boolean}) => {
    const [failed, setFailed] = useState(true);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!loading) return undefined;
        const timeout = window.setTimeout(() => {
            setFailed(false);
            setLoading(false);
        }, 800);
        return () => window.clearTimeout(timeout);
    }, [loading]);

    return (
        <div style={{width: 360, height: 500}}>
            <QueriesHistory
                items={background || !failed ? LINK_ITEMS : []}
                loading={loading}
                search={{onUpdate: action('onSearchUpdate')}}
                filter={{fields: filterFields, onApply: action('onFilterApply')}}
                error={
                    failed ? (
                        <Alert
                            theme="danger"
                            title={
                                background ? 'Could not refresh history' : 'Could not load history'
                            }
                            message={
                                background
                                    ? 'Previously loaded results are still available.'
                                    : 'Try loading the list again.'
                            }
                            actions={
                                <Button loading={loading} onClick={() => setLoading(true)}>
                                    Retry
                                </Button>
                            }
                        />
                    ) : undefined
                }
            />
        </div>
    );
};

export const InitialLoadError: Story = {render: () => <LoadErrorStory />};
export const BackgroundRefreshError: Story = {
    render: () => <LoadErrorStory background />,
};

export const HorizontalScroll: Story = {
    render: () => (
        <div style={{width: 280, height: 300}}>
            <QueriesHistory
                rowMinWidth={420}
                items={Array.from({length: 100}, (_, index) => ({
                    id: index + 1,
                    title: `Query ${index + 1} – Daily aggregate of completed transactions by region and account`,
                    status: 'completed' as const,
                    mode: 'Validation',
                    engine: 'SQL',
                    startTime: NARROW_HISTORY_START,
                    endTime: NARROW_HISTORY_START + 5 * min,
                    height: 52,
                }))}
                search={{onUpdate: action('onSearchUpdate')}}
                getRowActions={() => [{text: 'Duplicate', onClick: action('onDuplicate')}]}
            />
        </div>
    ),
};
