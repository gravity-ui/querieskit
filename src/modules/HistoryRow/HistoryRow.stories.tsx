import React from 'react';
import type {Meta, StoryObj} from '@storybook/react';
import {HistoryRow} from './HistoryRow';
import {QueryListRowAction} from '../../types/queryList';
import {QueryHistoryRow} from '../../types/history';

const now = Date.now();
const min = 60 * 1000;

const makeRow = (overrides: Partial<QueryHistoryRow>): QueryHistoryRow => ({
    id: 1,
    title: 'Query 1',
    status: 'completed',
    engine: 'YQL',
    mode: 'batch',
    isPrivate: false,
    startTime: now - 5 * min,
    endTime: now - min,
    height: 64,
    ...overrides,
});

const defaultActions: Array<QueryListRowAction<QueryHistoryRow>> = [
    {text: 'Run again', onClick: (row) => alert(`Run: ${row.title}`)},
    {text: 'Copy', onClick: (row) => alert(`Copy: ${row.title}`)},
    {text: 'Delete', onClick: (row) => alert(`Delete: ${row.title}`)},
];

const meta: Meta<typeof HistoryRow> = {
    title: 'Modules/HistoryRow',
    component: HistoryRow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
    },
    args: {
        item: makeRow({}),
        isActive: false,
        index: 0,
        actions: defaultActions,
    },
    decorators: [
        (Story) => (
            <div style={{width: 380}}>
                <Story />
            </div>
        ),
    ],
};

export default meta;
type Story = StoryObj<typeof HistoryRow>;

/** Default row with a ready-to-use actions menu */
export const Default: Story = {
    args: {
        item: makeRow({isPrivate: true}),
        isActive: true,
    },
};

/** Actions keep their space next to a truncated title in a narrow sidebar. */
export const Narrow: Story = {
    args: {
        item: makeRow({title: 'Query with a long title in a narrow history sidebar'}),
        isActive: true,
    },
    decorators: [
        (Story) => (
            <div style={{width: 280}}>
                <Story />
            </div>
        ),
    ],
};

/** Comparison mode — row highlighted as checked, menu is hidden */
export const ComparisonMode: Story = {
    args: {
        comparison: {
            enabled: true,
            checked: true,
        },
    },
};

/** Comparison mode is enabled globally, but this row is not checked yet */
export const ComparisonModeUnchecked: Story = {
    args: {
        comparison: {
            enabled: true,
            checked: false,
        },
    },
};

/** Title editing mode */
export const EditingMode: Story = {
    args: {
        editing: {
            enabled: true,
            onSubmit: (_item, title) => alert(`Saved: ${title}`),
            onCancel: () => alert('Cancelled'),
        },
    },
};

/** Editing keeps the same list-row height and leaves room for the actions menu. */
export const EditingNarrow: Story = {
    ...Narrow,
    args: {...Narrow.args, ...EditingMode.args},
    decorators: [
        (Story) => (
            <div style={{width: 240, height: 52}}>
                <Story />
            </div>
        ),
    ],
};
