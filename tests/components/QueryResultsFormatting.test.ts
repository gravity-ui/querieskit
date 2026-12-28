import {describe, expect, it} from 'vitest';
import {formatQueryResultValue} from '../../src/components/QueryResultsTable/helpers/formatQueryResultValue';
import type {QueryResultDataType} from '../../src/types/queryResults';

const stringType: QueryResultDataType = ['DataType', 'String'];
const listType: QueryResultDataType = ['ListType', stringType];

function format(...args: Parameters<typeof formatQueryResultValue>) {
    const result = formatQueryResultValue(...args);
    expect(result.error).toBe(false);
    if (result.error) {
        throw new Error('Unexpected formatting error');
    }
    return result;
}

describe('query result formatting', () => {
    it.each<[unknown, QueryResultDataType]>([
        ['hello', stringType],
        [null, ['NullType']],
        [['hello'], ['OptionalType', stringType]],
        [[], ['OptionalType', stringType]],
        [['one', 'two'], listType],
        [[['one', 'two']], ['DictType', stringType, stringType]],
        [
            ['one', 'two'],
            ['TupleType', [stringType, stringType]],
        ],
    ])('formats YQL value %j', (value, type) => {
        const result = format(value, type);
        expect(result.html).not.toBe('');
        expect(result.text).not.toBe('');
        expect(result.isIncomplete).toBe(false);
    });

    it('supports binary wire values', () => {
        const result = format({val: 'AAE=', b64: true}, stringType, {treatValAsData: true});
        expect(result.html).toContain('binary');
        expect(result.text).toContain('00');
    });

    it('detects nested server incompleteness and local string/list truncation', () => {
        expect(
            format([{val: 'part', inc: true}], listType, {treatValAsData: true}).isIncomplete,
        ).toBe(true);
        expect(format(['abcdef'], listType, {maxStringSize: 3}).isIncomplete).toBe(true);
        expect(format(['one', 'two'], listType, {maxListSize: 1}).isIncomplete).toBe(true);
    });

    it.each([1, 50])('keeps structs complete after omitting null fields at limit %i', (limit) => {
        const fields: QueryResultDataType = [
            'StructType',
            [
                ...Array.from({length: limit}, (_, index): [string, QueryResultDataType] => [
                    `empty${index}`,
                    ['OptionalType', stringType],
                ]),
                ['value', stringType],
            ],
        ];
        const value = [...Array.from({length: limit}, () => []), 'present'];
        const result = format(value, fields, {maxListSize: limit});
        expect(result.isIncomplete).toBe(false);
        expect(result.text).toContain('present');
        expect(
            format(value, fields, {maxListSize: limit, omitStructNull: false}).isIncomplete,
        ).toBe(true);
        expect(format(value, fields, {maxListSize: limit, maxStringSize: 2}).isIncomplete).toBe(
            true,
        );
    });

    it('does not treat a variant wrapper as a truncated list', () => {
        const type: QueryResultDataType = ['VariantType', ['TupleType', [stringType, listType]]];
        expect(format(['0', 'complete'], type, {maxListSize: 1}).isIncomplete).toBe(false);
        expect(format(['1', ['one', 'two']], type, {maxListSize: 1}).isIncomplete).toBe(true);
    });

    it.each([undefined, 1])('retains server incompleteness on structs at limit %s', (limit) => {
        const type: QueryResultDataType = ['StructType', [['value', stringType]]];
        expect(
            format({val: ['part'], inc: true}, type, {
                treatValAsData: true,
                maxListSize: limit,
            }).isIncomplete,
        ).toBe(true);
    });

    it('detects truncation and server incompleteness when tagged structs discard markers', () => {
        const type: QueryResultDataType = [
            'TaggedType',
            'url',
            [
                'StructType',
                [
                    ['href', stringType],
                    ['text', stringType],
                ],
            ],
        ];
        expect(format(['https://example.com', 'Link'], type, {maxListSize: 1}).isIncomplete).toBe(
            true,
        );
        expect(format(['https://example.com', 'Link'], type, {maxStringSize: 3}).isIncomplete).toBe(
            true,
        );
        expect(
            format([{val: 'https://example.com', inc: true}, 'Link'], type, {
                treatValAsData: true,
                maxListSize: 2,
            }).isIncomplete,
        ).toBe(true);
    });

    it('extracts optional tags and skips HTML for incomplete tagged data', () => {
        const result = format(
            [{val: 'part', inc: true}],
            ['OptionalType', ['TaggedType', 'image/png', stringType]],
            {treatValAsData: true},
        );
        expect(result).toMatchObject({isIncomplete: true, tag: 'image/png', html: ''});
    });

    it('does not promote nested tags to the whole cell', () => {
        expect(
            format(['url'], ['ListType', ['TaggedType', 'url', stringType]]).tag,
        ).toBeUndefined();
    });

    it('lets explicit metadata override automatic metadata and preserves full copy', () => {
        const result = format(
            'abcdef',
            stringType,
            {maxStringSize: 3},
            {isIncomplete: false, tag: 'custom'},
        );
        expect(result).toMatchObject({isIncomplete: false, tag: 'custom', text: '"abcdef"'});
        expect(result.html).toContain('>abc<');
        const list = format(['one', 'two'], listType, {maxListSize: 1}, {isIncomplete: false});
        expect(list.text).toContain('two');
        expect(list.html).not.toContain('two');
    });

    it('lets cell settings remove inherited converter limits with undefined', () => {
        const result = format(
            ['abcdef', 'second'],
            listType,
            {maxStringSize: 2, maxListSize: 1},
            {
                formatterSettings: {maxStringSize: undefined, maxListSize: undefined},
            },
        );
        expect(result.isIncomplete).toBe(false);
        expect(result.text).toContain('abcdef');
        expect(result.text).toContain('second');
    });

    it.each(['literal', ''])('copies explicit text %j literally', (copyText) => {
        expect(format('value', stringType, undefined, {copyText}).text).toBe(copyText);
    });

    it('keeps URL rendering and supports raw link-copy overrides', () => {
        const type: QueryResultDataType = [
            'TaggedType',
            'url',
            [
                'StructType',
                [
                    ['href', stringType],
                    ['text', stringType],
                ],
            ],
        ];
        const result = format(['https://example.com', 'Link'], type, undefined, {copyText: 'Link'});
        expect(result.html).toContain('<a ');
        expect(result.html).toContain('https://example.com');
        expect(result.text).toBe('Link');
        expect(
            format(['https://example.com', 'Link'], type, undefined, {
                copyText: 'https://example.com',
            }).text,
        ).toBe('https://example.com');
    });

    it('uses formatted text length including quotes, preserving complete copy', () => {
        expect(format('x'.repeat(9997), stringType, undefined, undefined, 10000).isTooLarge).toBe(
            false,
        );
        const result = format('x'.repeat(9998), stringType, undefined, undefined, 10000);
        expect(result).toMatchObject({isTooLarge: true, html: '', isIncomplete: false});
        expect(result.text).toHaveLength(10000);
        expect(format('x'.repeat(9999), stringType, undefined, undefined, 10000).isTooLarge).toBe(
            true,
        );
        expect(
            format('short', stringType, undefined, {copyText: 'x'.repeat(10000)}, 10000).isTooLarge,
        ).toBe(false);
        expect(format('x'.repeat(10000), stringType).isTooLarge).toBe(false);
    });

    it.each(['url', 'image/png', 'audio/wav', 'video/mp4'])(
        'exempts %s from HTML limits',
        (tag) => {
            const result = format(
                'https://example.com',
                ['TaggedType', tag, stringType],
                undefined,
                undefined,
                1,
            );
            expect(result.isTooLarge).toBe(false);
            expect(result.html).not.toBe('');
        },
    );

    it('isolates invalid YQL conversion errors', () => {
        expect(formatQueryResultValue({}, ['UnknownType'])).toEqual({
            error: true,
            html: '',
            text: '',
        });
    });
});

