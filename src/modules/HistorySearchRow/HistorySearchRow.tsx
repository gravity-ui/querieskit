import {Flex, Text} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import React from 'react';
import {HistoryPrivateIcon} from '../../components/HistoryPrivateIcon';
import {QueryDuration} from '../../components/QueryDuration';
import {QueryStatusIcon} from '../../components/QueryStatusIcon';
import {RowActionsMenu} from '../../components/RowActionsMenu';
import {SearchRowLayout} from '../../components/SearchRowLayout';
import {isFieldVisible} from '../../helpers/isFieldVisible';
import {formatTimeCanonical} from '../../helpers/time';
import type {QueryHistoryRow} from '../../types/history';
import type {HistorySearchRowProps as Props} from '../../types/historySearchRowProps';
import {HistoryComparisonCheckbox} from '../HistoryRow';
import {resolveMonacoLanguage} from './helpers/resolveMonacoLanguage';
import './HistorySearchRow.scss';
export type {HistorySearchRowProps as Props} from '../../types/historySearchRowProps';

const block = cn('qp-history-search-row');

export const HistorySearchRow = <T extends QueryHistoryRow>({
    item,
    actions,
    isActive,
    visibleFields,
    editing,
    comparison,
    renderLink,
}: Props<T>) => {
    const {href, status, startTime, endTime, engine, mode, isPrivate, query, previewLineNumber} =
        item;
    const hasMenu = Boolean(actions?.length) && !comparison?.enabled;

    return (
        <SearchRowLayout
            query={query}
            previewLineNumber={previewLineNumber}
            language={resolveMonacoLanguage(engine)}
            href={href}
            disabled={Boolean(editing?.enabled) || Boolean(comparison?.enabled)}
            renderLink={renderLink}
            className={block({compared: comparison?.checked})}
            header={
                <>
                    <HistoryComparisonCheckbox title={item.title} comparison={comparison} />
                    <Flex gap={2} alignItems="center" wrap="wrap" className={block('header')}>
                        <QueryStatusIcon status={status} className={block('icon')} />
                        {isFieldVisible<QueryHistoryRow>(visibleFields, 'duration') &&
                            startTime !== undefined && (
                                <QueryDuration
                                    status={status}
                                    startTime={startTime}
                                    endTime={endTime}
                                />
                            )}
                        {isFieldVisible<QueryHistoryRow>(visibleFields, 'mode') && mode && (
                            <Text color="complementary">{mode}</Text>
                        )}
                        {isFieldVisible<QueryHistoryRow>(visibleFields, 'startTime') &&
                            startTime !== undefined && (
                                <Text color="complementary" className={block('start-time')}>
                                    {formatTimeCanonical(startTime)}
                                </Text>
                            )}
                        {isFieldVisible<QueryHistoryRow>(visibleFields, 'engine') && engine && (
                            <Text color="complementary">{engine}</Text>
                        )}
                        {isFieldVisible<QueryHistoryRow>(visibleFields, 'isPrivate') && (
                            <HistoryPrivateIcon isPrivate={isPrivate} />
                        )}
                    </Flex>
                    {hasMenu && (
                        <Flex alignItems="center" className={block('actions')}>
                            {isActive && <RowActionsMenu item={item} actions={actions} size="s" />}
                        </Flex>
                    )}
                </>
            }
        />
    );
};
