# Standard result cells

`QueryResults`, `QueryResultsTable`, `NavigationPreview.view`, and the `result`
tab of `QueryExecutionPanel` accept the same cell options. Values remain in YQL wire format; QueriesKit handles
Unipika conversion, HTML, copying, local expansion, and preview actions.
`column.render` replaces this entire pipeline, including `getCellValue`, `getCellOptions` and `getCellType`.

`QueryResultsTableSettings<Row>` also shares `rowKey`, `displayIndices`,
`stripedRows`, and `stickyHead` between results and navigation. Navigation keeps
row indices off by default; results keep them on. See the
[NavigationPreview migration guide](../NavigationPreview/README.md) for typed
columns and settings passed directly or through `createTableDetailConfig`.

## Controlled sorting, numbering and transposition

`QueryResults` and `QueryResultsTable` accept the same optional controls. Existing
consumers keep unsortable columns, zero-based indices and the ordinary orientation.

| Prop | Contract |
| --- | --- |
| `column.sortable` | Defaults to `false`. The application enables sorting for supported field types. |
| `sortOrder` | Ordered `QueryResultSortOrder[]`: `{columnId: string, order: 1 \| -1}`. `1` means ascending, `-1` descending. `[]` clears sorting. |
| `onSort` | Receives the requested array; the application updates `sortOrder` and supplies sorted `rows`. |
| `startIndex` | Defaults to the source page offset in numbered mode and `0` otherwise. The displayed row label is `startIndex + index` without an override. |
| `visibleRowIndex` | `(row, index) => number \| string`, returning the final label. `startIndex` is not added to it. |
| `transposed` | Defaults to `false`. Displays source fields as rows and source rows as columns. |

Sorting is strictly controlled and external: QueriesKit never sorts `rows`, and
headers retain the supplied state until the application updates it. Omitting
`sortOrder` means an empty controlled order, not an uncontrolled mode. External
means outside QueriesKit; the application may sort locally or request server data.
Keep type-specific rules, including exact `int64`/`uint64` comparison, nulls and
invalid numbers, in the application. Do not convert large integers to `Number`.

A normal header click selects a single column and cycles ascending → descending →
unsorted. Ctrl/Cmd + click changes multiple-column sorting. Array order defines
priority: new columns append, changing direction retains priority, and removal
followed by addition appends the column again. The underlying table hides sorting
actions and indicators for zero or one source row; the supplied order is retained
and is shown again when more rows arrive.

Column visibility does not clear sorting. A hidden source field can still appear
in `sortOrder`. When a field is removed from the source schema, the application
removes its sort rule. QueriesKit does not emit `onSort` for schema or visibility
updates.

Keep identity and numbering separate. `rowKey` identifies a source row;
`visibleRowIndex` can display its original number after reordering, or a formatted
label. Neither the displayed label nor a cell callback's `index` is a server row ID.

```tsx
import {QueryResults} from '@gravity-ui/querieskit/modules/QueryResults';
import type {QueryResultColumn, QueryResultSortOrder} from '@gravity-ui/querieskit';

type Row = {id: string; sourceIndex: number; amount: string};
const columns: QueryResultColumn<Row>[] = [
  {name: 'amount', type: ['DataType', 'Uint64'], sortable: true},
];

// State, comparison and loading belong to the application.
// sortOrder: QueryResultSortOrder[]; rows: Row[] already in the requested order.
<QueryResults<Row>
  columns={columns}
  rows={rows}
  sortOrder={sortOrder}
  onSort={setSortOrder}
  rowKey={(row) => row.id}
  visibleRowIndex={(row) => row.sourceIndex + 1}
  transposed={transposed}
  onTransposedChange={setTransposed}
  onCellPreview={({row, column}) => {
    // Use the original zero-based source index, never the sorted input position.
    return loadPreview(row.sourceIndex, column.name);
  }}
/>;
```

Transposition changes only presentation:

- Source `rows` are already sorted before they enter the component. Transposed
  columns cannot be sorted; the supplied sort state is preserved for the normal view.
- Column headers use the source row labels from `visibleRowIndex` or
  `startIndex + index`, independently of `rowKey`.
- `getCellValue`, `getCellType`, `getCellOptions`, `onCellPreview` and custom
  `column.render` receive the original source row and source column. `index` remains
  the position in the current input `rows`, before transposition. Standard cells
  keep their types, copy behavior, local expansion and preview actions. Custom
  renderers still replace the standard cell pipeline.
