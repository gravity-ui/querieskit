import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Button, Flex, SegmentedRadioGroup, Text} from '@gravity-ui/uikit';
import type {Meta, StoryObj} from '@storybook/react';
import type {
    QueryResultColumn,
    QueryResultSortOrder,
    QueryResultsPaginationConfig,
} from '../../types/queryResults';
import {QueryResults} from './QueryResults';

type Order = {
    order: string;
    destination: string;
    items: number;
    amount: number;
};

const columns: QueryResultColumn<Order>[] = [
    {name: 'order', header: 'Order ID', type: ['DataType', 'Utf8']},
    {name: 'destination', header: 'Destination', type: ['DataType', 'Utf8']},
    {name: 'items', header: 'Items', type: ['DataType', 'Uint32']},
    {name: 'amount', header: 'Total, USD', type: ['DataType', 'Uint32']},
];
const sortableColumns = columns.map((column) => ({
    ...column,
    sortable: column.name === 'items' || column.name === 'amount',
}));
const cities = ['Oslo', 'Milan', 'Madrid', 'Vienna', 'Warsaw', 'Kyoto', 'Helsinki'];

function getOrder(index: number): Order {
    const items = 1 + ((index * 7) % 12);
    return {
        order: 'ORD-' + String(index + 1).padStart(6, '0'),
        destination: cities[index % cities.length],
        items,
        amount: items * (12 + ((index * 19) % 87)),
    };
}

const orders = Array.from({length: 23}, (_, index) => getOrder(index));

function sortOrders(sortOrder: QueryResultSortOrder[]) {
    return [...orders].sort((a, b) => {
        for (const {columnId, order} of sortOrder) {
            const field = columnId === 'items' ? 'items' : 'amount';
            const delta = a[field] - b[field];
            if (delta) {
                return delta * order;
            }
        }
        return 0;
    });
}

const descriptions = {
    none: 'All orders are supplied at once. The result has no page controls.',
    append: 'Load five more orders at a time. The final batch contains three orders.',
    unknown:
        'Only the cursor indicates whether more orders are available. The final batch ends the list.',
    client: 'Switch pages or change the page size. The application slices its local list of 23 orders.',
    server: 'Select a page. The current rows stay visible during the simulated server request.',
    large: 'Enter 500 in the page field and press Enter. Only the requested rows are generated from 10,000 orders.',
    sort: 'Sort all orders by Items or Total, then switch pages and transpose. Page boundaries still follow orders.',
    retry: 'The first page change fails. Retry to load the requested page without losing the previous rows.',
    custom: 'Previous and Next are application controls rendered through footerContent.',
    switch: 'Compare the same orders in three modes. Changing modes starts at the first order.',
};
type Scenario = keyof typeof descriptions;
type Mode = 'none' | 'append' | 'pages';
type Page = {page: number; pageSize: number};

