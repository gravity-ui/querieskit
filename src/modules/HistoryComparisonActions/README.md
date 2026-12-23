# HistoryComparisonActions

The history list includes this footer when `comparison.enabled` is true.
Pass the same controlled `comparison` configuration to render it separately
in a custom layout.

```tsx
<HistoryComparisonActions comparison={comparison} />
```

Reset selection calls `onCancel`. Compare queries calls `onCompare` and stays
disabled while `comparedRowIds` contains fewer than two IDs. Both buttons have
localized tooltips and accessible names. Use Tab to focus an enabled button and
Enter or Space to activate it.
