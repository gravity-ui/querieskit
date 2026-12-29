import type {PerspectiveChartResult} from '../types/perspectiveChart';

type Row = Record<string, unknown>;

const categoricalTypes = {
    'Y Line': 'line',
    'Y Area': 'area',
    'X Bar': 'bar-y',
    'Y Bar': 'bar',
} as const;

function isCategorical(plugin: string): plugin is keyof typeof categoricalTypes {
    return Object.prototype.hasOwnProperty.call(categoricalTypes, plugin);
}

function isSupportedPlugin(plugin: string) {
    return isCategorical(plugin) || ['Pie', 'Heatmap', 'X/Y Line', 'X/Y Scatter'].includes(plugin);
}

function isRecord(value: unknown): value is Row {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPayload(value: unknown): value is Row[] {
    if (!Array.isArray(value)) {
        return false;
    }
    for (const row of value) {
        if (!isRecord(row)) {
            return false;
        }
    }

    return true;
}

function isNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

function isLabel(value: unknown): value is string | number {
    return typeof value === 'string' || isNumber(value);
}

function isFieldList(value: unknown): value is string[] {
    return (
        Array.isArray(value) &&
        value.every((field) => typeof field === 'string' && field.length > 0)
    );
}

function hasPlugin(config: unknown): config is Row & {plugin: string} {
    return isRecord(config) && typeof config.plugin === 'string' && config.plugin.length > 0;
}

function parseConfig(config: unknown): unknown {
    if (typeof config !== 'string') {
        return config;
    }

    try {
        return JSON.parse(config);
    } catch {
        return undefined;
    }
}

function getFields(plugin: string, columns: string[] | undefined, groups: string[]) {
    if (isCategorical(plugin)) {
        if (groups.length > 1 || columns?.length === 0) {
            return undefined;
        }
        return [groups[0] ?? 'x', ...(columns ?? ['y'])];
    }
    if (groups.length > 0) {
        return undefined;
    }
    if (columns !== undefined) {
        const expected = plugin === 'Heatmap' ? 3 : 2;
        return columns.length === expected ? columns : undefined;
    }
    if (plugin === 'Heatmap') {
        return ['x', 'y', 'value'];
    }

    return plugin === 'Pie' ? ['category', 'value'] : ['x', 'y'];
}

function getSortedRows(payload: Row[], sort: unknown[], fields: string[]) {
    if (!sort.length) {
        return payload;
    }
    if (sort.length !== 1) {
        return 'unsupported-configuration';
    }
    const [rule] = sort;
    if (!isFieldList(rule) || rule.length !== 2) {
        return 'invalid-config';
    }
    const [field, direction] = rule;
    if (!fields.includes(field) || (direction !== 'asc' && direction !== 'desc')) {
        return 'unsupported-configuration';
    }
    const keys = payload.map((row) => row[field]);
    if (!keys.every(isLabel) || keys.some((key) => typeof key !== typeof keys[0])) {
        return 'invalid-data';
    }

    const order = direction === 'asc' ? 1 : -1;
    return keys
        .map((key, index) => ({key, row: payload[index]}))
        .sort(({key: a}, {key: b}) => {
            if (a === b) {
                return 0;
            }
            return a < b ? -order : order;
        })
        .map(({row}) => row);
}

function getPie(rows: Row[], [category, name]: string[]): PerspectiveChartResult {
    const data = [];
    let total = 0;
    for (const row of rows) {
        const label = row[category];
        const value = row[name];
        if (!isLabel(label) || !isNumber(value) || value < 0) {
            return {status: 'invalid-data'};
        }
        total += value;
        data.push({name: String(label), value});
    }
    if (!Number.isFinite(total) || total === 0) {
        return {status: 'invalid-data'};
    }

    return {status: 'ready', chart: {type: 'pie', series: [{name, data}]}};
}

function getHeatmap(rows: Row[], [xField, yField, name]: string[]): PerspectiveChartResult {
    const data = [];
    const seen = new Set<string>();
    for (const row of rows) {
        const x = row[xField];
        const y = row[yField];
        const value = row[name];
        if (!isLabel(x) || !isLabel(y) || !isNumber(value)) {
            return {status: 'invalid-data'};
        }
        const key = JSON.stringify([String(x), String(y)]);
        if (seen.has(key)) {
            return {status: 'invalid-data'};
        }
        seen.add(key);
        data.push({x: String(x), y: String(y), value});
    }

    return {status: 'ready', chart: {type: 'heatmap', series: [{name, data}]}};
}

function getTrend(
    plugin: string,
    rows: Row[],
    [dimension, ...measures]: string[],
    grouped: boolean,
): PerspectiveChartResult {
    const xValues = rows.map((row) => row[dimension]);
    const series = [];
    for (const name of measures) {
        const data = rows.map((row) => row[name]);
        if (!data.every((value) => value === null || isNumber(value))) {
            return {status: 'invalid-data'};
        }
        series.push({name, data});
    }
    if (!series.some(({data}) => data.some(isNumber))) {
        return {status: 'empty-data'};
    }
    if (isCategorical(plugin)) {
        if (!xValues.every(isLabel)) {
            return {status: 'invalid-data'};
        }
        const categories = xValues.map(String);
        // Repeated groups require Perspective aggregation, which this adapter cannot reproduce.
        if (grouped && new Set(categories).size !== categories.length) {
            return {status: 'unsupported-configuration'};
        }

        return {status: 'ready', chart: {type: categoricalTypes[plugin], series, categories}};
    }
    if (!xValues.every(isNumber)) {
        return {status: 'invalid-data'};
    }

    const type = plugin === 'X/Y Scatter' ? 'scatter' : 'line';
    return {status: 'ready', chart: {type, series, xValues}};
}

function getSplitTrend(
    plugin: string,
    rows: Row[],
    [group, measure]: string[],
    split: string,
): PerspectiveChartResult {
    if (!isCategorical(plugin)) {
        return {status: 'unsupported-configuration'};
    }

    const labels = new Set<string>();
    const bySeries = new Map<string, Map<string, number | null>>();
    let hasValue = false;
    for (const row of rows) {
        const category = row[group];
        const name = row[split];
        const value = row[measure];
        if (!isLabel(category) || !isLabel(name) || (value !== null && !isNumber(value))) {
            return {status: 'invalid-data'};
        }

        const label = String(category);
        const seriesName = String(name);
        let points = bySeries.get(seriesName);
        if (!points) {
            points = new Map();
            bySeries.set(seriesName, points);
        }
        if (points.has(label)) {
            return {status: 'unsupported-configuration'};
        }
        labels.add(label);
        points.set(label, value);
        hasValue ||= value !== null;
    }

    // Only expand a complete grid. A sparse payload could produce quadratically many points.
    if (labels.size * bySeries.size !== rows.length) {
        return {status: 'unsupported-configuration'};
    }
    if (!hasValue) {
        return {status: 'empty-data'};
    }
    const categories = [...labels];
    const series = Array.from(bySeries, ([name, points]) => ({
        name,
        data: categories.map((label) => points.get(label) ?? null),
    }));

    return {status: 'ready', chart: {type: categoricalTypes[plugin], series, categories}};
}

function resolveConfig(input: unknown) {
    const config = parseConfig(input);
    if (!hasPlugin(config)) {
        return 'invalid-config';
    }
    const {plugin, columns, group_by: groups = [], split_by: splits = [], sort = []} = config;
    if (!isSupportedPlugin(plugin)) {
        return 'unsupported-plugin';
    }
    if (
        Object.keys(config).some(
            (key) => !['plugin', 'columns', 'group_by', 'split_by', 'sort'].includes(key),
        )
    ) {
        return 'unsupported-configuration';
    }
    if (
        (columns !== undefined && !isFieldList(columns)) ||
        !isFieldList(groups) ||
        !isFieldList(splits) ||
        !Array.isArray(sort)
    ) {
        return 'invalid-config';
    }
    const fields = getFields(plugin, columns, groups);
    if (!fields || new Set(fields).size !== fields.length) {
        return 'unsupported-configuration';
    }

    if (
        splits.length > 0 &&
        (splits.length !== 1 ||
            groups.length !== 1 ||
            columns?.length !== 1 ||
            fields.includes(splits[0]))
    ) {
        return 'unsupported-configuration';
    }

    return {plugin, fields, groups, split: splits[0], sort};
}

/** Convert a decoded perspective.chart struct without modifying or aggregating its payload. */
export function convertPerspectiveChart(value: unknown): PerspectiveChartResult {
    if (!isRecord(value)) {
        return {status: 'invalid-data'};
    }
    const config = resolveConfig(value.config);
    if (typeof config === 'string') {
        return {status: config};
    }
    const {plugin, fields, groups, split, sort} = config;
    const {payload} = value;
    if (!isPayload(payload)) {
        return {status: 'invalid-data'};
    }
    if (!payload.length) {
        return {status: 'empty-data'};
    }

    // Chart labels are strings. Distinct keys such as 1 and '1' must not collapse into one.
    const keyFields = split ? [...groups, split] : groups;
    for (const field of keyFields) {
        const keyType = typeof payload[0][field];
        if (payload.some((row) => typeof row[field] !== keyType)) {
            return {status: 'invalid-data'};
        }
    }

    const rows = getSortedRows(payload, sort, split ? groups : fields);
    if (typeof rows === 'string') {
        return {status: rows};
    }

    if (split) {
        return getSplitTrend(plugin, rows, fields, split);
    }
    if (plugin === 'Pie') {
        return getPie(rows, fields);
    }
    if (plugin === 'Heatmap') {
        return getHeatmap(rows, fields);
    }

    return getTrend(plugin, rows, fields, groups.length > 0);
}
