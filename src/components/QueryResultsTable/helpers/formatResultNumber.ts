import type {QueryResultFormatterSettings} from '../../../types/queryResults';

type NumberSettings = NonNullable<QueryResultFormatterSettings['numberFormat']>;

const formatters = new WeakMap<NumberSettings, Intl.NumberFormat>();

// ES2020 typings omit the exact decimal string overload added in ECMA-402.
function formatDecimal(formatter: Intl.NumberFormat, value: string) {
    const format = formatter.format as (input: string | number | bigint) => string;

    return format(value);
}

const supportsDecimalStrings =
    formatDecimal(new Intl.NumberFormat('en-US', {useGrouping: false}), '9007199254740993.1') ===
    '9007199254740993.1';

export function formatResultNumber(value: string, settings: NumberSettings) {
    const parts = /^[+-]?(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(value);
    if (!parts) {
        return value;
    }

    const [, integer, fraction = '', exponent = '0'] = parts;
    const {locale, notation, useGrouping = false, precision} = settings;
    // Some supported runtimes cap maximumFractionDigits at 20. Never round implicitly.
    const places =
        notation === 'scientific'
            ? (integer + fraction).replace(/^0+|0+$/g, '').length - 1
            : fraction.length - Number(exponent);
    if (precision === undefined && places > 20) {
        return value;
    }

    try {
        let formatter = formatters.get(settings);
        if (!formatter) {
            formatter = new Intl.NumberFormat(locale, {
                notation,
                useGrouping,
                maximumFractionDigits: precision ?? 20,
            });
            formatters.set(settings, formatter);
        }

        if (supportsDecimalStrings) {
            return formatDecimal(formatter, value);
        }

        return /^[+-]?\d+$/.test(value) ? formatter.format(BigInt(value)) : value;
    } catch {
        return value;
    }
}
