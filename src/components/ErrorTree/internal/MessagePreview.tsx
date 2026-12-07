import React, {useMemo, useState} from 'react';
import {Button} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';

import i18n from '../i18n';

import './MessagePreview.scss';

const block = cn('qp-error-tree-message-preview');

export function MessagePreview({
    message,
    length,
    className,
}: {
    message: string;
    length: number;
    className?: string;
}) {
    const [expanded, setExpanded] = useState(false);
    const preview = useMemo(() => {
        if (message.length <= length) {
            return message;
        }

        let end = 0;
        let count = 0;
        for (const character of message) {
            if (count === length) {
                break;
            }
            end += character.length;
            count++;
        }
        return message.slice(0, end);
    }, [message, length]);

    return (
        <div className={block(null, className)}>
            <span className={block('text')}>
                {expanded || preview === message ? message : `${preview}…`}
            </span>
            {preview !== message && (
                <Button
                    className={block('toggle')}
                    size="s"
                    view="flat-secondary"
                    aria-expanded={expanded}
                    onClick={() => setExpanded((value) => !value)}
                >
                    {expanded ? i18n('action_collapse-message') : i18n('action_expand-message')}
                </Button>
            )}
        </div>
    );
}
