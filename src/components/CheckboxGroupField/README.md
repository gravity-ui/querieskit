# CheckboxGroupField

Use the controlled group directly, inside `createHistoryFilter`, or as a
`checkboxGroup` field in `SimpleForm`. Supply unique string IDs. `showSelectAll`
and `wrap` are opt-in. The group returns all item IDs in display order when
selecting all and an empty array when clearing. Map those arrays to request
parameters in the application.

```tsx
import {CheckboxGroupField} from '@gravity-ui/querieskit/components/CheckboxGroupField';

type Status = 'running' | 'completed';

<CheckboxGroupField<Status>
    title="Status"
    items={[
        {id: 'running', title: 'Running'},
        {id: 'completed', title: 'Completed'},
    ]}
    showSelectAll
    wrap
    value={statuses}
    onChange={setStatuses}
/>
```
