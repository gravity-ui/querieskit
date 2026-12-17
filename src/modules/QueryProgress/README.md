# QueryProgress

Use `graphProps.renderNodePopupActions` to place controls next to the node title.
The application supplies the action and its accessible name. The popup retains
the built-in sections and wraps long titles.

```tsx
<QueryProgress
    graphProps={{
        nodes,
        edges,
        renderNodePopupActions: ({node}) => (
            <Button onClick={() => openDetails(node.id)}>Open details</Button>
        ),
    }}
/>
```

The same prop is available directly on `QueryGraph`. If you also use
`renderNodePopup`, the actions are part of `defaultContent`. Replacing the whole
popup replaces its header as well.
