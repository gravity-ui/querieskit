import React, {useState} from 'react';
import {Button, Flex, Text} from '@gravity-ui/uikit';
import type {Meta, StoryObj} from '@storybook/react';
import {waitFor} from 'storybook/test';
// @ts-ignore Monaco's deep entrypoint does not expose its bundled declarations.
import * as monaco from 'monaco-editor/editor/editor.api';
import type {
    QueryComparisonItem,
    QueryComparisonProps,
    QueryComparisonVersionPair,
} from '../../types/queryComparison';
import {QueryComparison} from './QueryComparison';

const items: QueryComparisonItem[] = [
    {
        id: 'configuration',
        title: 'Configuration',
        language: 'json',
        original: '{\n  "environment": "production",\n  "timeout_ms": 30000\n}',
        modified: '{\n  "environment": "staging",\n  "timeout_ms": 60000\n}',
    },
    {
        id: 'query',
        title: 'query.sql',
        language: 'yql',
        original:
            'SELECT\n    user_id,\n    COUNT(*) AS orders\nFROM orders\nGROUP BY user_id\nLIMIT 100;',
        modified:
            'SELECT\n    user_id,\n    SUM(amount) AS revenue\nFROM orders\nWHERE status = "paid"\nGROUP BY user_id\nLIMIT 500;',
    },
    {id: 'added', title: 'new.sql', language: 'yql', original: null, modified: 'SELECT 42;'},
    {id: 'removed', title: 'old.sql', language: 'yql', original: 'SELECT 1;', modified: null},
];

function Example(props: QueryComparisonProps) {
    const [versions, setVersions] = useState(() => [
        {
            id: 'baseline',
            title: 'Query · version 1',
            values: props.items.map((item) => item.original),
        },
        {
            id: 'working',
            title: 'Query · version 2',
            values: props.items.map((item) => item.modified),
        },
        {
            id: 'latest',
            title: 'Query · version 3',
            values: props.items.map((item) =>
                item.language === 'yql' && item.modified !== null
                    ? `${item.modified}\n-- Latest version`
                    : item.modified,
            ),
        },
    ]);
    const [selection, setSelection] = useState<QueryComparisonVersionPair>({
        originalId: 'baseline',
        modifiedId: 'working',
    });
    const [draft, setDraft] = useState(() => props.items.map((item) => item.modified));
    const getVersion = (id: string) => {
        const version = versions.find((candidate) => candidate.id === id);
        if (!version) throw new Error(`Missing version ${id}`);
        return version;
    };
    const original = getVersion(selection.originalId);
    const modified = getVersion(selection.modifiedId);
    const selectVersions = (next: QueryComparisonVersionPair) => {
        setSelection(next);
        setDraft(getVersion(next.modifiedId).values);
    };
    const hasChanges = draft.some((value, index) => value !== modified.values[index]);
    const actions = {
        hasChanges,
        disabled: props.readOnly,
        onReset: () => setDraft(modified.values),
        onSave: () =>
            setVersions((current) =>
                current.map((version) =>
                    version.id === selection.modifiedId
                        ? {...version, values: [...draft]}
                        : version,
                ),
            ),
        onCreateQuery: () => {
            const id = `created-${versions.length}`;
            setVersions((current) => [
                ...current,
                {
                    id,
                    title: `New query ${versions.length - 2}`,
                    values: [...draft],
                },
            ]);
            setSelection((current) => ({...current, modifiedId: id}));
        },
    };

    return (
        <div style={{height: 800}}>
            <QueryComparison
                {...props}
                items={props.items.map((item, index) => ({
                    ...item,
                    original: original.values[index],
                    modified: draft[index],
                }))}
                onBlockChange={(id, value) =>
                    setDraft((current) =>
                        current.map((text, index) => (props.items[index].id === id ? value : text)),
                    )
                }
                versionSelection={{options: versions, ...selection, onChange: selectVersions}}
                actions={props.actions === false ? false : {...actions, ...props.actions}}
            />
        </div>
    );
}

