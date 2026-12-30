// @vitest-environment jsdom
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe, expect, it} from 'vitest';
import {Thumbnail} from '../../src/components/CellChart/Thumbnail';
import type {CellChartProps} from '../../src/types/cellChart';

function render(props: CellChartProps) {
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(<Thumbnail {...props} />);

    return container;
}

describe('Thumbnail', () => {
    it.each(['line', 'area'] as const)('uses numeric X spacing for %s across gaps', (type) => {
        const chart = render({
            type,
            xValues: [10, 11, 12, 16, 18],
            series: [{name: 'Latency', data: [0, 5, null, 10, 5]}],
        });

        const lines = chart.querySelectorAll('polyline');
        expect(Array.from(lines, (line) => line.getAttribute('points'))).toStrictEqual([
            '0,27 16,14',
            '96,1 128,14',
        ]);
    });

    it('shows scatter points at their numeric coordinates without connecting gaps', () => {
        const chart = render({
            type: 'scatter',
            xValues: [10, 11, 12, 18],
            series: [{name: 'Latency', data: [10, 15, null, 20]}],
        });

        const points = chart.querySelectorAll('circle');
        expect(
            Array.from(points, (p) => [p.getAttribute('cx'), p.getAttribute('cy')]),
        ).toStrictEqual([
            ['0', '27'],
            ['16', '14'],
            ['128', '1'],
        ]);
        expect(chart.querySelector('polyline')).toBeNull();
    });

    it('centers a single scatter point between missing readings', () => {
        const chart = render({
            type: 'scatter',
            xValues: [1, 123, 130],
            series: [{name: 'Latency', data: [null, 20, null]}],
        });

        const point = chart.querySelector('circle');
        expect(point?.getAttribute('cx')).toBe('64');
        expect(point?.getAttribute('cy')).toBe('14');
    });

    it('draws horizontal bars on either side of zero and preserves empty categories', () => {
        const chart = render({
            type: 'bar-y',
            series: [{name: 'Balance', data: [-10, null, 30, null]}],
        });

        const bars = chart.querySelectorAll('rect');
        expect(
            Array.from(bars, (bar) => [
                bar.getAttribute('x'),
                bar.getAttribute('y'),
                bar.getAttribute('width'),
            ]),
        ).toStrictEqual([
            ['0', '21', '32'],
            ['32', '7', '96'],
        ]);
    });
});
