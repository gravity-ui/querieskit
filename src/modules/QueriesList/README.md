# List loading errors

`QueriesList`, `QueriesHistory`, `SavedQueries`, and `TutorialsHistory` accept
`error?: React.ReactNode`. The application owns the request, error content, retry
callback, and previously loaded items:

```tsx
<QueriesHistory
    items={items}
    search={search}
    loading={loading}
    error={error ? <HistoryLoadError onRetry={reload} /> : undefined}
/>
```

- Without items, loading shows the existing loading indicator, including during
  a retry while the previous error is still passed.
- Without items and after loading ends, an error replaces the empty state,
  including when search or filters are active.
- With items, an error appears above the list. Keep passing the successful items
  during a failed refresh; the component does not cache them.
- Search and filter controls remain available while loading or showing an error.
  The existing behavior of hiding controls for an unfiltered successful empty
  panel is unchanged.
- An error pauses automatic pagination. The application starts a retry explicitly
  and clears the error after success to restore automatic loading.
- `undefined`, `null`, and `false` mean no error. Without an error, existing loading
  and empty-state behavior is unchanged.

The error node owns its text, actions, and accessibility announcements. For
example, an application can supply a Gravity UI `Alert` with a retry button.

Storybook includes `InitialLoadError` and `BackgroundRefreshError` for all three
list modules. Retry simulates a successful response and clears the error.