const meta: Meta<typeof QueryComparison> = {
    title: 'Modules/QueryComparison',
    component: QueryComparison,
    parameters: {layout: 'fullscreen'},
    args: {items},
    render: (args) => <Example {...args} />,
};
export default meta;
type Story = StoryObj<typeof QueryComparison>;

export const Default: Story = {};
export const Unified: Story = {
    args: {defaultMode: 'unified'},
    play: async ({canvasElement}) => {
        const editors = await waitFor(
            () => {
                const instances = monaco.editor
                    .getDiffEditors()
                    .filter((instance) => canvasElement.contains(instance.getContainerDomNode()));
                if (instances.length !== items.length)
                    throw new Error('Diff editors are not mounted');
                return instances;
            },
            {timeout: 10_000},
        );
        // Unified mode hides the original editor; its deleted-line tokens can
        // otherwise stay lazy. Prepare both real models through Monaco's public
        // colorizer APIs before the visual test captures inline diff zones.
        await Promise.all(
            editors.map(async (instance) => {
                for (const view of [instance.getOriginalEditor(), instance.getModifiedEditor()]) {
                    const model = view.getModel();
                    if (!model) throw new Error('Missing diff model');
                    await monaco.editor.colorize(model.getValue(), model.getLanguageId(), {});
                    monaco.editor.colorizeModelLine(model, model.getLineCount());
                    // The cursor marker is not part of the file comparison appearance.
                    view.updateOptions({hideCursorInOverviewRuler: true});
                    view.render(true);
                }
                instance.layout();
            }),
        );
        canvasElement.setAttribute('data-monaco-ready', 'true');
    },
};
export const ReadOnly: Story = {args: {readOnly: true}};
export const Viewer: Story = {args: {readOnly: true, actions: false}};
export const CreateOnly: Story = {
    args: {readOnly: true, actions: {visibleActions: ['createQuery'], disabled: false}},
};
export const Loading: Story = {args: {items: [], loading: true, actions: false}};

/**
 * Edit the right side, then toggle loading in Controls. The draft stays mounted.
 */
export const Refreshing: Story = {args: {items: [items[1]], loading: true}};

function RetryExample(props: QueryComparisonProps) {
    const [failed, setFailed] = useState(true);
    const [selection, setSelection] = useState<QueryComparisonVersionPair>({
        originalId: 'v1',
        modifiedId: 'v2',
    });
    const comparisonItems = props.items.map((item) => ({
        ...item,
        original: selection.originalId === 'v1' ? item.original : item.modified,
        modified: selection.modifiedId === 'v1' ? item.original : item.modified,
    }));
    const error = failed && (
        <Flex alignItems="center" gap={2}>
            <Text color="danger">Unable to load versions</Text>
            <Button onClick={() => setFailed(false)}>Retry</Button>
        </Flex>
    );

    return (
        <div style={{height: 800}}>
            <QueryComparison
                {...props}
                items={failed ? [] : comparisonItems}
                versionSelection={{
                    ...selection,
                    options: [
                        {id: 'v1', title: 'Query · version 1'},
                        {id: 'v2', title: 'Query · version 2'},
                    ],
                    onChange: setSelection,
                }}
                error={error}
            />
        </div>
    );
}

export const LoadError: Story = {
    args: {readOnly: true, actions: false},
    render: (args) => <RetryExample {...args} />,
};
export const QueryOnly: Story = {args: {items: [items[1]]}};
export const Empty: Story = {args: {items: []}};
export const IdenticalAndEmpty: Story = {
    args: {
        items: [
            {
                id: 'same',
                title: 'Identical',
                original: 'SELECT 1;',
                modified: 'SELECT 1;',
                language: 'yql',
            },
            {id: 'empty', title: 'Empty file', original: '', modified: ''},
        ],
    },
};
export const LongContent: Story = {
    args: {
        items: [
            {
                id: 'long',
                title: 'Long query',
                language: 'yql',
                original: Array.from({length: 300}, (_, index) => `SELECT ${index};`).join('\n'),
                modified: Array.from({length: 300}, (_, index) => `SELECT ${index * 2};`).join(
                    '\n',
                ),
            },
        ],
    },
};
