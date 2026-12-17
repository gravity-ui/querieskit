import React, {useState} from 'react';
import type {Meta, StoryObj} from '@storybook/react';
import {action} from 'storybook/actions';
import {Button, DropdownMenu, Select} from '@gravity-ui/uikit';
import {QueryEditorToolbar} from '@gravity-ui/querieskit/modules/QueryEditorToolbar';

const engines = [
    {id: 'sql', title: 'SQL'},
    {id: 'spark', title: 'Spark'},
];

const CustomToolbar = () => {
    const [engineId, setEngineId] = useState('sql');
    const [cluster, setCluster] = useState(['production']);
    const [version, setVersion] = useState(['stable']);
    const [pinned, setPinned] = useState(false);

    return (
        <QueryEditorToolbar
            engines={engines}
            engineId={engineId}
            onEngineChange={setEngineId}
            onRun={() => action('Run query')({engineId, cluster: cluster[0], version: version[0]})}
            hiddenActions={['format', 'validate']}
            clusterSelector={
                <Select
                    aria-label="Cluster"
                    label="Cluster:"
                    filterable
                    value={cluster}
                    onUpdate={setCluster}
                    options={[
                        {value: 'production', content: 'Production'},
                        {value: 'staging', content: 'Staging'},
                    ]}
                />
            }
            afterEngineSelector={
                <Select
                    aria-label="Version"
                    label="Version:"
                    value={version}
                    onUpdate={setVersion}
                    options={[
                        {value: 'stable', content: 'Stable'},
                        {value: 'preview', content: 'Preview'},
                    ]}
                />
            }
            rightActionsSlot={
                <>
                    <Button selected={pinned} onClick={() => setPinned(!pinned)}>
                        {pinned ? 'Unpin' : 'Pin'}
                    </Button>
                    <DropdownMenu
                        renderSwitcher={(props) => <Button {...props}>Export</Button>}
                        items={[
                            {text: 'Query text', action: action('Export query text')},
                            {text: 'Configuration', action: action('Export configuration')},
                        ]}
                    />
                </>
            }
        />
    );
};

const meta = {
    title: 'Modules/QueryEditorToolbar',
    component: CustomToolbar,
} satisfies Meta<typeof CustomToolbar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const CustomControls: Story = {};

export const RunAndStop: Story = {
    render: function RunAndStopExample() {
        const [isRunning, setIsRunning] = useState(false);
        const [engineId, setEngineId] = useState('sql');

        return (
            <QueryEditorToolbar
                engines={engines}
                engineId={engineId}
                onEngineChange={setEngineId}
                clusterSelector={null}
                onRun={() => setIsRunning(true)}
                onStop={isRunning ? () => setIsRunning(false) : undefined}
                actionStates={{run: {disabled: isRunning}}}
                hiddenActions={['format', 'validate']}
            />
        );
    },
};

export const Responsive: Story = {
    render: function ResponsiveExample() {
        const [engineId, setEngineId] = useState('sql');
        const [clusterId, setClusterId] = useState('production');

        return (
            <QueryEditorToolbar
                responsive={{visibility: {validate: 'expanded'}}}
                engines={engines}
                engineId={engineId}
                onEngineChange={setEngineId}
                clusters={[
                    {id: 'production', title: 'Production'},
                    {id: 'staging', title: 'Staging'},
                ]}
                clusterId={clusterId}
                onClusterChange={setClusterId}
                onRun={action('Run')}
                onFormat={action('Format')}
                onValidate={action('Validate')}
                saveProps={{onSave: action('Save'), onSaveAs: action('Save as')}}
                panels={{
                    activePanel: null,
                    parametersId: 'parameters',
                    attachmentsId: 'attachments',
                    settingsId: 'settings',
                    onPanelToggle: action('Toggle panel'),
                }}
                actionOverrides={{settings: {indicator: <span aria-hidden>●</span>}}}
            />
        );
    },
};
