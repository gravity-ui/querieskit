import React, {useState} from 'react';
import type {Meta, StoryObj} from '@storybook/react';
import {CheckboxGroupField} from './CheckboxGroupField';

const meta: Meta<typeof CheckboxGroupField> = {
    title: 'Components/CheckboxGroupField',
    component: CheckboxGroupField,
    tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof CheckboxGroupField>;

type Status = 'running' | 'completed' | 'failed';

export const SelectAll: Story = {
    render: function StatusFilter() {
        const [value, setValue] = useState<Status[]>(['running']);

        return (
            <div style={{width: 240}}>
                <CheckboxGroupField<Status>
                    title="Status"
                    value={value}
                    onChange={setValue}
                    items={[
                        {id: 'running', title: 'Running'},
                        {id: 'completed', title: 'Completed'},
                        {id: 'failed', title: 'Failed'},
                    ]}
                    showSelectAll
                    wrap
                />
            </div>
        );
    },
};
