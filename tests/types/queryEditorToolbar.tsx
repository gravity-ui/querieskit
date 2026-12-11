import React from 'react';
import {QueryEditor, QueryEditorToolbar} from '../../src';
import type {QueryEditorToolbarProps} from '../../src';

declare const onRun: () => void;
declare const onEngineChange: (id: string) => void;
declare const onChange: (value: string) => void;

const toolbar = {engines: [{id: 'sql', title: 'SQL'}], onEngineChange, onRun};
const custom = {
    clusterSelector: <select />,
    afterEngineSelector: <select />,
    rightActionsSlot: <button>Publish</button>,
};
const customToolbar: QueryEditorToolbarProps = {...toolbar, ...custom};
<QueryEditorToolbar {...customToolbar} />;
const editor = {
    ...toolbar,
    engines: [{id: 'sql', title: 'SQL', language: 'sql'}],
    value: '',
    onChange,
};
<QueryEditor {...editor} {...custom} clusterId="west" />;

// @ts-expect-error The built-in cluster selector needs its change handler.
<QueryEditorToolbar {...toolbar} clusters={[]} />;
// @ts-expect-error The built-in cluster selector needs its options.
<QueryEditor {...editor} onClusterChange={onEngineChange} />;
