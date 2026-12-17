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
