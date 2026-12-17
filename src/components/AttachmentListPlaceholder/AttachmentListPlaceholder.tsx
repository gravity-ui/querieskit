import {Plus} from '@gravity-ui/icons';
import {Folder} from '@gravity-ui/illustrations';
import {Button, Flex, Icon, Link, Text} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import React from 'react';
import type {AttachmentListPlaceholderProps} from '../../types/attachmentListPlaceholderProps';
import './AttachmentListPlaceholder.scss';
import i18n from './i18n';
export type {AttachmentListPlaceholderProps} from '../../types/attachmentListPlaceholderProps';

const block = cn('qp-attachment-list-placeholder');

export const AttachmentListPlaceholder = ({
    title: customerTitle,
    description: customerDescription,
    linkForDoc,
    linkText: customerLinkText,
    className,
    onAddFile,
    addFileText,
    actions,
    onAddLink,
    qa,
}: AttachmentListPlaceholderProps) => {
    const title = customerTitle ?? i18n('title_no-attachments');
    const description = customerDescription ?? i18n('context_add-attachment-for-request');
    const linkText = customerLinkText ?? i18n('action_attachments-help');

    return (
        <Flex
            direction="column"
            alignItems="center"
            justifyContent="center"
            gap={5}
            width="100%"
            height="100%"
            className={block(null, className)}
            data-qa={qa}
        >
            <Folder height={100} width={100} />

            <Flex gap={1} direction="column" alignItems="center">
                <Text variant="subheader-1">{title}</Text>
                <Text variant="body-1">{description}</Text>
                {linkForDoc && (
                    <Text variant="body-1">
                        <Link className={block('doc-link')} href={linkForDoc}>
                            {linkText}
                        </Link>
                    </Text>
                )}
            </Flex>

            {actions === undefined ? (
                <Flex gap={2}>
                    <Button onClick={onAddFile}>
                        <Icon data={Plus} />
                        {addFileText ?? i18n('action_add-file')}
                    </Button>

                    <Button onClick={onAddLink} view="outlined">
                        <Icon data={Plus} />
                        {i18n('action_add-link')}
                    </Button>
                </Flex>
            ) : (
                actions
            )}
        </Flex>
    );
};