- `QueryResults.columnVisibility` always selects original source fields, which
  become visible rows when transposed. Schema still describes the source schema;
  the row counter and pagination still refer to source rows. Appending source rows
  creates more transposed columns.
- Error/loading states take precedence. With neither source nor aggregate rows,
  the result shows “No data”, even if every field is hidden. With rows but no visible fields,
  it shows “No selected columns”. The `QueryResults` field selector remains usable;
  a standalone `QueryResultsTable` relies on the application's field controls.
- Pass `QueryResults.onTransposedChange` to show the optional toolbar transpose
  button before the field selector. It requests the next boolean state; the
  application updates `transposed`. The button is selected when transposed,
  hidden in Schema, and disabled during loading, on error, without both source and
  aggregate rows, or without visible fields. Omitting the callback keeps the button
  hidden, allowing an
  application-owned toggle. `QueryResultsTable` has no toolbar button.
  No application feature flag is read by the library.

See `Modules/QueryResults/ControlledSortingAndTranspose` for application-owned
sorting of adjacent Uint64 values, source numbering, field selection, loading
another portion and preview contexts in both orientations.

Performance acceptance is separate from functional acceptance. No arbitrary
transposed-column limit or silent truncation is imposed. Measure initial render,
orientation changes, appended portions and scrolling with representative and
maximum supported Query Tracker data, in an agreed browser, hardware environment
and production build. Until those fixtures and thresholds are agreed and measured,
large-result performance is unverified. Library tests use deterministic fixtures;
application integration must additionally check server preview, state persistence,
result switching and both values of its migration flag.

## Preparing application data for display

The application supplies rows, column types and cell metadata. QueriesKit does not load results. Its standard value formatter expects YQL wire values and types; adapt data from other sources to that representation or provide `column.render`. A neutral `schemaType` changes only the Schema view, not value formatting.

For example, keep legacy metadata separately from the wire values. Map `$incomplete` to
`isIncomplete`, `$tagValue` to `tag`, and `$rawValue` to `copyText`; do not pass the
previously generated HTML as a value. The application decides whether URL copying
uses the label or the href by passing the desired literal `copyText`.

```tsx
import {QueryResults} from '@gravity-ui/querieskit/modules/QueryResults';
import type {QueryResultCellOptions, QueryResultCellPreviewContext} from '@gravity-ui/querieskit';

type Row = {id: string; value: unknown};
type LegacyCellMetadata = {
  $incomplete?: boolean;
  $tagValue?: string;
  $rawValue?: string;
  loaded?: boolean;
};

function cellOptions(metadata: LegacyCellMetadata): QueryResultCellOptions {
  return {
    isIncomplete: metadata.$incomplete,
    tag: metadata.$tagValue,
    copyText: metadata.$rawValue,
    ...(metadata.loaded
      ? {formatterSettings: {maxListSize: undefined, maxStringSize: undefined}}
      : {}),
  };
}

// rows, columns, metadataByCell, and handlePreview belong to the application.
<QueryResults<Row>
  columns={columns}
  rows={rows}
  rowKey={(row) => row.id}
  maxVisibleLines={5}
  collapseAfterLines={8}
  maxInlineTextLength={10000}
  formatterSettings={{maxListSize: 50, treatValAsData: true}}
  getCellOptions={({row, column}) => cellOptions(metadataByCell[row.id]?.[column.name] ?? {})}
  onCellPreview={handlePreview}
/>;
```

Enable `treatValAsData` for web-json wrappers such as
`{val: 'partial text', inc: true}` or `{val: 'AP8=', b64: true}`. Plain YQL
wire values remain supported. Supply the original YQL type in each column.

## Accessing values in source rows

Use `getCellValue` to keep application-owned rows containing nested fields or typed
wrappers while retaining standard cells. It receives the original `row`, `column`,
`index`, and raw `value = row[column.name]`. Its result becomes `context.value`
for `getCellType`, `getCellOptions`, and `onCellPreview`; `context.row` keeps its
original identity. Without an accessor, the raw value is used. Returning
`undefined` is a valid result, not a request to fall back to the raw value.

