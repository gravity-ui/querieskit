// @vitest-environment jsdom
import React, {act} from 'react';
import {type Root, createRoot} from 'react-dom/client';
import {ThemeProvider} from '@gravity-ui/uikit';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {CellChart, type CellChartProps} from '../../src/components/CellChart';
import {getHistogram} from '../../src/components/CellChart/plot';

const chart = vi.hoisted(() =>
    vi.fn(({data}: {data: {xAxis: {categories: string[]}}}) => data.xAxis.categories.join(' / ')),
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