const OrderTable = ({scenario}: {scenario: Scenario}) => {
    const [mode, setMode] = useState<Mode>('pages');
    const [current, setCurrent] = useState<Page>({
        page: 1,
        pageSize: scenario === 'large' ? 10 : 5,
    });
    const [pending, setPending] = useState<Page>();
    const [failed, setFailed] = useState<Page>();
    const failNextRequest = useRef(scenario === 'retry');
    const [sortOrder, setSortOrder] = useState<QueryResultSortOrder[]>([]);
    const [transposed, setTransposed] = useState(false);
    const sorted = useMemo(() => sortOrders(sortOrder), [sortOrder]);
    const {page, pageSize} = current;
    const total = scenario === 'large' ? 10000 : orders.length;
    const offset = (page - 1) * pageSize;
    const active = scenario === 'switch' ? mode : scenario;

    useEffect(() => {
        if (!pending) {
            return undefined;
        }
        const timer = setTimeout(() => {
            if (failNextRequest.current) {
                failNextRequest.current = false;
                setFailed(pending);
            } else {
                setCurrent(pending);
                setFailed(undefined);
            }
            setPending(undefined);
        }, 800);
        return () => clearTimeout(timer);
    }, [pending]);

    const changePage = (nextPage: number, nextSize: number) => {
        const next = {page: pageSize === nextSize ? nextPage : 1, pageSize: nextSize};
        if (scenario === 'server' || scenario === 'retry') {
            setPending(next);
        } else {
            setCurrent(next);
        }
    };

    let rows = sorted;
    let pagination: QueryResultsPaginationConfig | undefined;
    let footerContent: React.ReactNode;

    if (active === 'append' || active === 'unknown') {
        rows = sorted.slice(0, page * pageSize);
        pagination = {
            mode: 'load-more',
            hasMore: rows.length < total,
            onLoadMore: () => changePage(page + 1, pageSize),
        };
    } else if (active !== 'none') {
        rows =
            scenario === 'large' || scenario === 'server' || scenario === 'retry'
                ? Array.from({length: Math.min(pageSize, total - offset)}, (_, i) =>
                      getOrder(offset + i),
                  )
                : sorted.slice(offset, offset + pageSize);
        if (active === 'custom') {
            footerContent = (
                <Flex gap={3} alignItems="center">
                    <Button disabled={page === 1} onClick={() => changePage(page - 1, pageSize)}>
                        Previous
                    </Button>
                    <Text>
                        {offset + 1}–{offset + rows.length} of {total} orders
                    </Text>
                    <Button
                        disabled={offset + rows.length === total}
                        onClick={() => changePage(page + 1, pageSize)}
                    >
                        Next
                    </Button>
                </Flex>
            );
        } else {
            pagination = {
                mode: 'pages',
                page,
                pageSize,
                pageSizeOptions: scenario === 'large' ? [10, 25, 50] : [5, 10, 20],
                onChange: changePage,
                loading: Boolean(pending),
            };
        }
    }

    return (
        <Flex direction="column" gap={3}>
            <Text variant="header-1">Order history</Text>
            <Text color="secondary">{descriptions[scenario]}</Text>
            {scenario === 'switch' && (
                <SegmentedRadioGroup<Mode>
                    width="auto"
                    value={mode}
                    onUpdate={(next) => {
                        setMode(next);
                        setCurrent({page: 1, pageSize: 5});
                    }}
                >
                    <SegmentedRadioGroup.Option value="none">All rows</SegmentedRadioGroup.Option>
                    <SegmentedRadioGroup.Option value="append">
                        Append rows
                    </SegmentedRadioGroup.Option>
                    <SegmentedRadioGroup.Option value="pages">
                        Numbered pages
                    </SegmentedRadioGroup.Option>
                </SegmentedRadioGroup>
            )}
            <QueryResults
                columns={scenario === 'sort' ? sortableColumns : columns}
                rows={rows}
                rowKey={(row) => row.order}
                totalRows={active === 'unknown' ? undefined : total}
                hideRowCount={active === 'custom'}
                startIndex={active === 'custom' ? offset : undefined}
                pagination={pagination}
                sortOrder={sortOrder}
                onSort={
                    scenario === 'sort'
                        ? (next) => {
                              setSortOrder(next);
                              setCurrent({page: 1, pageSize});
                          }
                        : undefined
                }
                transposed={transposed}
                onTransposedChange={scenario === 'sort' ? setTransposed : undefined}
                footerContent={footerContent}
                toolbarContent={
                    failed &&
                    !pending && (
                        <Flex gap={2} alignItems="center">
                            <Text color="danger">Failed to load page {failed.page}</Text>
                            <Button onClick={() => setPending(failed)}>Retry</Button>
                        </Flex>
                    )
                }
            />
        </Flex>
    );
};

const meta = {
    title: 'Modules/QueryResults/Pagination',
    component: OrderTable,
    parameters: {layout: 'padded'},
    render: ({scenario}) => <OrderTable key={scenario} scenario={scenario} />,
} satisfies Meta<typeof OrderTable>;

export default meta;
type Story = StoryObj<typeof meta>;
export const WithoutPagination: Story = {args: {scenario: 'none'}};
export const LoadMore: Story = {args: {scenario: 'append'}};
export const LoadMoreUnknownTotal: Story = {args: {scenario: 'unknown'}};
export const ClientSide: Story = {args: {scenario: 'client'}};
export const ServerSide: Story = {args: {scenario: 'server'}};
export const LargeDataset: Story = {args: {scenario: 'large'}};
export const WithSortingAndTranspose: Story = {args: {scenario: 'sort'}};
export const LoadingAndRetry: Story = {args: {scenario: 'retry'}};
export const CustomPagination: Story = {args: {scenario: 'custom'}};
export const SwitchModes: Story = {args: {scenario: 'switch'}};
