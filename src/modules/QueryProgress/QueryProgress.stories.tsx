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