The standard pipeline is value resolution → per-cell type → cell options →
formatting, copying, and preview. The accessor result must still be a supported
YQL wire value: this API adapts storage shape, not arbitrary value formats.
`copyText`, `isIncomplete`, `tag`, and formatter overrides keep their precedence.
`column.render` bypasses the entire pipeline and receives the original raw value.
Column types and `schemaType` continue to describe Schema independently of rows.

```tsx
import {QueryResults} from '@gravity-ui/querieskit/modules/QueryResults';
import {NavigationPreview} from '@gravity-ui/querieskit/modules/NavigationPreview';
import {createTabularChartSource} from '@gravity-ui/querieskit/helpers/createTabularChartSource';
import type {QueryResultCellSettings, QueryResultColumn, QueryResultDataType} from '@gravity-ui/querieskit';

type Cell = {value: unknown; type: QueryResultDataType; incomplete?: boolean};
type Row = Record<string, Cell>;

const rows: Row[] = [{
  name: {value: 'Alpha', type: ['DataType', 'Utf8']},
  amount: {value: 12, type: ['DataType', 'Int32']},
}];
const columns: QueryResultColumn<Row>[] = [
  {name: 'name', type: ['DataType', 'Utf8']},
  {name: 'amount', type: ['DataType', 'Int32']},
];
const settings: QueryResultCellSettings<Row> = {
  getCellValue: ({row, column}) => row[column.name]?.value,
  getCellType: ({row, column}) => row[column.name]?.type,
  getCellOptions: ({row, column}) => ({isIncomplete: row[column.name]?.incomplete}),
};

<QueryResults rows={rows} columns={columns} {...settings} />;
<NavigationPreview data={{rows, columns}} view={settings} />;

const source = createTabularChartSource({
  rows,
  fields: [
    {id: 'name', name: 'Name', type: 'string'},
    {id: 'amount', name: 'Amount', type: 'number'},
  ],
  getValue: (row, field) => row[field]?.value,
});
```

Chart accessors consume normalized primitives, not formatted table text or HTML.
For example, datetime chart values are Unix milliseconds; converting backend dates
or numeric strings belongs to the application. The table and chart can share the
same rows without requiring identical accessor implementations. Transport decoding,
registry resolution, caching and requests also remain application responsibilities.

Accessors must be synchronous and free of side effects. They can run repeatedly
for rendering and navigation search; no exact invocation count is guaranteed.
Keep callbacks stable and preserve object-valued results when their data has not
changed, using application memoization when conversion is needed. Local cell
interactions reuse the resolved context. Immutable row updates trigger resolution
again; no second transformed row model is stored by QueriesKit.

`index` is the position in the currently processed set, not a stable row ID.
Navigation search uses the input index, while its table uses the filtered index.
Use `row` or its stable ID for value and metadata lookup, rather than an external
array indexed by `index`.

If the accessor throws, the cell shows the existing formatting error without
calling type/options callbacks or offering copy/preview actions. A failed search
cell contributes no match; other columns can still match. Updating the input or
accessor permits recovery and invalidates the cell's previous preview request.

The **Source Rows** Storybook example uses one state-owned row array in results,
searchable navigation preview and a chart source. Preview simulates loading the
complete value and immutably replaces the source row, updating both tables.
An application-owned modal preview is also supported and need not update rows.

## Preview ownership and lifecycle

The callback has the signature
`(context: QueryResultCellPreviewContext<Row>) => void | Promise<void>`.
Its context contains `row`, `value`, `index`, `column`, the effective `type`, `isIncomplete`, and `tag`.
The application owns requests, cancellation, metadata, and modal windows:

- For inline loading (for example, audio or images), fetch the remaining value,
  replace the corresponding row immutably, set `isIncomplete: false`, and remove
  formatter limits for that cell using explicit `undefined` as above.
- For modal preview, open an application-owned dialog. A complete large value
  produces `isIncomplete: false`; no fetch is required unless the application
  needs other data.
- Returning successfully without updating props leaves the original value in
  place. QueriesKit does not cache a second copy of the data.
- While a returned Promise is pending, the cell prevents duplicate preview
  calls. A thrown error or rejected Promise displays a local error and permits
  retry. Resolve normally if the application already handled an error itself.
- Completion of an outdated request cannot update a replaced or unmounted
  cell's UI. The application must still cancel requests or guard its own state
  updates when switching datasets.

