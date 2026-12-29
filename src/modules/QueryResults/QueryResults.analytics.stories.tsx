import React, {useEffect, useState} from 'react';
import {Flex, Text} from '@gravity-ui/uikit';
import type {Meta, StoryObj} from '@storybook/react';
import {CellChart} from '../../components/CellChart';
import type {
    QueryResultColumn,
    QueryResultFormatterSettings,
    QueryResultSortOrder,
    QueryResultsProps,
} from '../../types/queryResults';
import {QueryResults} from './QueryResults';

const services = ['Search', 'Checkout', 'Catalog', 'Payments', 'Delivery', 'Accounts'];
const regions = ['Dublin', 'Tokyo', 'Toronto', 'Sydney'];
const source = regions.flatMap((region, r) =>
    services.map((service, i) => {
        const id = r * services.length + i;
        const traffic = Array.from({length: 24}, (_, hour) =>
            Math.round(
                (85000 + 52000 * Math.sin((hour + r * 5) / 4) + 12800 * Math.cos(hour * (i + 1))) /
                    (i + 1),
            ),
        );
        const latency = [0, 20, 40, 60, 90, 130].map((from, bin) => ({
            from,
            to: [20, 40, 60, 90, 130, 180][bin],
            count: Math.round(1200 * Math.exp(-((bin - (id % 4)) ** 2) / 2)),
        }));
        return {
            id,
            service,
            region,
            requests: traffic.reduce((a, b) => a + b, 0),
            errorRate: (id * 2.3471 + 0.0168) % 3,
            traffic,
            latency,
        };
    }),
);
type Row = (typeof source)[number];
const columns: QueryResultColumn<Row>[] = [
    {name: 'service', header: 'Service', type: ['DataType', 'Utf8']},
    {name: 'region', header: 'Region', type: ['DataType', 'Utf8']},
    {name: 'requests', header: 'Requests', type: ['DataType', 'Uint64'], sortable: true},
    {name: 'errorRate', header: 'Errors, %', type: ['DataType', 'Double'], sortable: true},
    {name: 'traffic', header: 'Hourly traffic', type: ['ListType', ['DataType', 'Uint64']]},
    {name: 'latency', header: 'Latency, ms', type: ['DataType', 'Json']},
    {name: 'id', header: 'Service ID', type: ['DataType', 'Uint32']},
];
const defaultFields = columns.slice(0, -1).map(({name}) => name);
const renderCellContent: QueryResultsProps<Row>['renderCellContent'] = ({
    column,
    row,
    defaultContent,
}) => {
    const title = row.service + ' · ' + row.region;
    if (column.name === 'traffic') {
        return (
            <CellChart
                title={title + ' · Hourly requests'}
                type="area"
                categories={row.traffic.map((_, i) => i + ':00')}
                series={[{name: 'Requests', data: row.traffic}]}
                fallback={defaultContent}
            />
        );
    }
    if (column.name === 'latency') {
        return (
            <CellChart
                title={title + ' · Latency'}
                type="histogram"
                series={[{name: 'Latency, ms', data: row.latency}]}
                fallback={defaultContent}
            />
        );
    }
    return undefined;
};

function getPage(page: number, pageSize: number, sortOrder: QueryResultSortOrder[]) {
    const sorted = [...source].sort((a, b) => {
        for (const {columnId, order} of sortOrder) {
            const field = columnId === 'requests' ? 'requests' : 'errorRate';
            const delta = a[field] - b[field];
            if (delta) return delta * order;
        }
        return a.id - b.id;
    });
    return sorted.slice((page - 1) * pageSize, page * pageSize);
}

const Analytics = ({remote = false}: {remote?: boolean}) => {
    const [transposed, setTransposed] = useState(false);
    const [fields, setFields] = useState(defaultFields);
    const [settings, setSettings] = useState<QueryResultFormatterSettings>({
        numberFormat: {precision: 2, useGrouping: true, locale: 'en-US'},
        numberAlign: 'right',
    });
    const [request, setRequest] = useState({
        page: 1,
        pageSize: 6,
        sortOrder: [] as QueryResultSortOrder[],
    });
    const [response, setResponse] = useState(request);
    useEffect(() => {
        if (!remote || response === request) return undefined;
        // Simulate a cancellable request. Keep the last complete page visible while pending.
        const timer = setTimeout(() => setResponse(request), 750);
        return () => clearTimeout(timer);
    }, [remote, request, response]);
    const current = remote ? response : request;
    return (
        <Flex direction="column" gap={3}>
            <Text variant="header-1">Service health · Last 24 hours</Text>
            <Text color="secondary">
                {remote
                    ? 'Switch pages to simulate a server request. Previous rows stay visible until it completes.'
                    : 'Sort by requests or error rate. Open a chart to inspect hourly traffic or latency intervals.'}
            </Text>
            <QueryResults
                columns={columns}
                rows={getPage(current.page, current.pageSize, current.sortOrder)}
                totalRows={source.length}
                rowKey={(row) => row.id}
                sortOrder={current.sortOrder}
                onSort={(sortOrder) => setRequest({...request, sortOrder, page: 1})}
                transposed={transposed}
                onTransposedChange={setTransposed}
                formatterSettings={settings}
                formatterControls={{onChange: setSettings, groups: ['numbers', 'copy']}}
                columnVisibility={{value: fields, defaultValue: defaultFields, onChange: setFields}}
                pagination={{
                    mode: 'pages',
                    page: current.page,
                    pageSize: current.pageSize,
                    pageSizeOptions: [6, 12, 24],
                    loading: current !== request,
                    onChange: (page, pageSize) =>
                        setRequest({
                            ...request,
                            page: pageSize === current.pageSize ? page : 1,
                            pageSize,
                        }),
                }}
                getFormattedValue={({row, column}) => {
                    if (column.name !== 'latency' && column.name !== 'traffic') {
                        return undefined;
                    }
                    // Both example payloads contain only fixed keys and numbers.
                    const text = JSON.stringify(row[column.name]);
                    return {html: text, text};
                }}
                getCellOptions={({column}) => ({
                    disableTextExpansion: column.name === 'traffic' || column.name === 'latency',
                })}
                renderCellContent={renderCellContent}
            />
        </Flex>
    );
};
const meta = {
    title: 'Modules/QueryResults/Analytics',
    component: Analytics,
    parameters: {layout: 'padded'},
} satisfies Meta<typeof Analytics>;
export default meta;
type Story = StoryObj<typeof meta>;
export const LocalPages: Story = {};
export const ServerPages: Story = {args: {remote: true}};

export const PerCellTextExpansion: Story = {
    render: () => (
        <Flex direction="column" gap={3}>
            <Text color="secondary">
                Open the Search chart or expand the Checkout list. Both cells copy all 24 readings.
            </Text>
            <QueryResults
                columns={columns.filter(({name}) => name === 'service' || name === 'traffic')}
                rows={source.slice(0, 2)}
                rowKey={(row) => row.id}
                maxVisibleLines={2}
                getFormattedValue={({row, column}) => {
                    if (column.name !== 'traffic') {
                        return undefined;
                    }
                    const text = JSON.stringify(row.traffic, null, 2);
                    return {html: text, text};
                }}
                getCellOptions={({row, column}) => ({
                    disableTextExpansion: column.name === 'traffic' && row.service === 'Search',
                })}
                renderCellContent={(context) =>
                    context.row.service === 'Search' ? renderCellContent(context) : undefined
                }
            />
        </Flex>
    ),
};
