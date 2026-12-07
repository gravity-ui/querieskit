import type React from 'react';

export type ErrorTreeSeverity = 'error' | 'warning' | 'info';

export type ErrorTreePosition = {
    row: number;
    column: number;
};

export type ErrorTreeItem = {
    /** Stable and unique among siblings, including top-level roots. */
    id: string;
    severity: ErrorTreeSeverity;
    /** Optional text displayed alongside the severity icon. */
    severityLabel?: string;
    message: string;
    code?: string | number;
    position?: ErrorTreePosition;
    attributes?: Record<string, unknown>;
    children?: ErrorTreeItem[];
};

export type ErrorTreeProps = {
    /** Independent message trees in display order. An empty array renders no messages. */
    roots: ErrorTreeItem[];
    className?: string;
    defaultExpanded?: boolean;
    defaultInfoExpanded?: boolean;
    /** Maximum preview length in Unicode code points. A non-negative integer enables wrapped messages. */
    messagePreviewLength?: number;
    renderAttributes?: (
        attributes: Record<string, unknown>,
        item: ErrorTreeItem,
    ) => React.ReactNode;
    onPositionClick?: (item: ErrorTreeItem, position: ErrorTreePosition) => void;
};