Keep row keys stable. Use immutable row/value updates so the cell can reset
expansion and preview errors when its data changes. The `result` panel tab passes
these options through its existing `props` object.

## Formatting and action rules

Settings merge in this order: library defaults, table settings, cell settings.
An explicit `undefined` for `maxListSize` or `maxStringSize` removes that limit.
Omitted metadata preserves Unipika's automatic detection, including nested
incompleteness. Explicit `isIncomplete: false` overrides that detection, and
`copyText: ''` intentionally copies an empty string.

Copying uses the complete available text, regardless of line collapsing or the
HTML length limit. Incomplete values cannot be copied. If explicitly overriding
converter-induced incompleteness, the copy text is reconstructed without list
and string limits; server-truncated data cannot be recovered locally.

`maxVisibleLines` defaults to **5**. `collapseAfterLines` defaults to
`maxVisibleLines`; with **5/8**, up to eight lines remain visible and nine or more
collapse to five. Expanding a value is local and never calls preview.

When custom content handles its own expansion, opt out of the line limit and
the **Show more** / **Show less** buttons for that cell:

```tsx
getCellOptions={({row, column}) => ({
    disableTextExpansion: isChartCell(row, column),
})}
```

The option defaults to `false`. It applies to the entire cell, including any
text fallback. Copying, `maxInlineTextLength` and Preview keep their usual
behavior. See **Modules/QueryResults/Analytics/Per Cell Text Expansion**.

`maxInlineTextLength` has **no default limit**. At or above the configured text
length, a placeholder replaces HTML; complete values still support copying and
preview. URL and `audio/`, `video/`, `image/` tags bypass this limit. Explicit
`copyText` does not affect the length decision.

Incomplete tagged values display a localized placeholder. Without
`onCellPreview`, the warning remains but no preview button appears. Actions are
available on hover and keyboard focus; placeholders and errors keep actions
visible. Conversion errors affect only their own cell.

## Storybook verification

`Modules/QueryResults` provides these examples, all without `column.render`:

- **Standard Cell Types**: optional/null, binary, collections, URL, incomplete
  strings and tagged images, plus a malformed collection isolated to one cell.
- **Collapse Boundaries**: five, eight, and nine formatted lines with 5/8 settings.
- **Inline Preview And Retry**: asynchronous row replacement, removal of the
  50-item formatter limit, a rejected request, and successful retry.
- **Inline Media Preview**: asynchronous image/audio replacement using local PNG
  and WAV fixtures; no external network or modal window is needed.
- **External Modal Preview**: large complete text and incomplete tagged values,
  with an application-owned dialog and unchanged table props after preview.

In a browser, use Tab to reach actions and Enter/Space to activate them. Check
that expansion and row replacement update row height and keep the sticky header
aligned while scrolling. Check light and dark themes. DOM-only tests do not
verify this geometry.

## Standard Schema view

Use `defaultView="schema"` (or controlled `view="schema"`) to inspect columns
without result rows. The standard view displays one-based indices, column names,
and expandable types. `displayIndices` and `stripedRows` default to `true`;
`stickyHead` defaults to `MOVING`. These settings apply to both Result and Schema;
`stickyHead={false}` disables the sticky header. Schema preserves column order
and does not sort. Names use `column.header ?? column.name`; long text names have
a tooltip via `title`, while React headers remain React content.

Existing YQL `column.type` values work automatically: optional depth and tags are
shown next to their type, parameters use parentheses, and nested containers have
independent expand controls. Dict with Void values is shown as Set, all-Void
variants as Enum, and PostgreSQL types use `pg`/`_pg` names. Optional and Tagged
wrappers do not add indentation levels. Tags retain inner-to-outer order.

For a schema from another source, pass the optional, public
`QueryResultSchemaType` description through `column.schemaType`:

```tsx
import type {QueryResultColumn, QueryResultSchemaType} from '@gravity-ui/querieskit';

const vector: QueryResultSchemaType = {
  name: 'Vector',
  parameters: [3],
  tags: ['spatial'],
  children: [{label: 'coordinates', type: {name: 'Real', optionalDepth: 1}}],
};
const columns: QueryResultColumn<{position: string}>[] = [
  {name: 'position', type: ['DataType', 'String'], schemaType: vector},
];
```

