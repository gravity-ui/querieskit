import React, {useMemo, useState} from 'react';
import {Flex, Text} from '@gravity-ui/uikit';
import type {Meta, StoryObj} from '@storybook/react';
import {convertPerspectiveChart} from '../../helpers/convertPerspectiveChart';
import {QueryResults} from '../../modules/QueryResults';
import type {QueryResultColumn, QueryResultSortOrder} from '../../types/queryResults';
import {CellChart} from './CellChart';

const meta: Meta<typeof CellChart> = {
    title: 'Components/CellChart',
    component: CellChart,
    parameters: {layout: 'padded'},
};
export default meta;
type Story = StoryObj<typeof CellChart>;

const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const series = [
    {name: 'This week', data: [352, 410, 532, 477, 490, 180, 122]},
    {name: 'Last week', data: [297, 397, 406, 450, 435, 201, 111]},
];

export const WeeklyTraffic: Story = {
    args: {type: 'line', title: 'Daily visitors', series, categories: week},
};

export const MissingValues: Story = {
    render: () => (
        <Flex direction="column" gap={3}>
            <Text variant="subheader-2">Hourly change in requests</Text>
            <Text color="secondary">
                Gaps mark missing readings. Open a chart to compare both services by hour.
            </Text>
            <Flex gap={5} wrap="wrap">
                {(['line', 'area', 'bar'] as const).map((type) => (
                    <Flex key={type} direction="column" gap={1}>
                        <Text>{type}</Text>
                        <CellChart
                            type={type}
                            title={`Hourly change in requests (${type})`}
                            series={[
                                {
                                    name: 'Search',
                                    data: [0, 7, -5, null, -12, 8, 5, -11, null, 12, -10, 1],
                                },
                                {
                                    name: 'Checkout',
                                    data: [null, 3, 5, 6, null, 9, null, 1, 4, 7, 8, null],
                                },
                            ]}
                        />
                    </Flex>
                ))}
            </Flex>
        </Flex>
    ),
};

export const UnequalIntervals: Story = {
    args: {
        type: 'histogram',
        title: 'Response time (ms)',
        series: [
            {
                name: 'Search',
                data: [
                    {from: 0, to: 10, count: 53},
                    {from: 10, to: 20, count: 82},
                    {from: 20, to: 40, count: 46},
                    {from: 40, to: 80, count: 4},
                    {from: 80, to: 160, count: 0},
                ],
            },
            {
                name: 'Checkout',
                data: [
                    {from: 0, to: 10, count: 27},
                    {from: 10, to: 20, count: 71},
                    {from: 20, to: 40, count: 108},
                    {from: 40, to: 80, count: 42},
                    {from: 80, to: 160, count: 5},
                ],
            },
        ],
    },
};

export const PresentationModes: Story = {
    render: () => (
        <Flex direction="column" gap={4}>
            <Text variant="subheader-2">Weekly traffic</Text>
            <Text color="secondary">
                Click a preview or press Enter to inspect the daily values.
            </Text>
            <Flex gap={5} wrap="wrap">
                {(['line', 'area', 'bar'] as const).map((type) => (
                    <Flex key={type} direction="column" gap={1}>
                        <Text>{type}</Text>
                        <CellChart
                            type={type}
                            series={series}
                            categories={week}
                            title="Daily visitors"
                        />
                    </Flex>
                ))}
            </Flex>
        </Flex>
    ),
};

const hosts = Array.from({length: 1000}, (_, i) => ({
    host: 'worker-' + String(i + 1).padStart(4, '0'),
    load: Array.from({length: 24}, (_value, hour) =>
        Math.round(44 + 21 * Math.sin(hour / 3 + i) + 13 * Math.cos(i * hour)),
    ),
}));
const columns: QueryResultColumn<(typeof hosts)[number]>[] = [
    {name: 'host', header: 'Host', type: ['DataType', 'Utf8'], sortable: true},
    {name: 'load', header: 'CPU (%) · 24 h', type: ['ListType', ['DataType', 'Int32']]},
];

