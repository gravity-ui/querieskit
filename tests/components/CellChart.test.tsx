// @vitest-environment jsdom
import React, {act} from 'react';
import {type Root, createRoot} from 'react-dom/client';
import {ThemeProvider} from '@gravity-ui/uikit';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {CellChart, type CellChartProps} from '../../src/components/CellChart';
import {getHistogram} from '../../src/components/CellChart/plot';

const chart = vi.hoisted(() =>
    vi.fn(
        ({data}: {data: {xAxis?: {categories?: string[]}}}) =>
            data.xAxis?.categories?.join(' / ') ?? null,
    ),
);

vi.mock('@gravity-ui/charts', () => ({Chart: chart}));

function failChart() {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    chart.mockImplementation(() => {
        throw new Error('Chart unavailable');
    });
}

const series = [
    {
        name: 'North',
        data: [
            {from: 0, to: 10, count: 40},
            {from: 10, to: 30, count: 40},
        ],
    },
    {
        name: 'South',
        data: [
            {from: 0, to: 10, count: 24},
            {from: 10, to: 30, count: 0},
        ],
    },
];

describe('getHistogram', () => {
    it('preserves area for equal frequencies across unequal intervals', () => {
        const {rows, x} = getHistogram(series, false, false);
        expect(rows[0].bins.map(({density}) => density)).toStrictEqual([4, 2]);
        expect(x(10)).toBeCloseTo(1 / 3);
    });

    it('normalizes each series by its own total', () => {
        const {rows} = getHistogram(series, true, false);
        expect(rows.map(({bins}) => bins.map(({frequency}) => frequency))).toStrictEqual([
            [0.5, 0.5],
            [1, 0],
        ]);
    });

    it('retains a finite baseline for all-zero series on a logarithmic scale', () => {
        const {height} = getHistogram(
            [{name: 'Empty', data: [{from: 0, to: 10, count: 0}]}],
            true,
            true,
        );
        expect(height(0)).toBe(0);
    });
});