`name` is unrestricted. `parameters` accepts strings, numbers, booleans and null;
`optionalDepth` is the number of optional wrappers. `tags` and `children` preserve
input order; each child has a `type` and an optional `label`. `schemaType` takes
priority over the YQL adapter only in Schema. The required `column.type` still
controls Result value formatting, which is unchanged.

Complex nodes at depths 0 and 1 start expanded; deeper nodes start collapsed.
Expand controls support Tab, Enter and Space and expose `aria-expanded`.
Expansion survives ordinary rerenders, including equivalent new type objects,
and collapsing a parent. Replacing a row's schema resets that row's expansion;
neighbouring rows retain their state. Persistence after unmount is not guaranteed.
Unknown tuple kinds display safe text. Damaged nodes display `Unknown` with a
focusable information control: hover or focus it to see the source value in a
tooltip. Healthy siblings continue rendering.

`renderSchema` still replaces the standard renderer; returning `null` or
`undefined` uses the standard view. Loading, empty and error states are unchanged.
Schema completeness depends on the supplied `columns`: pass the full list and use
`columnVisibility` to restrict only the Result view.

## Controlled result controls

`columnVisibility={{value, onChange}}` enables the built-in searchable selector
with explicit Apply and a selected count. Set `columnVisibility.showSelectedCount`
to `false` to hide the count on the button while keeping the draft count in the
popup. By default both counts are visible. `value: undefined` shows all current
columns; `[]` is an explicitly empty selection. Column names in `value` define
the display order. Unknown names are ignored for display without emitting a
change; they can become visible again when the columns return. Apply commits
the currently available selection. Schema always receives the full columns.

`pagination={{hasMore, loading, onLoadMore}}` adds a Load more button. The
application owns cursors, fetching, errors and appended rows. `hasMore` is never
inferred from `totalRows`. Use `pagination.loading` for a pending next page;
reserve top-level `loading` for initial result loading. Existing rows remain
visible during pagination, and clicks are blocked while pagination is loading.
Return failures through application UI, for example `toolbarContent`, retaining
the previous rows and permitting a retry when loading becomes false.

Both controls appear only in Result view. Toolbar order is view switch, row
count, `toolbarContent`, Load more, column selector, and custom `actions`.
Both configurations accept `buttonLabel` to override their localized caption
or accessible name. Existing slots and independently managed controls still work.

```tsx
<QueryResults
  columns={columns}
  rows={rows}
  columnVisibility={{value: selectedColumnNames, onChange: setSelectedColumnNames}}
  pagination={{hasMore, loading: loadingNextPage, onLoadMore: loadNextPage}}
  actions={<DownloadResults />}
/>
```

The **Controlled Results** story demonstrates asynchronous callbacks with
application-owned state and no Redux dependency.

## Per-cell types

`getCellType(context)` returns a YQL wire type for a single value; returning
`undefined` uses `column.type`. The same option is supported on
`QueryResultsTable`, result tabs and `NavigationPreview.view`, including preview
search. Use `row` and `column.name` to look up backend type metadata; `index`
is the current row position and can change when filtering or reordering.

The effective type drives formatting, copying, truncation and preview, while
`column.type` and `column.schemaType` continue to describe column headers and
Schema. The **Heterogeneous Cell Types** story shows strings, numbers and lists
in one column. Backend registry decoding remains the application's responsibility.

Storybook examples **Schema Acceptance**, **Schema Type Families**, **Schema Resize
And Scroll**, **Schema Updates**, and **Schema Without Table Decorations** cover
optional primitives, modifiers, all container families, neutral types, malformed
children, depth-four nesting, long names, scroll/resize, state preservation and
settings. Use Storybook's theme control to check light and dark themes. Expand
types before and after resizing and verify sticky header alignment. The real panel
integration is **Widgets/QueryExecutionPanel/Schema / Default Schema**.

## Integrating an existing result viewer

The optional adapters below let an application retain its own formatter, result
navigation and numbered pagination. Existing consumers keep the standard toolbar,
YQL formatter and row rendering when these options are omitted.

