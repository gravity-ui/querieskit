import type {CellChartProps} from '../../types/cellChart';

export type HistogramProps = Extract<CellChartProps, {type: 'histogram'}>;
export type TrendProps = Exclude<CellChartProps, {type: 'histogram' | 'pie' | 'heatmap'}>;

export function getIsValid(props: CellChartProps) {
    if (props.series.length === 0) {
        return false;
    }

    if (props.type === 'histogram') {
        return props.series.every(
            ({data}) =>
                data.length > 0 &&
                data.every(
                    ({from, to, count}, index) =>
                        Number.isFinite(to - from) &&
                        to > from &&
                        count >= 0 &&
                        Number.isFinite(count) &&
                        Number.isFinite(count / (to - from)) &&
                        (!index || data[index - 1].to <= from),
                ),
        );
    }

    if (props.type === 'pie') {
        const {data} = props.series[0];
        const total = data.reduce((sum, {value}) => sum + value, 0);
        return (
            props.series.length === 1 &&
            Number.isFinite(total) &&
            total > 0 &&
            data.every(({value}) => Number.isFinite(value) && value >= 0)
        );
    }

    if (props.type === 'heatmap') {
        const {data} = props.series[0];
        const positions = new Set<string>();
        return (
            props.series.length === 1 &&
            data.length > 0 &&
            data.every(({x, y, value}) => {
                const position = JSON.stringify([x, y]);
                if (positions.has(position) || !Number.isFinite(value)) {
                    return false;
                }
                positions.add(position);
                return true;
            })
        );
    }

    return getIsValidTrend(props);
}

function getIsValidTrend(props: TrendProps) {
    if (props.xValues) {
        // Gravity Charts sorts area points by X and keeps only the last value at each X.
        const valid = props.xValues.every((x, index, values) => {
            return (
                Number.isFinite(x) &&
                (props.type !== 'area' || index === 0 || x > values[index - 1])
            );
        });
        if (!valid) {
            return false;
        }
    }
    const size = props.xValues?.length ?? props.categories?.length ?? props.series[0].data.length;
    let hasValue = false;
    for (const {data} of props.series) {
        if (data.length !== size) {
            return false;
        }
        for (const value of data) {
            if (value === null) {
                continue;
            }
            if (!Number.isFinite(value)) {
                return false;
            }
            hasValue = true;
        }
    }

    return hasValue;
}

export function getColor(index: number) {
    const colors = ['#5282db', '#e58a32', '#21a58d', '#a16eda', '#de5372'];
    return colors[index % colors.length];
}

/** Both the thumbnail and expanded plots share domains across series. */
export function getHistogram(series: HistogramProps['series'], relative: boolean, log: boolean) {
    let minX = Infinity;
    let maxX = -Infinity;
    let maxY = 0;
    let minPositive = Infinity;
    const rows = series.map(({name, data}) => {
        const total = data.reduce((sum, bin) => sum + bin.count, 0);
        const bins = data.map(({from, to, count}) => {
            const frequency = relative && total > 0 ? count / total : count;
            const density = frequency / (to - from);
            minX = Math.min(minX, from);
            maxX = Math.max(maxX, to);
            maxY = Math.max(maxY, density);
            if (density > 0) {
                minPositive = Math.min(minPositive, density);
            }
            return {from, to, count, frequency, density};
        });
        return {name, bins};
    });
    const minY = log && maxY > 0 ? minPositive / 10 : 0;
    const x = (value: number) => (value - minX) / (maxX - minX);
    const height = (value: number) => {
        if (!value) {
            return 0;
        }
        if (log) {
            return (Math.log(value) - Math.log(minY)) / (Math.log(maxY) - Math.log(minY));
        }
        return value / maxY;
    };
    return {rows, minX, maxX, minY, maxY, x, height};
}

function getCategoryIndex(categories: Map<string, number>, label: string) {
    const index = categories.get(label);
    if (index !== undefined) {
        return index;
    }
    const next = categories.size;
    categories.set(label, next);
    return next;
}

export function getHeatmap(data: readonly {x: string; y: string; value: number}[]) {
    const xs = new Map<string, number>();
    const ys = new Map<string, number>();
    let min = Infinity;
    let max = -Infinity;
    for (const {value} of data) {
        min = Math.min(min, value);
        max = Math.max(max, value);
    }
    const cells = data.map(({x, y, value}) => {
        const intensity = max === min ? 1 : (value - min) / (max - min);
        return {
            x: getCategoryIndex(xs, x),
            y: getCategoryIndex(ys, y),
            value,
            color: `rgba(46, 108, 210, ${0.18 + 0.82 * intensity})`,
        };
    });
    return {xs: Array.from(xs.keys()), ys: Array.from(ys.keys()), cells};
}
