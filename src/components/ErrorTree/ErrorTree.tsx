import React from 'react';
import cn from 'bem-cn-lite';

import type {ErrorTreeProps} from '../../types/errorTree';
import {ErrorTreeNode} from './internal/ErrorTreeNode';

const block = cn('qp-error-tree');

export function ErrorTree({
    roots,
    className,
    defaultExpanded = true,
    defaultInfoExpanded = false,
    messagePreviewLength,
    renderAttributes,
    onPositionClick,
}: ErrorTreeProps) {
    const previewLength =
        messagePreviewLength !== undefined &&
        Number.isSafeInteger(messagePreviewLength) &&
        messagePreviewLength >= 0
            ? messagePreviewLength
            : undefined;

    return (
        <div className={block(null, className)}>
            {roots.map((root) => (
                <ErrorTreeNode
                    key={root.id}
                    item={root}
                    level={0}
                    defaultNodeExpanded={defaultExpanded}
                    defaultExpanded={defaultExpanded}
                    defaultInfoExpanded={defaultInfoExpanded}
                    messagePreviewLength={previewLength}
                    renderAttributes={renderAttributes}
                    onPositionClick={onPositionClick}
                />
            ))}
        </div>
    );
}