| Option                                  | Contract                                                                                                                                                         |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hideViewSwitcher` / `hideRowCount`     | Hide individual standard controls without removing other actions.                                                                                                |
| `renderToolbar({view, defaultToolbar})` | Replaces toolbar contents; return `defaultToolbar` to retain or compose them. `null` or `undefined` removes the toolbar.         |
| `footerContent`                         | Application content below the Result table, for example numbered pagination. Hidden in Schema and on result error.                                               |
| `getFormattedValue(context)`            | Supplies prepared HTML and text, bypassing Unipika conversion. Return `undefined` to use the standard formatter.                                                 |
| `renderCellContent(context)`            | Replaces only the value's content, retaining the cell's copy, expansion and preview controls. Return `undefined` for `defaultContent`, or `null` for no content. |
| `footerRows`                            | Separate aggregate rows with stable `id`, optional `label`, and source `row`. They do not contribute to `totalRows` or pagination.                               |
| `renderColumnHeader(column)`            | Replaces the complete header, including the default type tooltip, in either orientation. Can render `DataTypePopup` or an application header.                    |

To hide the complete toolbar, pass `renderToolbar={() => null}`.

### Prepared values and custom visualizations

`getFormattedValue` receives the resolved cell context and its effective `type`.
It can read an application-owned wrapper or cached worker output from the source
row. It does not have to reconstruct YQL wire values from already converted
Unipika nodes. The same hook works in `QueryResultsTable` and `NavigationPreview`;
preview search uses prepared `text`, ignoring clipboard overrides.

The result has required `html` and `text`, and optional `fullHtml`, `isIncomplete`
and `tag`. **HTML must be trusted, escaped formatter output.** Arbitrary backend
strings are not HTML: escape them in the formatter or use React content through
`renderCellContent`. `text` is literal clipboard text, including an intentional
empty string. `fullHtml` is a locally available expansion of `html`; it does not
mark a server-truncated value complete or initiate a request.

Cell options override prepared `text` (via `copyText`), `isIncomplete` and `tag`.
For example, `getCellOptions={() => ({copyText: ''})}` deliberately copies an empty
string. Incomplete values remain non-copyable. Unipika formatter settings do not
apply to prepared HTML. Preview and line collapsing retain their standard
behavior. `maxInlineTextLength` still replaces large content with the preview
placeholder; omit it when full local expansion should be available instead.

`renderCellContent` receives the resolved source context, effective type,
completeness, tag, `expanded`, and `defaultContent`. Use it for charts, histograms
or annotations without rebuilding cell actions. For non-wire chart payloads,
provide `getFormattedValue` as well, so the standard formatter does not attempt
to decode the payload. Formatting/content callback errors are isolated to the
cell. By contrast, the existing `column.render` intentionally replaces the
entire cell pipeline, including these new hooks.

```tsx
import {QueryResults} from '@gravity-ui/querieskit/modules/QueryResults';
import type {QueryResultFormattedValue} from '@gravity-ui/querieskit';

type Row = {id: string; sourceIndex: number; amount: QueryResultFormattedValue};

// rows and aggregates may hold escaped formatter output prepared by a worker.
// The application keeps original values separately for sorting and export.
<QueryResults<Row>
  columns={[{name: 'amount', type: ['DataType', 'Decimal', '22', '9'], sortable: true}]}
  rows={pageRows}
  rowKey={(row) => row.id}
  visibleRowIndex={(row) => row.sourceIndex + 1}
  getFormattedValue={({row}) => row.amount}
  footerRows={[{id: 'totals', label: 'Totals', row: aggregateRow}]}
  hideViewSwitcher
  hideRowCount
  footerContent={<ApplicationPagination />}
