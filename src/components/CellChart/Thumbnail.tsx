import React from 'react';
import type {CellChartProps} from '../../types/cellChart';
import {type TrendProps, getColor, getHistogram} from './plot';

function getXScale({type, series, xValues}: TrendProps) {
    if (!xValues) {
        const size = series[0].data.length;
        return (i: number) => (size === 1 ? 64 : (i * 128) / (size - 1));
    }

    let min = Infinity;
    let max = -Infinity;
    for (const [index, x] of xValues.entries()) {
        // The expanded scatter plot derives its domain from visible points only.
        if (type === 'scatter' && series.every(({data}) => data[index] === null)) {
            continue;
        }
        min = Math.min(min, x);
        max = Math.max(max, x);
    }

    return (i: number) => (min === max ? 64 : ((xValues[i] - min) / (max - min)) * 128);
}

function getSegments(data: readonly (number | null)[], x: (index: number) => number) {
    const segments: {x: number; value: number}[][] = [];
    data.forEach((value, i) => {
        if (value === null) {
            return;
        }
        if (i === 0 || data[i - 1] === null) {
            segments.push([]);
        }

        segments[segments.length - 1].push({x: x(i), value});
    });

    return segments;
}

function renderTrend(props: TrendProps) {
    const {type, series} = props;
    const size = series[0].data.length;
    const getX = getXScale(props);
    const includeZero = type !== 'line' && type !== 'scatter';
    let min = includeZero ? 0 : Infinity;
    let max = includeZero ? 0 : -Infinity;
    for (const {data} of series) {
        for (const value of data) {
            if (value === null) {
                continue;
            }
            min = Math.min(min, value);
            max = Math.max(max, value);
        }
    }
    const y = (value: number) => (max === min ? 14 : 27 - ((value - min) / (max - min)) * 26);
    return series.map(({data}, index) => {
        const color = getColor(index);
        if (type === 'scatter') {
            return data.map((value, i) => {
                if (value === null) {
                    return null;
                }
                return <circle key={i} cx={getX(i)} cy={y(value)} r={2} fill={color} />;
            });
        }
        if (type === 'bar' || type === 'bar-y') {
            const horizontal = type === 'bar-y';
            const band = (horizontal ? 28 : 128) / size;
            const thickness = (band * 0.8) / series.length;
            const position = horizontal
                ? (value: number) => (max === min ? 64 : ((value - min) / (max - min)) * 128)
                : y;
            const baseline = position(0);

            return data.map((value, i) => {
                if (value === null) {
                    return null;
                }

                const offset = (horizontal ? size - i - 1 : i) * band + index * thickness;
                const end = position(value);
                const start = Math.min(end, baseline);
                const length = Math.abs(end - baseline);

                return (
                    <rect
                        key={i}
                        x={horizontal ? start : offset}
                        width={horizontal ? length : thickness}
                        y={horizontal ? offset : start}
                        height={horizontal ? thickness : length}
                        fill={color}
                    />
                );
            });
        }

        return getSegments(data, getX).map((segment, segmentIndex) => {
            const first = segment[0];
            if (segment.length === 1) {
                return (
                    <circle
                        key={segmentIndex}
                        cx={first.x}
                        cy={y(first.value)}
                        r={2}
                        fill={color}
                    />
                );
            }

            const last = segment[segment.length - 1];
            const points = segment.map(({x, value}) => `${x},${y(value)}`).join(' ');
            return (
                <g key={segmentIndex}>
                    {type === 'area' && (
                        <polygon
                            points={`${first.x},${y(0)} ${points} ${last.x},${y(0)}`}
                            fill={color}
                            fillOpacity={0.25}
                        />
                    )}
                    <polyline
                        points={points}
                        fill="none"
                        stroke={color}
                        strokeWidth={1.6}
                        strokeLinejoin="round"
                    />
                </g>
            );
        });
    });
}

function renderChart(props: CellChartProps) {
    if (props.type !== 'histogram') {
        return renderTrend(props);
    }

    const {rows, x, height} = getHistogram(props.series, false, false);
    return rows.map(({bins}, index) =>
        bins.map(({from, to, density}) => (
            <rect
                key={from}
                x={128 * x(from)}
                width={128 * (x(to) - x(from))}
                y={28 * (1 - height(density))}
                height={28 * height(density)}
                fill={getColor(index)}
                fillOpacity={rows.length > 1 ? 0.55 : 0.9}
            />
        )),
    );
}

export const Thumbnail = (props: CellChartProps) => (
    <svg
        viewBox="0 0 128 28"
        overflow={props.type === 'scatter' ? 'visible' : undefined}
        aria-hidden
    >
        {renderChart(props)}
    </svg>
);