describe('CellChart', () => {
    let container: HTMLDivElement;
    let root: Root;

    beforeEach(() => {
        globalThis.IS_REACT_ACT_ENVIRONMENT = true;
        vi.stubGlobal('matchMedia', (query: string) => ({
            matches: false,
            media: query,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            addListener: vi.fn(),
            removeListener: vi.fn(),
        }));
        vi.stubGlobal(
            'ResizeObserver',
            class {
                public observe() {}
                public unobserve() {}
                public disconnect() {}
            },
        );
        container = document.createElement('div');
        document.body.append(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        chart.mockReset();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    function render(props: CellChartProps) {
        act(() =>
            root.render(
                <ThemeProvider>
                    <CellChart {...props} fallback="Raw values" />
                </ThemeProvider>,
            ),
        );
    }

    it.each([{data: []}, {data: [null, null]}, {data: [1, null, NaN]}, {data: [Infinity, 2]}])(
        'falls back for invalid or missing values $data',
        ({data}) => {
            render({type: 'line', series: [{name: 'Visits', data}]});
            expect(container.textContent).toBe('Raw values');
        },
    );

    it('preserves category positions and ignores gaps in the line domain', () => {
        render({
            type: 'line',
            series: [
                {name: 'North', data: [null, 10, 20, null, null]},
                {name: 'South', data: [20, null, null, 10, 20]},
                {name: 'West', data: [null, null, null, null, null]},
            ],
        });

        const lines = container.querySelectorAll('polyline');
        expect(Array.from(lines, (line) => line.getAttribute('points'))).toStrictEqual([
            '32,27 64,1',
            '96,27 128,1',
        ]);
        expect(container.querySelector('circle')?.getAttribute('cx')).toBe('0');
    });

    it('closes the fill at the edges of each continuous area', () => {
        render({type: 'area', series: [{name: 'Visits', data: [5, 10, null, 10, 5]}]});

        const fills = container.querySelectorAll('polygon');
        expect(Array.from(fills, (fill) => fill.getAttribute('points'))).toStrictEqual([
            '0,27 0,14 32,1 32,27',
            '96,27 96,1 128,14 128,27',
        ]);
        expect(container.querySelectorAll('polyline')).toHaveLength(2);
    });

    it('leaves gaps between bars without dropping zero values', () => {
        render({type: 'bar', series: [{name: 'Visits', data: [0, null, 10, null]}]});

        const bars = container.querySelectorAll('rect');
        expect(Array.from(bars, (bar) => bar.getAttribute('x'))).toStrictEqual(['0', '64']);
    });

    it.each(['line', 'area'] as const)('shows isolated %s points in both views', (type) => {
        render({type, series: [{name: 'Visits', data: [null, 7, null]}]});
        expect(container.querySelector('circle')?.getAttribute('cx')).toBe('64');

        act(() => container.querySelector('button')?.click());
        expect(chart.mock.lastCall?.[0].data).toMatchObject({
            xAxis: {categories: ['1', '2', '3']},
            series: {
                data: [
                    {
                        type,
                        nullMode: 'skip',
                        data: [
                            {x: 0, y: null},
                            {x: 1, y: 7, marker: {states: {normal: {enabled: true}}}},
                            {x: 2, y: null},
                        ],
                    },
                ],
            },
        });
    });

    it('falls back to the cell text for overlapping intervals', () => {
        render({
            type: 'histogram',
            series: [
                {
                    name: 'Invalid',
                    data: [
                        {from: 0, to: 4, count: 22},
                        {from: 3, to: 6, count: 21},
                    ],
                },
            ],
        });
        expect(container.textContent).toBe('Raw values');
    });

    it('uses the fallback when the chart renderer fails and recovers after replacement', () => {
        failChart();
        render({type: 'line', series: [{name: 'Visits', data: [9, 10]}]});
        act(() => container.querySelector('button')?.click());
        expect(container.textContent).toBe('Raw values');
        render({type: 'histogram', series});
        expect(container.querySelector('button')).toBeTruthy();
    });

    it.each(['line', 'area', 'scatter'] as const)(
        'uses numeric X coordinates in expanded %s charts',
        (type) => {
            render({type, xValues: [1, 2, 100], series: [{name: 'Visits', data: [4, null, 9]}]});
            act(() => container.querySelector('button')?.click());
            const points =
                type === 'scatter'
                    ? [
                          {x: 1, y: 4},
                          {x: 100, y: 9},
                      ]
                    : [
                          {x: 1, y: 4},
                          {x: 2, y: null},
                          {x: 100, y: 9},
                      ];
            expect(chart.mock.lastCall?.[0].data).toMatchObject({
                xAxis: {type: 'linear'},
                series: {data: [{type, data: points}]},
            });
        },
    );

    it.each([
        {xValues: [1, 3, 2], data: [10, 30, null]},
        {xValues: [1, 1, 2], data: [5, 9, 10]},
    ])('falls back for an area with non-increasing X coordinates $xValues', ({xValues, data}) => {
        render({type: 'area', xValues, series: [{name: 'Sales', data}]});
        expect(container.textContent).toBe('Raw values');
    });

    it('keeps unordered and repeated numeric X coordinates for scatter', () => {
        render({type: 'scatter', xValues: [2, 1, 2], series: [{name: 'Sales', data: [5, 9, 10]}]});
        expect(container.querySelectorAll('circle')).toHaveLength(3);
    });

    it('uses the same scatter points for both X ranges when the outer readings are missing', () => {
        render({
            type: 'scatter',
            xValues: [0, 10, 11, 14, 100],
            series: [
                {name: 'North', data: [null, 8, 3, null, null]},
                {name: 'South', data: [null, null, null, 4, null]},
            ],
        });
        const points = container.querySelectorAll('circle');
        expect(Array.from(points, (point) => point.getAttribute('cx'))).toStrictEqual([
            '0',
            '32',
            '128',
        ]);
        act(() => container.querySelector('button')?.click());
        expect(chart.mock.lastCall?.[0].data).toMatchObject({
            series: {
                data: [
                    {
                        data: [
                            {x: 10, y: 8},
                            {x: 11, y: 3},
                        ],
                    },
                    {data: [{x: 14, y: 4}]},
                ],
            },
        });
    });

    it('uses the vertical axis for horizontal bar labels', () => {
        render({type: 'bar-y', categories: ['A', 'B'], series: [{name: 'Sales', data: [10, 20]}]});
        act(() => container.querySelector('button')?.click());
        expect(chart.mock.lastCall?.[0].data).toMatchObject({
            yAxis: [{type: 'category', categories: ['A', 'B']}],
            series: {
                data: [
                    {
                        type: 'bar-y',
                        data: [
                            {x: 10, y: 0},
                            {x: 20, y: 1},
                        ],
                    },
                ],
            },
        });
    });

    it('keeps heatmap coordinates aligned across repeated labels', () => {
        render({
            type: 'heatmap',
            series: [
                {
                    name: 'Sales',
                    data: [
                        {x: 'Mon', y: 'A', value: 1},
                        {x: 'Tue', y: 'A', value: 2},
                        {x: 'Mon', y: 'B', value: 3},
                    ],
                },
            ],
        });
        act(() => container.querySelector('button')?.click());
        expect(chart.mock.lastCall?.[0].data).toMatchObject({
            xAxis: {categories: ['Mon', 'Tue']},
            yAxis: [{categories: ['A', 'B']}],
            series: {
                data: [
                    {
                        type: 'heatmap',
                        data: [
                            {x: 0, y: 0, value: 1},
                            {x: 1, y: 0, value: 2},
                            {x: 0, y: 1, value: 3},
                        ],
                    },
                ],
            },
        });
    });

    it('passes named slices to the expanded pie chart', () => {
        const data = [
            {name: 'A', value: 30},
            {name: 'B', value: 70},
        ];
        render({type: 'pie', series: [{name: 'Sales', data}]});
        act(() => container.querySelector('button')?.click());
        expect(chart.mock.lastCall?.[0].data).toMatchObject({
            series: {data: [{type: 'pie', data}]},
        });
    });

    it.each([
        {type: 'line', xValues: [1, 2], series: [{name: 'Sales', data: [4]}]},
        {type: 'scatter', xValues: [NaN], series: [{name: 'Sales', data: [4]}]},
        {type: 'pie', series: [{name: 'Sales', data: [{name: 'A', value: 0}]}]},
        {
            type: 'pie',
            series: [
                {
                    name: 'Sales',
                    data: [
                        {name: 'A', value: -1},
                        {name: 'B', value: 2},
                    ],
                },
            ],
        },
        {
            type: 'heatmap',
            series: [
                {
                    name: 'Sales',
                    data: [
                        {x: 'A', y: 'B', value: 1},
                        {x: 'A', y: 'B', value: 2},
                    ],
                },
            ],
        },
    ] satisfies CellChartProps[])('falls back for invalid $type data', (props) => {
        render(props);
        expect(container.textContent).toBe('Raw values');
    });

    it('keeps repeated categories distinct when expanded', () => {
        render({
            type: 'line',
            series: [{name: 'Visits', data: [9, 10, 11]}],
            categories: ['Mon', 'Tue', 'Mon'],
        });
        act(() => container.querySelector('button')?.click());
        expect(document.querySelector('[role="dialog"]')?.textContent).toContain(
            '1 · Mon / 2 · Tue / 3 · Mon',
        );
    });

    it('recovers when only the categories change after a chart error', () => {
        const visits = [{name: 'Visits', data: [9, 10]}];
        failChart();
        render({type: 'line', series: visits, categories: ['Mon', 'Tue']});
        act(() => container.querySelector('button')?.click());
        expect(container.textContent).toBe('Raw values');

        chart.mockReset();
        render({type: 'line', series: visits, categories: ['Wed', 'Thu']});
        act(() => container.querySelector('button')?.click());
        expect(document.querySelector('[role="dialog"]')?.textContent).toContain('Wed / Thu');
    });

    it('distinguishes horizontal ticks for narrow time intervals', () => {
        render({
            type: 'histogram',
            series: [{name: 'Visits', data: [{from: 1700000000000, to: 1700000900000, count: 40}]}],
        });
        act(() => container.querySelector('button')?.click());
        const ticks = Array.from(
            document.querySelectorAll('[role="dialog"] svg text'),
            (node) => node.textContent,
        );
        expect(ticks).toEqual(
            expect.arrayContaining(['1700000000000', '1700000450000', '1700000900000']),
        );
    });

    it('opens a histogram and exposes interval values and per-series shares', () => {
        render({type: 'histogram', series});
        act(() => container.querySelector('button')?.click());
        const dialog = document.querySelector('[role="dialog"]');
        if (!dialog) {
            throw new Error('Missing chart dialog');
        }
        expect(dialog.textContent).toContain('North [0, 10) · 40');
        const relative = Array.from(dialog.querySelectorAll('label')).find((label) =>
            label.textContent?.includes('Relative frequencies'),
        );
        act(() => relative?.click());
        expect(dialog.textContent).toContain('South [0, 10) · 24 (100%)');
    });
});
