import React, {useState} from 'react';
import {Checkbox, Flex, Text} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import i18n from './i18n';
import {type HistogramProps, getColor, getHistogram} from './plot';

import './Histogram.scss';

const block = cn('qp-cell-histogram');
const format = (value: number) => String(Number(value.toPrecision(4)));

export const Histogram = ({series}: HistogramProps) => {
    const [grid, setGrid] = useState(true);
    const [log, setLog] = useState(false);
    const [relative, setRelative] = useState(false);
    const [hint, setHint] = useState('');
    const {rows, minX, maxX, minY, maxY, x, height} = getHistogram(series, relative, log);
    const midpoint = minX + (maxX - minX) / 2;
    const ticks = [minX, midpoint, maxX];
    const rounded = ticks.map(format);
    const labels = new Set(rounded).size === ticks.length ? rounded : ticks.map(String);

    return (
        <Flex direction="column" gap={3} className={block()}>
            <Flex gap={4} wrap="wrap">
                <Checkbox checked={grid} onUpdate={setGrid}>
                    {i18n('field_grid')}
                </Checkbox>
                <Checkbox checked={log} onUpdate={setLog}>
                    {i18n('field_log')}
                </Checkbox>
                <Checkbox checked={relative} onUpdate={setRelative}>
                    {i18n('field_relative')}
                </Checkbox>
            </Flex>
            <Text color="secondary">
                {i18n(relative ? 'context_relative' : 'context_density')}{' '}
                {log && i18n('context_log')}
            </Text>
            {rows.map(({name, bins}, index) => {
                const color = getColor(index);
                return (
                    <div key={index}>
                        <Flex alignItems="center" gap={2}>
                            <span className={block('swatch')} style={{background: color}} />
                            <Text variant="subheader-1">{name}</Text>
                        </Flex>
                        <svg viewBox="0 0 640 182" className={block('plot')} aria-label={name}>
                            {[0, 0.5, 1].map((fraction, tickIndex) => {
                                const y = 152 - fraction * 140;
                                const tick =
                                    log && minY > 0
                                        ? minY * (maxY / minY) ** fraction
                                        : fraction * maxY;
                                return (
                                    <g key={fraction}>
                                        {(grid || !fraction) && (
                                            <line
                                                x1={76}
                                                x2={634}
                                                y1={y}
                                                y2={y}
                                                stroke="var(--g-color-line-generic)"
                                            />
                                        )}
                                        {(maxY > 0 || !fraction) && (
                                            <text x={68} y={y + 4} textAnchor="end">
                                                {format(tick)}
                                            </text>
                                        )}
                                        <text
                                            x={76 + fraction * 558}
                                            y={174}
                                            textAnchor={
                                                (['start', 'middle', 'end'] as const)[fraction * 2]
                                            }
                                        >
                                            {labels[tickIndex]}
                                        </text>
                                    </g>
                                );
                            })}
                            {bins.map(({from, to, count, frequency, density}) => {
                                if (log && count === 0) {
                                    return null;
                                }
                                const share = relative ? ` (${format(frequency * 100)}%)` : '';
                                const label = `${name} [${from}, ${to}) · ${count}${share}`;
                                const barHeight = height(density) * 140;
                                const width = (x(to) - x(from)) * 558;
                                return (
                                    <g
                                        key={from}
                                        tabIndex={0}
                                        role="img"
                                        aria-label={label}
                                        onMouseEnter={() => setHint(label)}
                                        onMouseLeave={() => setHint('')}
                                        onFocus={() => setHint(label)}
                                        onBlur={() => setHint('')}
                                        className={block('bin')}
                                        transform={`translate(${76 + x(from) * 558}, 0)`}
                                    >
                                        <title>{label}</title>
                                        <rect
                                            width={width}
                                            y={12}
                                            height={140}
                                            fill="transparent"
                                        />
                                        <rect
                                            width={width}
                                            y={152 - barHeight}
                                            height={barHeight}
                                            fill={color}
                                        />
                                    </g>
                                );
                            })}
                        </svg>
                    </div>
                );
            })}
            <div className={block('hint')}>{hint}</div>
        </Flex>
    );
};
