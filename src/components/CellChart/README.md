# CellChart

Use a `CellChart` anywhere a compact preview is useful. Activation with a click,
Enter or Space opens the detailed view. The component observes visibility to
mount only the thumbnails near the user. It does not virtualize table rows.

```tsx
<QueryResults
    columns={columns}
    rows={rows}
    getCellOptions={({column}) => ({
        disableTextExpansion: column.name === 'visitors',
    })}
    renderCellContent={({row, column, defaultContent, isIncomplete}) => {
        if (column.name !== 'visitors' || isIncomplete) return undefined;
        return (
            <CellChart
                type="line"
                title={row.site}
                categories={['Mon', 'Tue', 'Wed']}
                series={[{name: 'Visitors', data: row.visitors}]}
                fallback={defaultContent}
            />
        );
    }}
/>
```

The example assumes the source column contains a list of numbers understood by
the table formatter. For a custom payload supply `getFormattedValue` with
escaped HTML and complete clipboard text. The visitors column opts out of text
expansion while retaining copy and preview. This also applies to the cell's
textual fallback if chart data is invalid or the renderer fails.

Line, area and bar series share ordered categories with equal lengths. The
default labels start at 1. If any labels repeat, the expanded chart prefixes
each label with its one-based position to keep the categories distinct.
Each thumbnail uses its own vertical domain.

Use `null` for missing readings, for example `data: [3, 5, null, 0, 7]`.
The third category keeps its position and contributes nothing to the vertical
domain. Lines and filled areas break at gaps, and bars leave the slot empty.
Each series can have different gaps. The chart uses `fallback` when no series
contains a number. See **Components/CellChart/Missing Values**.

Use `bar` for vertical bars and `bar-y` for horizontal bars. For a linear
horizontal axis, supply `xValues` instead of `categories`. Each series must
have one reading per coordinate. Scatter plots require `xValues`. Line and
area plots accept either axis. Numeric X coordinates for an area must be
strictly increasing. Repeated or decreasing coordinates trigger `fallback`.
Scatter plots derive their horizontal range from points with a reading in at
least one series. The final two points below are much farther apart than the
first two.

```tsx
<CellChart type="scatter" xValues={[1, 2, 100]} series={[{name: 'Latency', data: [7, 9, 15]}]} />
```

Pie charts take a single series of `{name, value}` slices with non-negative
values and a positive total. Heatmaps take a single series of `{x, y, value}`
cells. Each pair of category labels must be unique. Categories appear in
first-seen order, with the first Y label at the bottom. Color intensity
tracks the range of values in the cell.

Histogram series contain ordered non-overlapping intervals `{from, to, count}`.
The horizontal axis preserves interval widths. On a linear axis the area
represents frequency, so the height is frequency divided by interval width.
Relative mode divides each count by the corresponding series total first.
The logarithmic axis omits empty bins, and an all-zero series remains empty.
Hover or focus an interval for bounds and frequency.

See **Components/CellChart** for presentation modes, unequal intervals and
1,000 sortable rows with a transpose control.

## TypeScript migration from 5.11.0

Existing numeric arrays remain valid inputs. Code that reads numeric series
from `CellChartProps` must handle `null` before doing arithmetic. To read
category labels, narrow with `'categories' in props`. Excluding histograms
alone also leaves pie charts and heatmaps in the union.

## Importing Perspective charts

`convertPerspectiveChart` reads a decoded `{config, payload}` object.
`config` may be a JSON string or an object. `payload` is an array of records.
The application identifies the `perspective.chart` tag and decodes wire values.
The helper has no runtime dependency on Perspective or React.

```tsx
import {convertPerspectiveChart} from '@gravity-ui/querieskit/helpers/convertPerspectiveChart';
import {CellChart} from '@gravity-ui/querieskit/components/CellChart';

const result = convertPerspectiveChart({
    config: '{"plugin":"X/Y Line"}',
    payload: [{x: 1, y: 3}, {x: 2, y: 7}, {x: 100, y: 5}],
});

if (result.status === 'ready') {
    return <CellChart {...result.chart} title="Latency" fallback={defaultContent} />;
}
return defaultContent;
```

The root package also exports the helper and the types `PerspectiveChartResult`
and `CellChartData`. The latter contains just the chart type, series and
coordinates. Supply the title, class and fallback at render time.

| Plugin | CellChart | Default fields | Explicit selection |
| --- | --- | --- | --- |
| `X/Y Line`, `X/Y Scatter` | `line`, `scatter` | numeric `x`, `y` | `columns: [xField, yField]` |
| `Y Line`, `Y Area`, `X Bar`, `Y Bar` | `line`, `area`, `bar-y`, `bar` | category `x`, measure `y` | `group_by: [categoryField]`, `columns: [measure, ...]` |
| `Pie` | `pie` | `category`, `value` | `columns: [labelField, valueField]` |
| `Heatmap` | `heatmap` | `x`, `y`, `value` | `columns: [xField, yField, valueField]` |

Categorical charts support one group field. Each group must be unique unless
a single `split_by` field and a single explicit measure are supplied. In that
case provide exactly one row per group and series pair. Use an explicit
`null` for missing readings. For example, the following configuration expects
one record per day and region.

```json
{
    "plugin": "Y Line",
    "group_by": ["day"],
    "split_by": ["region"],
    "columns": ["sales"],
    "sort": [["day", "asc"]]
}
```

Each `group_by` or `split_by` field must consistently contain either numbers
or strings. Mixing types in one field returns `invalid-data` so numeric and
text keys such as `1` and `"1"` cannot merge into a single label.

Input order is preserved unless a single `asc` or `desc` sort is specified.
Sort by a selected field containing only numbers or only strings. With
`split_by`, sort by the group field. The helper does not aggregate, filter
or evaluate expressions.

Keep standard cell rendering for incomplete values and for any status other
than `ready` (`invalid-config`, `invalid-data`, `empty-data`, `unsupported-plugin`
or `unsupported-configuration`). Only set `disableTextExpansion` for cells
rendered as charts. See **Components/CellChart/Perspective Charts** for a
table with all six example payloads.