describe('formatQueryResultValue', () => {
    const numberFormat = {locale: 'en-US', useGrouping: true, precision: 2};
    const doubleType: QueryResultDataType = ['DataType', 'Double'];

    it('rounds an optional number for display without changing the clipboard', () => {
        const result = format(['12345.6789'], ['OptionalType', doubleType], {numberFormat});
        expect(result.html).toContain('>12,345.68<');
        expect(result.displayText).toBe('12,345.68');
        expect(result.text).toBe('12345.6789');
    });

    it.each([
        ['Int64', '-9223372036854775808', '-9,223,372,036,854,775,808'],
        ['Uint64', '18446744073709551615', '18,446,744,073,709,551,615'],
    ])('groups %s without losing digits', (type, input, grouped) => {
        const result = format(input, ['DataType', type], {numberFormat, copyMode: 'formatted'});
        expect(result.html).toContain(grouped);
        expect(result.text).toBe(grouped);
    });

    it('rounds a decimal from its exact string', () => {
        const result = format('9007199254740993.125', ['DataType', 'Decimal', 19, 3], {
            numberFormat,
            copyMode: 'formatted',
        });
        expect(result.text).toBe('9,007,199,254,740,993.13');
    });

    it.each(['9007199254740993.1234567890123456789', '0.1234567890123456789012345'])(
        'keeps all digits of %s without an explicit precision',
        (value) => {
            const result = format(value, ['DataType', 'Decimal', 35, value.split('.')[1].length], {
                numberFormat: {locale: 'en-US', useGrouping: false},
                copyMode: 'formatted',
            });
            expect(result.text).toBe(value);
            expect(result.html).toContain(value);
        },
    );

    it('supports scientific notation and measures the displayed text', () => {
        const result = format(
            '123456.78',
            doubleType,
            {
                numberFormat: {...numberFormat, notation: 'scientific'},
                copyMode: 'formatted',
            },
            undefined,
            7,
        );
        expect(result.text).toBe('1.23E5');
        expect(result.isTooLarge).toBe(false);
    });

    it('allows original string copy without quotes or escaping', () => {
        expect(format('a"b', stringType, {copyMode: 'original'}).text).toBe('a"b');
        expect(format('abc', stringType, {copyMode: 'formatted'}).text).toBe('"abc"');
    });

    it('keeps literal copy overrides for formatted numbers', () => {
        const result = format(
            '12345.6789',
            doubleType,
            {numberFormat, copyMode: 'formatted'},
            {copyText: ''},
        );
        expect(result.displayText).toBe('12,345.68');
        expect(result.text).toBe('');
    });

    it('indents JSON without reserializing numbers or interpreting markup', () => {
        const input = '{"id":18446744073709551615,"name":"<b>&</b>","data":[{},[]]}';
        const result = format(input, ['DataType', 'Utf8'], {formatJsonStrings: true});
        expect(result.text).toBe(input);
        expect(result.displayText).toContain('\n  "id": 18446744073709551615,');
        expect(result.html).toContain('\n  "id": 18446744073709551615,');
        expect(result.html).toContain('&lt;b&gt;&amp;&lt;/b&gt;');
        expect(result.html).not.toContain('<b>');
    });

    it('copies formatted JSON including escaped delimiters', () => {
        const result = format('["a, b: \\"x\\"", { "k": [ ] }]', stringType, {
            formatJsonStrings: true,
            copyMode: 'formatted',
        });
        expect(result.text).toBe('[\n  "a, b: \\"x\\"",\n  {\n    "k": []\n  }\n]');
    });

    it('keeps invalid JSON on the regular string path', () => {
        expect(format('{"a":', stringType, {formatJsonStrings: true})).toStrictEqual(
            format('{"a":', stringType),
        );
    });

    it('does not reformat truncated JSON as a shorter valid value', () => {
        const result = format('12345', stringType, {formatJsonStrings: true, maxStringSize: 2});
        expect(result.isIncomplete).toBe(true);
        expect(result.html).toContain('quote');
    });
});
