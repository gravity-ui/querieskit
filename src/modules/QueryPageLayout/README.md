# QueryPageLayout

A data-independent page shell with a resizable sidebar and
one or two workspaces. Loading data, creating queries and persisting preferences
remain the application's responsibility.

```tsx
import {QueryPageLayout} from '@gravity-ui/querieskit/modules/QueryPageLayout';

<div style={{height: '100vh'}}>
  <QueryPageLayout
    sidebar={<ApplicationSidebar />}
    header="First query"
    secondaryHeader="Second query"
    secondary={<ApplicationWorkspace query={secondQuery} />}
  >
    <ApplicationWorkspace query={firstQuery} />
  </QueryPageLayout>
</div>;
```

Omit `secondary` to disable split view and hide the split button. The layout never
creates query data. With secondary content supplied, the button opens or closes
that workspace alongside the primary one. It does not hide the sidebar.

## Headers

`header` and `secondaryHeader` accept React nodes or render callbacks. The standard
header places the supplied node before the split button. A callback owns the
whole header and receives `{splitToggle, split}`. The toggle is supplied only to
the rightmost visible workspace: primary when closed, secondary when split.
The other header receives `null`. Place global actions next to that toggle.

```tsx
<QueryPageLayout
  sidebar={<ApplicationSidebar />}
  header={({splitToggle}) => <ApplicationHeader actions={splitToggle} />}
  secondaryHeader={({splitToggle}) => <ApplicationHeader actions={splitToggle} />}
  secondary={<SecondWorkspace />}
>
  <FirstWorkspace />
</QueryPageLayout>
```

Callbacks are not components; put hooks in the components they return. The
secondary content stays mounted while closed, and primary content never moves
between parents. Keep component types and keys stable to retain drafts and editor
state. Applications should suspend unnecessary background work in the hidden
workspace according to their controlled split state.

## Layout state

Set `sidebarHidden` to hide the sidebar and its resize handle. Its content stays
mounted and the workspaces use the released width. Pass `sidebarId` to associate
an external toggle with the sidebar using `aria-controls`.

`sidebarWidth` / `onSidebarWidthChange`, `split` / `onSplitChange`, and
`splitRatio` / `onSplitRatioChange` can each be controlled independently. Callbacks
propose changes; controlled props must be updated by the parent. Prop changes and
container resizing do not emit callbacks.

Uncontrolled defaults are `defaultSidebarWidth={300}`, `defaultSplit={false}` and
`defaultSplitRatio={0.5}`. The ratio describes the primary fraction of the available
workspace width, excluding the sidebar and separators. Preferred sizes survive
closing split view and resizing the container; only their rendered values are
clamped. Changing defaults after mounting does not reset local state.

The sidebar minimum is 240px; each visible workspace has a 320px minimum. Separators
are 6px wide. A narrow container scrolls horizontally instead of hiding content.
Both separators support pointer dragging and keyboard arrow/Home/End resizing.
Focus follows the split button when it moves between headers.

`className` styles the root. `classNames` adds external positioning classes to
`layout`, `sidebar`, `sidebarDivider`, `workspace` and `content` regions. Workspace
and content classes apply to both panes. Each slot owns its content styling; the
layout owns positioning and resizing between regions. Provide a bounded parent
height.

## Related compositions

`QueryWorkspaceLayout` arranges an editor above execution results inside either
workspace. `QueryPage` adds query/comparison tabs and workspace retention.

Storybook: `SingleWorkspace`, `SplitWorkspaces`, `CustomHeader`, and `Controlled`.
