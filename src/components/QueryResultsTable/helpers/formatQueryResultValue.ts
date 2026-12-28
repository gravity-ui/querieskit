import unipika from '@gravity-ui/unipika';
import type {
    QueryResultCellOptions,
    QueryResultDataType,
    QueryResultFormattedValue,
    QueryResultFormatterSettings,
} from '../../../types/queryResults';
import {formatJsonString} from './formatJsonString';
import {isQueryResultNumericType} from './formatQueryResultType';
import {formatResultNumber} from './formatResultNumber';

const formatter = unipika();

const DEFAULT_FORMATTER_SETTINGS: QueryResultFormatterSettings = {
    escapeWhitespace: false,
    decodeUTF8: false,
    binaryAsHex: true,
    escapeYQLStrings: true,
    omitStructNull: true,
};

export type FormattedQueryResultValue =
    | {
          html: string;
          fullHtml?: string;
          displayText: string;
          text: string;
          error: false;
          isIncomplete: boolean;
          tag?: string;
          isTooLarge: boolean;
      }
    | {html: ''; text: ''; error: true};

function hasIncompleteNode(value: unknown): boolean {
    if (!value || typeof value !== 'object') {
        return false;
    }
    if ('$incomplete' in value && value.$incomplete === true) {
        return true;
    }
    return Object.values(value).some(hasIncompleteNode);
}

function exceedsInlineLimit(text: string, tag: string | undefined, limit: number | undefined) {
    const isExempt = tag === 'url' || /^(audio|video|image)\//.test(tag ?? '');
    return !isExempt && limit !== undefined && text.length >= limit;
}

function hasConverterLimits(settings: QueryResultFormatterSettings) {
    return (settings.maxListSize ?? 0) > 0 || (settings.maxStringSize ?? 0) > 0;
}

function resolveCompleteness(
    input: [unknown, unknown],
    node: ReturnType<typeof formatter.converters.yql>,
    flags: {incomplete?: boolean},
    hasLimits: boolean,
    copySettings: QueryResultFormatterSettings,
) {
    const incompleteNode = hasIncompleteNode(node);
    if (incompleteNode || !hasLimits) {
        return {
            isIncomplete: incompleteNode || Boolean(flags.incomplete),
            fullNode: undefined,
        };
    }

    const fullFlags: {incomplete?: boolean} = {};
    const fullNode = formatter.converters.yql(input, {...copySettings}, fullFlags);
    // Limited converter flags also count omitted null fields and variant wrappers.
    // Compare converted values for actual truncation, including tags that discard markers.
    // With limits removed, converter flags report only server incompleteness.
    return {
        isIncomplete:
            Boolean(fullFlags.incomplete) || JSON.stringify(node) !== JSON.stringify(fullNode),
        fullNode,
    };
}

function formatPreparedValue(
    prepared: QueryResultFormattedValue,
    options?: QueryResultCellOptions,
    maxInlineTextLength?: number,
): FormattedQueryResultValue {
    if (
        typeof prepared.html !== 'string' ||
        typeof prepared.text !== 'string' ||
        (prepared.fullHtml !== undefined && typeof prepared.fullHtml !== 'string')
    ) {
        return {error: true, html: '', text: ''};
    }
    const isIncomplete = options?.isIncomplete ?? prepared.isIncomplete ?? false;
    const tag = options?.tag ?? prepared.tag;
    const isTooLarge = exceedsInlineLimit(prepared.text, tag, maxInlineTextLength);
    const hidden = isTooLarge || (isIncomplete && tag !== undefined);
    return {
        html: hidden ? '' : prepared.html,
        fullHtml: hidden ? undefined : prepared.fullHtml,
        displayText: prepared.text,
        text: options?.copyText ?? prepared.text,
        error: false,
        isIncomplete,
        tag,
        isTooLarge,
    };
}

function getScalarText(
    node: ReturnType<typeof formatter.converters.yql>,
    type: QueryResultDataType,
) {
    if (node.$tag || node.$binary || node.$incomplete) {
        return undefined;
    }

    const value = node.$value;
    if (node.$type === 'yql.string' || node.$type === 'yql.utf8') {
        return typeof value === 'string' ? value : undefined;
    }

    if (
        (typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint') &&
        isQueryResultNumericType(type)
    ) {
        return String(value);
    }

    return undefined;
}

function escapeText(text: string) {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatCell(
    node: ReturnType<typeof formatter.converters.yql>,
    type: QueryResultDataType,
    settings: QueryResultFormatterSettings,
) {
    const {numberFormat, formatJsonStrings, copyMode} = settings;
    const original =
        numberFormat || formatJsonStrings || copyMode === 'original'
            ? getScalarText(node, type)
            : undefined;

    if (original !== undefined) {
        const isString = node.$type === 'yql.string' || node.$type === 'yql.utf8';
        const json = isString && formatJsonStrings ? formatJsonString(original) : undefined;
        if (json !== undefined) {
            return {
                text: json,
                copy: copyMode === 'formatted' ? json : original,
                html: () => escapeText(json),
            };
        }

        if (!isString && numberFormat) {
            const text = formatResultNumber(original, numberFormat);

            return {
                text,
                copy: copyMode === 'formatted' ? text : original,
                html: () =>
                    formatter.format(
                        {...node, $value: escapeText(text)},
                        {...settings, asHTML: true},
                    ),
            };
        }
    }

    const text = formatter.format(node, {...settings, asHTML: false});

    return {
        text,
        copy: copyMode === 'original' ? (original ?? text) : text,
        html: () => formatter.format(node, {...settings, asHTML: true}),
    };
}

export function formatQueryResultValue(
    value: unknown,
    type: QueryResultDataType,
    settings?: QueryResultFormatterSettings,
    options?: QueryResultCellOptions,
    maxInlineTextLength?: number,
    prepared?: QueryResultFormattedValue,
): FormattedQueryResultValue {
    if (prepared !== undefined) return formatPreparedValue(prepared, options, maxInlineTextLength);
    const formatterSettings = {
        ...DEFAULT_FORMATTER_SETTINGS,
        ...settings,
        ...options?.formatterSettings,
    };
    const input: [unknown, unknown] = [value, type];

    try {
        const flags: {incomplete?: boolean} = {};
        const node = formatter.converters.yql(input, {...formatterSettings}, flags);
        const hasLimits = hasConverterLimits(formatterSettings);
        const copySettings = {
            ...formatterSettings,
            maxListSize: undefined,
            maxStringSize: undefined,
        };
        const {isIncomplete, fullNode} =
            options?.isIncomplete === undefined
                ? resolveCompleteness(input, node, flags, hasLimits, copySettings)
                : {isIncomplete: options.isIncomplete, fullNode: undefined};
        const tag = options?.tag ?? node.$tag;
        const display = formatCell(node, type, formatterSettings);
        const isTooLarge = exceedsInlineLimit(display.text, tag, maxInlineTextLength);
        let text = options?.copyText ?? display.copy;

        if (options?.copyText === undefined && !isIncomplete && hasLimits) {
            // An explicit completeness override must still copy all available input.
            const copyNode = fullNode ?? formatter.converters.yql(input, {...copySettings});
            text = formatCell(copyNode, type, copySettings).copy;
        }

        return {
            html: isTooLarge || (isIncomplete && tag !== undefined) ? '' : display.html(),
            displayText: display.text,
            text,
            error: false,
            isIncomplete,
            tag,
            isTooLarge,
        };
    } catch {
        return {html: '', text: '', error: true};
    }
}
