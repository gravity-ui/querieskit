# QueriesHistory

## Narrow panels

Use `rowMinWidth` (pixels) when the metadata needs more space than the panel can
provide. The virtualized list scrolls horizontally while the header, search and
comparison controls keep their normal width. The active row's action menu stays
within reach while scrolling. Long titles still use ellipsis.

```tsx
<QueriesHistory
    items={items}
    search={search}
    rowMinWidth={360}
    getRowActions={getRowActions}
/>
```

Omit `rowMinWidth` to fit rows to the panel as before. Full-text search results
and custom rows supplied via `renderRowItem` keep their own layout. Comparison
mode continues to hide row actions.

## Select a comparison pair

```tsx
import {QueriesHistory, useQueryComparisonSelection} from '@gravity-ui/querieskit';
import type {QueryHistoryRow} from '@gravity-ui/querieskit';

const {comparison, getComparisonActions} = useQueryComparisonSelection<QueryHistoryRow>({
    items,
    onCompare: ({original, modified}) => openComparison(original, modified),
});

<QueriesHistory
    items={items}
    search={search}
    comparison={comparison}
    getRowActions={(item) => [...getCustomActions(item), ...getComparisonActions(item)]}
/>
```

The two menu actions pin the first query on the left (`original`) or right
(`modified`). You can also call `startComparison(item, side)` from your own UI.
The hook exposes `canCompare` for custom controls. Selecting a third query
replaces the unpinned one. Unchecking the pinned query keeps the remaining
query on its side and pins it. Unchecking the last query, cancelling or
confirming exits selection mode. The application opens the comparison.

Pass `items` to use updated rows at confirmation time. Rows hidden by filters
or pagination retain their selected values. Both history and full-text results
support row selection without following links.

For a controlled list, supply your own `comparison` and `getRowActions`.
The optional `comparison.pinned` field takes `{id, side}`. Include that ID in
`comparedRowIds`. Custom renderers receive `comparison.pinnedSide` for the
pinned row. The list leaves replacement and ordering to the consumer.
