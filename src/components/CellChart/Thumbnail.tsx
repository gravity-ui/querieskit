import React from 'react';
import type {CellChartProps} from '../../types/cellChart';
import {type TrendProps, getColor, getHistogram} from './plot';

function renderTrend({type, series}: TrendProps) {
    const size = series[0].data.length;
    let min = type === 'line' ? Infinity : 0;
    let max = type === 'line' ? -Infinity : 0;
    for (const {data} of series) {
        for (const value of data) {
            min = Math.min(min, value);
            max = Math.max(max, value);
        }
    }
    const y = (value: number) => (max === min ? 14 : 27 - ((value - min) / (max - min)) * 26);
    return series.map(({data}, index) => {
        const color = getColor(index);
        if (type === 'bar') {
            const width = 128 / size;
            return data.map((value, i) => (
                <rect
                    key={i}
                    x={width * (i + (0.8 * index) / series.length)}
                    width={(width * 0.8) / series.length}
                    y={Math.min(y(value), y(0))}
                    height={Math.abs(y(value) - y(0))}
                    fill={color}
                />
            ));
        }
        if (size === 1) {
            return <circle key={index} cx={64} cy={y(data[0])} r={2} fill={color} />;
        }
        const points = data.map((value, i) => `${(i * 128) / (size - 1)},${y(value)}`).join(' ');
        return (
            <g key={index}>
                {type === 'area' && (
                    <polygon
                        points={`0,${y(0)} ${points} 128,${y(0)}`}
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
}

export const Thumbnail = (props: CellChartProps) => {
    if (props.type !== 'histogram') {
        return (
            <svg viewBox="0 0 128 28" aria-hidden>
                {renderTrend(props)}
            </svg>
        );
    }

    const {rows, x, height} = getHistogram(props.series, false, false);
    return (
        <svg viewBox="0 0 128 28" aria-hidden>
            {rows.map(({bins}, index) =>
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
            )}
        </svg>
    );
};
