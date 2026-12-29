import {describe, expect, it} from 'vitest';
import {convertPerspectiveChart} from '../../src/helpers/convertPerspectiveChart';

describe('convertPerspectiveChart', () => {
    it.each([
        ['X/Y Line', 'line'],
        ['X/Y Scatter', 'scatter'],
    ])('preserves numeric coordinates and missing readings for %s', (plugin, type) => {
        const payload = [
            {x: 1, y: 3},
            {x: 2, y: null},
            {x: 10, y: 5},
        ];
        expect(convertPerspectiveChart({config: JSON.stringify({plugin}), payload})).toStrictEqual({
            status: 'ready',
            chart: {type, xValues: [1, 2, 10], series: [{name: 'y', data: [3, null, 5]}]},
        });
    });

    it.each([
        ['X Bar', 'bar-y'],
        ['Y Bar', 'bar'],
        ['Y Area', 'area'],
        ['Y Line', 'line'],
    ])('uses the categories in payload order for %s', (plugin, type) => {
        const payload = [
            {x: 'А', y: 42},
            {x: 'Б', y: 78},
        ];
        expect(convertPerspectiveChart({config: {plugin}, payload})).toStrictEqual({
            status: 'ready',
            chart: {type, categories: ['А', 'Б'], series: [{name: 'y', data: [42, 78]}]},
        });
    });

    it('sorts unique groups together with every measure without modifying the input', () => {
        const payload = Object.freeze([
            {city: 'Paris', sales: 120, orders: 10},
            {city: 'Tours', sales: 130, orders: null},
        ]);
        const config = {
            plugin: 'X Bar',
            group_by: ['city'],
            columns: ['sales', 'orders'],
            sort: [['sales', 'desc']],
        };
        expect(convertPerspectiveChart({config, payload})).toStrictEqual({
            status: 'ready',
            chart: {
                type: 'bar-y',
                categories: ['Tours', 'Paris'],
                series: [
                    {name: 'sales', data: [130, 120]},
                    {name: 'orders', data: [null, 10]},
                ],
            },
        });
    });

    const splitConfig = {
        plugin: 'Y Line',
        group_by: ['day'],
        split_by: ['region'],
        columns: ['sales'],
        sort: [['day', 'asc']],
    };
    const sales = [
        {day: 2, region: 'Germany', sales: 115},
        {day: 1, region: 'France', sales: 120},
        {day: 1, region: 'Germany', sales: 95},
        {day: 2, region: 'France', sales: null},
    ];

    it('splits a complete grid into aligned series and retains explicit gaps', () => {
        expect(convertPerspectiveChart({config: splitConfig, payload: sales})).toStrictEqual({
            status: 'ready',
            chart: {
                type: 'line',
                categories: ['1', '2'],
                series: [
                    {name: 'France', data: [120, null]},
                    {name: 'Germany', data: [95, 115]},
                ],
            },
        });
    });

    it('rejects mixed group key types without a split', () => {
        const config = {plugin: 'Y Line', group_by: ['day'], columns: ['sales']};
        const payload = [
            {day: 1, sales: 120},
            {day: '2', sales: 95},
        ];
        expect(convertPerspectiveChart({config, payload})).toStrictEqual({status: 'invalid-data'});
    });

    it('rejects mixed group key types across split series before formatting labels', () => {
        const config = {...splitConfig, sort: []};
        const payload = [
            {day: 1, region: 'France', sales: 120},
            {day: '1', region: 'Germany', sales: 95},
        ];
        expect(convertPerspectiveChart({config, payload})).toStrictEqual({status: 'invalid-data'});
    });

    it('rejects mixed split key types before merging series with equal labels', () => {
        const payload = [
            {day: 1, region: 1, sales: 120},
            {day: 2, region: '1', sales: 95},
        ];
        expect(convertPerspectiveChart({config: splitConfig, payload})).toStrictEqual({
            status: 'invalid-data',
        });
    });

    it('rejects duplicate group and split pairs instead of aggregating them', () => {
        const payload = [...sales, sales[0]];
        expect(convertPerspectiveChart({config: splitConfig, payload})).toStrictEqual({
            status: 'unsupported-configuration',
        });
    });

    it('does not fill missing group and split pairs implicitly', () => {
        const payload = sales.slice(1);
        expect(convertPerspectiveChart({config: splitConfig, payload})).toStrictEqual({
            status: 'unsupported-configuration',
        });
    });

    it('rejects sorting split series by a measure', () => {
        const config = {...splitConfig, sort: [['sales', 'desc']]};
        expect(convertPerspectiveChart({config, payload: sales})).toStrictEqual({
            status: 'unsupported-configuration',
        });
    });

    it('reads explicitly named numeric axes in configured order', () => {
        const config = {plugin: 'X/Y Line', columns: ['day', 'sales'], sort: [['day', 'asc']]};
        const payload = [
            {sales: 20, day: 10},
            {sales: 5, day: 2},
        ];
        expect(convertPerspectiveChart({config, payload})).toStrictEqual({
            status: 'ready',
            chart: {type: 'line', xValues: [2, 10], series: [{name: 'sales', data: [5, 20]}]},
        });
    });

    it('converts category and value to pie slices', () => {
        const payload = [
            {category: 'A', value: 30},
            {category: 'B', value: 0},
        ];
        expect(convertPerspectiveChart({config: {plugin: 'Pie'}, payload})).toStrictEqual({
            status: 'ready',
            chart: {
                type: 'pie',
                series: [
                    {
                        name: 'value',
                        data: [
                            {name: 'A', value: 30},
                            {name: 'B', value: 0},
                        ],
                    },
                ],
            },
        });
    });

    it('reads heatmap coordinates by field name independently of property order', () => {
        const payload = [
            {value: 10, x: 1, y: 1},
            {value: 5, x: 2, y: 1},
        ];
        expect(convertPerspectiveChart({config: {plugin: 'Heatmap'}, payload})).toStrictEqual({
            status: 'ready',
            chart: {
                type: 'heatmap',
                series: [
                    {
                        name: 'value',
                        data: [
                            {x: '1', y: '1', value: 10},
                            {x: '2', y: '1', value: 5},
                        ],
                    },
                ],
            },
        });
    });

    it.each([
        {split_by: ['region']},
        {filter: [['sales', '>', 1]]},
        {group_by: ['x', 'region']},
        {group_by: ['x']},
        {columns: ['y', 'y']},
        {
            sort: [
                ['x', 'asc'],
                ['y', 'desc'],
            ],
        },
        {sort: [['region', 'asc']]},
    ])('does not silently ignore unsupported settings %j', (settings) => {
        const payload = [
            {x: 1, y: 1},
            {x: 1, y: 2},
        ];
        expect(
            convertPerspectiveChart({config: {plugin: 'Y Line', ...settings}, payload}),
        ).toStrictEqual({status: 'unsupported-configuration'});
    });

    it.each([
        ['X/Y Line', [{x: '1', y: 2}]],
        ['X/Y Scatter', [{x: 1, y: Infinity}]],
        ['Y Area', [{x: 1, y: '2'}]],
        ['Y Line', [{day: 1, sales: 2}]],
        ['Y Bar', [{x: 1, y: 2}, null]],
        ['Pie', [{category: 'A', value: 0}]],
        [
            'Pie',
            [
                {category: 'A', value: 3},
                {category: 'B', value: -1},
            ],
        ],
        [
            'Heatmap',
            [
                {x: 1, y: 1, value: 3},
                {x: 1, y: 1, value: 5},
            ],
        ],
        ['Heatmap', [{x: 1, y: 1, value: null}]],
    ])('rejects invalid %s data %j without dropping rows', (plugin, payload) => {
        expect(convertPerspectiveChart({config: {plugin}, payload})).toStrictEqual({
            status: 'invalid-data',
        });
    });

    it.each([
        [null, 'invalid-data'],
        [{config: '{'}, 'invalid-config'],
        [{config: {plugin: 'Y Area', columns: 'sales'}}, 'invalid-config'],
        [{config: {plugin: 'Map Line'}}, 'unsupported-plugin'],
        [{config: {plugin: 'Y Line'}, payload: []}, 'empty-data'],
        [{config: {plugin: 'Y Line'}, payload: [{x: 1, y: null}]}, 'empty-data'],
    ])('returns a fallback reason for %j', (value, status) => {
        expect(convertPerspectiveChart(value)).toStrictEqual({status});
    });
});