/>;
```

### Aggregate rows and application state

Normal orientation renders aggregates in the table footer; their labels appear
in the index column and are hidden when `displayIndices={false}`. Transposition appends
aggregate columns after the current source rows, with `label` (or `id`) as the
header. Column visibility applies equally to ordinary and aggregate cells.
Aggregates can be displayed without ordinary rows. Loading and errors keep their
normal precedence. With no visible fields the no-selected-columns state remains
available, including for aggregates-only results.

Cell callbacks receive the original aggregate `row`, `footer: true`, and an
`index` within `footerRows`. Ordinary callbacks keep their existing context.
Use `footer` when resolving cell metadata or handling preview; a footer index is
not a server row number. Footer IDs must be unique within `footerRows` and are
namespaced separately from source row identities. Keep aggregate objects stable
and replace them immutably when their values change.

Sorting, slicing pages, loading and aggregate calculation remain outside the
library. Sort the complete local result before slicing a page, retain stable
source row identities, and supply aggregates separately. For server pagination,
continue using the application's offset/limit or cursor requests. `footerContent`
does not change `pagination`: choose either a built-in control or a custom footer for page navigation.

When migrating YQL, retain unique internal column keys independently of display
names, since result columns can have duplicate labels. Connect existing presets,
download/export actions, number/JSON/YSON formatting settings and full-result
navigation in the application adapter. Keep scalar/untyped results in their
existing view. The library does not import YQL services, user settings or chart
runtimes.

## Numbered pages, formatting and default columns

**Modules/QueryResults/Pagination/SwitchModes** switches between all rows,
incremental loading and numbered pages for the same orders. Choose the UI
through the `pagination` prop (type `QueryResultsPaginationConfig`).

| Configuration | Rows supplied by the application | Controls |
| --- | --- | --- |
| Omitted | All rows, or an application-managed subset | No built-in navigation. Use `footerContent` for custom actions. |
| `mode: 'load-more'` or no mode | Accumulated rows, with optional `totalRows` | Load more while `hasMore` is true. |
| `mode: 'pages'` | One page, with `totalRows` | Page numbers, direct entry with Enter, optional page size selector. |

`QueryResultsPagination` retains the load-more contract. Existing callers can
omit `mode`, even when their cursor also contains `page` or `pageSize`. Only
`mode: 'pages'` opts into `QueryResultsNumberedPagination`. When reading a generic
configuration, check its mode before calling a mode-specific handler.

The toolbar shows a count for complete results, the number loaded for an unknown
total, and a one-based range for numbered pages. The range describes positions
in the result independently of row labels, hidden columns and aggregate rows.

See **Modules/QueryResults/Analytics** for a local result and a simulated server.
Both use the same controlled page navigation, sorting and formatting.

```tsx
<QueryResults
    columns={columns}
    rows={pageRows}
    totalRows={totalRows}
    pagination={{mode: 'pages', page, pageSize, pageSizeOptions: [10, 25, 50], loading: pending, onChange: requestPage}}
    formatterSettings={settings}
    formatterControls={{onChange: setSettings}}
    columnVisibility={{value: fields, defaultValue: defaultFields, onChange: setFields}}
/>
```

Pass a one-based page number and the total count of source rows. The application
receives `onChange(page, pageSize)` and supplies the next page. Keep the current
rows while `pagination.loading` is true. Labels start at `(page - 1) * pageSize`
in both orientations. Explicit `startIndex` or `visibleRowIndex` takes precedence.
With an unknown total use the existing `hasMore` and `onLoadMore` contract.
The field selector resets its draft to the available default IDs in order.
Apply commits the draft. The application owns persistence and schema matching.

The optional formatter button changes settings immediately through
`formatterControls.onChange`. Pass `groups` to show a subset of `numbers`,
`strings`, `limits` and `copy`. The standalone `QueryResultsSettings` module
accepts the same controls plus `value`. See **Modules/QueryResultsSettings/PrecisionAndCopy**.

- `numberFormat` supports `locale`, `useGrouping`, `notation` (standard or scientific)
  and `precision` (maximum fractional digits, 0 to 20). Pass exact integers and
  decimals as strings. If the runtime cannot format a decimal string exactly or
  more than 20 fractional digits are needed without explicit rounding, the
  formatter retains the original representation. Explicit column alignment
  overrides `numberAlign` in the regular orientation.
- `formatJsonStrings` indents valid JSON in plain String and Utf8 values,
  retaining numeric tokens. Invalid JSON keeps its ordinary string presentation.
- Newly formatted numbers and JSON copy their original values by default.
  `copyMode: 'formatted'` copies the formatted text. Explicit `'original'` also
  removes the outer formatting quotes from plain strings. These options target
  scalar cells. Prepared values keep their supplied text and `copyText` wins.
  Choose Default to restore the formatter's original copy behavior, including
  quotes on ordinary strings. Navigation preview searches the displayed text
  independently of the selected copy mode. Update worker-generated content in
  the application when settings change.

For charts, see [CellChart](../../components/CellChart/README.md). Import it
separately and return it from `renderCellContent` to retain standard cell actions.

## Embedded spacing

Set `--qp-query-results-toolbar-padding` and `--qp-query-results-content-padding`
on the results root or a parent. Both accept CSS padding shorthand. The toolbar
defaults to `var(--g-spacing-2) 0` and the content defaults to `0`.
