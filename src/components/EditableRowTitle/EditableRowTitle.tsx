import {Text, TextInput} from '@gravity-ui/uikit';
import React, {KeyboardEvent, useEffect, useState} from 'react';
import cn from 'bem-cn-lite';
import type {EditableRowTitleProps} from '../../types/editableRowTitleProps';
import {QueryListRow} from '../../types/queryList';
import './EditableRowTitle.scss';
export type {EditableRowTitleProps} from '../../types/editableRowTitleProps';

const block = cn('qp-editable-row-title');

export const EditableRowTitle = <T extends QueryListRow>({
    item,
    editing,
}: EditableRowTitleProps<T>) => {
    const [title, setTitle] = useState(item.title);
    const isEditing = Boolean(editing?.enabled);
    const isTitleEmpty = !title.trim();

    useEffect(() => {
        setTitle(item.title);
    }, [item.id, item.title]);

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        event.stopPropagation();

        if (event.key === 'Enter') {
            event.preventDefault();
            const nextTitle = title.trim();

            if (!nextTitle) {
                return;
            }

            if (nextTitle === item.title) {
                editing?.onCancel?.(item);
                setTitle(item.title);
                return;
            }

            editing?.onSubmit?.(item, nextTitle);
        }

        if (event.key === 'Escape') {
            editing?.onCancel?.(item);
            setTitle(item.title);
        }
    };

    if (isEditing) {
        return (
            <div
                className={block()}
                onClick={(event) => event.stopPropagation()}
                onMouseDown={(event) => event.stopPropagation()}
            >
                <TextInput
                    autoFocus
                    value={title}
                    size="s"
                    validationState={isTitleEmpty ? 'invalid' : undefined}
                    onKeyDown={handleKeyDown}
                    onUpdate={setTitle}
                />
            </div>
        );
    }

    return <Text ellipsis>{item.title}</Text>;
};