const Hosts = () => {
    const [transposed, setTransposed] = useState(false);
    const [sortOrder, setSortOrder] = useState<QueryResultSortOrder[]>([]);
    const rows = useMemo(
        () => (sortOrder[0]?.order === -1 ? [...hosts].reverse() : hosts),
        [sortOrder],
    );

    return (
        <Flex direction="column" gap={3}>
            <Text variant="subheader-2">CPU history across 1,000 hosts</Text>
            <Text color="secondary">
                Scroll to load previews, sort hosts or transpose the result. Copy a cell to get all
                24 readings.
            </Text>
            <QueryResults
                columns={columns}
                rows={rows}
                rowKey={(row) => row.host}
                sortOrder={sortOrder}
                onSort={setSortOrder}
                transposed={transposed}
                onTransposedChange={setTransposed}
                getFormattedValue={({row, column}) => {
                    if (column.name === 'load') {
                        const text = JSON.stringify(row.load);
                        return {text, html: text};
                    }
                    return undefined;
                }}
                renderCellContent={({row, column, defaultContent}) => {
                    if (column.name === 'load') {
                        return (
                            <CellChart
                                type="area"
                                title={row.host}
                                series={[{name: 'CPU (%)', data: row.load}]}
                                fallback={defaultContent}
                            />
                        );
                    }
                    return undefined;
                }}
            />
        </Flex>
    );
};

export const ThousandRows: Story = {render: () => <Hosts />};

const examples = [
    {
        plugin: 'X/Y Line',
        payload: [
            {x: 1, y: 3},
            {x: 2, y: 7},
            {x: 3, y: 5},
            {x: 4, y: 9},
            {x: 5, y: 6},
        ],
    },
    {
        plugin: 'X Bar',
        payload: [
            {x: 'А', y: 42},
            {x: 'Б', y: 78},
            {x: 'В', y: 15},
        ],
    },
    {
        plugin: 'X/Y Scatter',
        payload: [
            {x: 10, y: 20},
            {x: 20, y: 45},
            {x: 30, y: 35},
            {x: 40, y: 60},
        ],
    },
    {
        plugin: 'Y Area',
        payload: [
            {x: 1, y: 10},
            {x: 2, y: 25},
            {x: 3, y: 18},
            {x: 4, y: 40},
        ],
    },
    {
        plugin: 'Pie',
        payload: [
            {category: 'A', value: 30},
            {category: 'B', value: 50},
            {category: 'C', value: 20},
        ],
    },
    {
        plugin: 'Heatmap',
        payload: [
            {value: 10, x: 1, y: 1},
            {value: 5, x: 2, y: 1},
            {value: 8, x: 1, y: 2},
            {value: 3, x: 2, y: 2},
        ],
    },
].map(({plugin, payload}) => {
    const chart = {config: JSON.stringify({plugin}), payload};
    return {plugin, chart, result: convertPerspectiveChart(chart)};
});

export const PerspectiveCharts: Story = {
    render: () => (
        <Flex direction="column" gap={3}>
            <Text variant="subheader-2">Charts from tagged result cells</Text>
            <Text color="secondary">
                Open each preview to inspect its data. Copy a chart cell to get the original config
                and payload.
            </Text>
            <QueryResults
                rows={examples}
                rowKey={(row) => row.plugin}
                columns={[
                    {name: 'plugin', header: 'Perspective plugin', type: ['DataType', 'Utf8']},
                    {name: 'chart', header: 'Chart', type: ['DataType', 'Json']},
                ]}
                getCellOptions={({column, row}) => ({
                    disableTextExpansion: column.name === 'chart' && row.result.status === 'ready',
                })}
                getFormattedValue={({column, value}) => {
                    if (column.name !== 'chart') {
                        return undefined;
                    }
                    const text = JSON.stringify(value, null, 2);
                    return {
                        text,
                        html: text.replace(/&/g, '&amp;').replace(/</g, '&lt;'),
                        tag: 'perspective.chart',
                    };
                }}
                renderCellContent={({tag, isIncomplete, row, defaultContent}) => {
                    if (
                        tag !== 'perspective.chart' ||
                        isIncomplete ||
                        row.result.status !== 'ready'
                    ) {
                        return undefined;
                    }
                    return (
                        <CellChart
                            {...row.result.chart}
                            title={row.plugin}
                            fallback={defaultContent}
                        />
                    );
                }}
            />
        </Flex>
    ),
};
