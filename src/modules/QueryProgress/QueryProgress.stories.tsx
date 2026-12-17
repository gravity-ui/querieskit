import React, {useState} from 'react';
import type {Meta, StoryObj} from '@storybook/react';
import {Button, Flex, SegmentedRadioGroup, Text} from '@gravity-ui/uikit';

import {demoEdges, demoNodes} from '../../components/QueryGraph/story/demoData';
import {timelineItems, timelineStatuses} from '../QueryTimeline/story/demoData';
import {QueryProgress} from './QueryProgress';

const meta: Meta<typeof QueryProgress> = {
    title: 'Modules/QueryProgress',
    component: QueryProgress,
    tags: ['autodocs'],
    args: {
        graphProps: {nodes: demoNodes, edges: demoEdges},
        timelineProps: {
            items: timelineItems,
            statuses: timelineStatuses,
            now: Date.UTC(2026, 8, 25, 10, 1, 20),
        },
    },
    decorators: [
        (Story) => (
            <div style={{height: 640}}>
                <Story />
            </div>
        ),
    ],
};

export default meta;
type Story = StoryObj<typeof QueryProgress>;

export const Default: Story = {};
export const Timeline: Story = {args: {defaultView: 'timeline'}};

export const WithoutTimelineData: Story = {
    args: {defaultView: 'timeline', timelineProps: undefined},
};

const popupHeights = {stages: 40, details: 390, jobs: 1200};

function ResizableNodePopup() {
    const [section, setSection] = useState('details');
    const [clicked, setClicked] = useState(false);

    return (
        <Flex direction="column" gap={3}>
            <Text variant="subheader-1">Node details</Text>
            <SegmentedRadioGroup value={section} onUpdate={setSection}>
                <SegmentedRadioGroup.Option value="stages">Stages</SegmentedRadioGroup.Option>
                <SegmentedRadioGroup.Option value="details">Details</SegmentedRadioGroup.Option>
                <SegmentedRadioGroup.Option value="jobs">Jobs</SegmentedRadioGroup.Option>
            </SegmentedRadioGroup>
            <Flex
                direction="column"
                justifyContent="space-between"
                style={{height: popupHeights[section as keyof typeof popupHeights], flexShrink: 0}}
            >
                <Text>{section} content</Text>
                <Button onClick={() => setClicked(true)}>
                    {clicked ? 'Last item reached' : 'Last item'}
                </Button>
            </Flex>
        </Flex>
    );
}

export const PopupNearViewportBottom: Story = {
    args: {
        graphProps: {
            nodes: [{id: 'operation', kind: 'operation', name: 'Operation', status: 'running'}],
            edges: [],
            renderNodePopup: () => <ResizableNodePopup />,
        },
    },
    render: (args) => (
        <div style={{paddingTop: 'max(0px, calc(100vh - 420px))'}}>
            <div style={{height: 400}}>
                <QueryProgress {...args} />
            </div>
        </div>
    ),
};

function CompactResizableProgress(args: React.ComponentProps<typeof QueryProgress>) {
    const [height, setHeight] = useState(195);

    return (
        <Flex direction="column" gap={2}>
            <Flex gap={2}>
                <Button onClick={() => setHeight(195)}>Height 195 px</Button>
                <Button onClick={() => setHeight(400)}>Height 400 px</Button>
            </Flex>
            <div style={{height, overflow: 'hidden'}}>
                <QueryProgress {...args} />
            </div>
        </Flex>
    );
}

export const CompactResizable: Story = {
    args: {
        graphProps: {
            nodes: [
                {id: 'completed', kind: 'operation', name: 'Completed node', status: 'completed'},
            ],
            edges: [],
        },
    },
    render: (args) => <CompactResizableProgress {...args} />,
};

export const CompactLoading: Story = {
    render: (args) => <CompactResizableProgress {...args} />,
    args: {graphProps: {nodes: [], edges: [], loading: true}},
};

export const CompactEmpty: Story = {
    render: (args) => <CompactResizableProgress {...args} />,
    args: {graphProps: {nodes: [], edges: []}},
};

export const CompactError: Story = {
    render: (args) => <CompactResizableProgress {...args} />,
    args: {
        graphProps: {
            nodes: [],
            edges: [],
            errorContent: (
                <>
                    <span>Error details start</span>
                    {Array.from({length: 30}, (_, index) => (
                        <React.Fragment key={index}>
                            <br />
                            Failed operation details {index + 1}
                        </React.Fragment>
                    ))}
                    <br />
                    <span>Error details end</span>
                </>
            ),
        },
    },
};

export const NodePopupActions: Story = {
    args: {
        graphProps: {
            nodes: [
                {
                    ...demoNodes[2],
                    name: 'Transform_daily_orders_and_calculate_order_totals_by_region',
                },
            ],
            edges: [],
            renderNodePopupActions: ({node}) => (
                <Button size="s" onClick={() => navigator.clipboard.writeText(node.id)}>
                    Copy ID
                </Button>
            ),
        },
    },
};
