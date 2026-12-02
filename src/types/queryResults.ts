import type {ReactNode} from 'react';
import type {EmptyContentVariant} from './emptyContentProps';
import type {AlignType, Settings} from '@gravity-ui/react-data-table';

export type QueryResultDataTypeParameter =
    | string
    | number
    | boolean
    | null
    | QueryResultDataType
    | readonly QueryResultDataType[]
    | readonly [string, QueryResultDataType][];

/** A YQL type tuple accepted by @gravity-ui/unipika. */
export type QueryResultDataType = readonly [string, ...QueryResultDataTypeParameter[]];

/** A format-independent description used only by the Schema view. */
export type QueryResultSchemaType = {
    name: string;
    parameters?: readonly (string | number | boolean | null)[];
    /** Number of optional wrappers around this node; defaults to zero. */
    optionalDepth?: number;
    tags?: readonly string[];
    children?: readonly {
        label?: string;
        type: QueryResultSchemaType;
    }[];
};

export type QueryResultFormatterSettings = {
    escapeWhitespace?: boolean;
    decodeUTF8?: boolean;
    showDecoded?: boolean;
    binaryAsHex?: boolean;
    escapeYQLStrings?: boolean;
    omitStructNull?: boolean;
    maxListSize?: number;
    maxStringSize?: number;
    compact?: boolean;
    /** Interpret YQL wire envelopes such as {val, inc, b64}. */
    treatValAsData?: boolean;
};

export type QueryResultColumn<TRow extends Record<string, unknown>> = {
    name: Extract<keyof TRow, string> | string;
    type: QueryResultDataType;
    /** Overrides Schema presentation without changing Result value formatting. */
    schemaType?: QueryResultSchemaType;
    header?: ReactNode;
    width?: number | string;
    align?: AlignType;
    /** Enables external sorting for this field. Defaults to false. */
    sortable?: boolean;
    render?: (context: QueryResultCellRenderContext<TRow>) => ReactNode;
};

/** One external sorting rule. Array order determines multi-column priority. */
export type QueryResultSortOrder = {
    columnId: string;
    /** 1 is ascending; -1 is descending. */
    order: 1 | -1;
};

export type QueryResultCellRenderContext<TRow extends Record<string, unknown>> = {
    row: TRow;
    /** Raw for getCellValue/column.render; resolved for other standard-cell callbacks. */
    value: unknown;
    /** Position in the current input; may change after filtering or reordering. */
    index: number;
    column: QueryResultColumn<TRow>;
};

export type QueryResultCellOptions = {
    isIncomplete?: boolean;
    tag?: string;
    /** Literal clipboard text; an empty string is a valid override. */
    copyText?: string;
    /** Overrides table settings. An explicit undefined removes a limit. */
    formatterSettings?: QueryResultFormatterSettings;
};

export type QueryResultCellPreviewContext<TRow extends Record<string, unknown>> =
    QueryResultCellRenderContext<TRow> & {
        /** Effective value type; does not replace the column's declared schema. */
        type: QueryResultDataType;
        isIncomplete: boolean;
        tag?: string;
    };

export type QueryResultCellSettings<TRow extends Record<string, unknown>> = {
    /**
     * Synchronously extracts a YQL wire value from the raw cell context.
     * Undefined is a valid result. Must be pure; index is not a stable row ID.
     * Other cell callbacks receive this value while row remains unchanged.
     */
    getCellValue?: (context: QueryResultCellRenderContext<TRow>) => unknown;
    formatterSettings?: QueryResultFormatterSettings;
    maxVisibleLines?: number;
    /** Collapse only above this line count. Defaults to maxVisibleLines. */
    collapseAfterLines?: number;
    /** Replace HTML when formatted text reaches this length. Unlimited by default. */
    maxInlineTextLength?: number;
    /** Resolves a wire type for an individual cell. Undefined uses column.type. */
    getCellType?: (context: QueryResultCellRenderContext<TRow>) => QueryResultDataType | undefined;
    getCellOptions?: (context: QueryResultCellRenderContext<TRow>) => QueryResultCellOptions;
    onCellPreview?: (context: QueryResultCellPreviewContext<TRow>) => void | Promise<void>;
};

/** Shared rendering and layout settings for every result table. */
export type QueryResultsTableSettings<TRow extends Record<string, unknown>> =
    QueryResultCellSettings<TRow> & {
        rowKey?: (row: TRow, index: number) => string | number;
        /** Controlled external sorting. Empty or omitted means no sorting. Rows are never reordered. */
        sortOrder?: QueryResultSortOrder[];
        /** Requests a new sort order; headers change only when sortOrder is updated. */
        onSort?: (sortOrder: QueryResultSortOrder[]) => void;
        /** First displayed row number. Defaults to zero. */
        startIndex?: number;
        /** Final row label, overriding startIndex + index. Does not affect row identity. */
        visibleRowIndex?: (row: TRow, index: number) => number | string;
        /** Swaps presentation axes, preserving source cell contexts and input row order. */
        transposed?: boolean;
        displayIndices?: boolean;
        stripedRows?: boolean;
        /** Set to false when the surrounding layout does not need a sticky header. */
        stickyHead?: Settings['stickyHead'] | false;
    };

export type QueryResultsTableProps<TRow extends Record<string, unknown>> =
    QueryResultsTableSettings<TRow> & {
        columns: Array<QueryResultColumn<TRow>>;
        /** Original rows. Cell values (or getCellValue results) must use YQL wire representation. */
        rows: TRow[];
        loading?: boolean;
        loaded?: boolean;
        errorContent?: ReactNode;
        emptyVariant?: EmptyContentVariant;
        /** Offset of the sticky header from the top of the scroll container. */
        stickyTop?: Settings['stickyTop'];
        className?: string;
    };

export type QueryResultsView = 'result' | 'schema';

export type QueryResultsSchemaRenderContext<TRow extends Record<string, unknown>> = {
    columns: Array<QueryResultColumn<TRow>>;
};

export type QueryResultsPagination = {
    hasMore: boolean;
    loading?: boolean;
    onLoadMore: () => void;
    buttonLabel?: string;
};

export type QueryResultsColumnVisibility = {
    /** Undefined shows all current columns; [] explicitly hides every column. */
    value?: string[];
    onChange: (value: string[]) => void;
    buttonLabel?: string;
};

export type QueryResultsProps<TRow extends Record<string, unknown>> =
    QueryResultsTableSettings<TRow> & {
        columns: Array<QueryResultColumn<TRow>>;
        /** Original rows. Cell values (or getCellValue results) must use YQL wire representation. */
        rows: TRow[];
        totalRows?: number;
        loading?: boolean;
        errorContent?: ReactNode;
        title?: ReactNode;
        toolbarContent?: ReactNode;
        actions?: ReactNode;
        pagination?: QueryResultsPagination;
        columnVisibility?: QueryResultsColumnVisibility;
        /** Shows the Result toolbar toggle. The application must update transposed to accept changes. */
        onTransposedChange?: (transposed: boolean) => void;
        view?: QueryResultsView;
        defaultView?: QueryResultsView;
        onViewChange?: (view: QueryResultsView) => void;
        renderSchema?: (context: QueryResultsSchemaRenderContext<TRow>) => ReactNode;
        className?: string;
    };
