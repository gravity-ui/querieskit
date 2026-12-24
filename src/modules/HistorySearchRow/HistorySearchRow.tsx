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
import {useMetadataLayout} from './useMetadataLayout';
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
    const showMenu = isActive && Boolean(actions?.length) && !comparison?.enabled;

    const showDuration =
        startTime !== undefined && isFieldVisible<QueryHistoryRow>(visibleFields, 'duration');
    const showStartTime =
        startTime !== undefined && isFieldVisible<QueryHistoryRow>(visibleFields, 'startTime');
    const showMode = Boolean(mode) && isFieldVisible<QueryHistoryRow>(visibleFields, 'mode');
    const {headerRef, startTimeRef, hideDuration, hideMode} = useMetadataLayout({
        status,
        showDuration,
        showStartTime,
        showMode,
    });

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
                    <Flex
                        ref={headerRef}
                        grow={1}
                        gap={2}
                        alignItems="center"
                        wrap="wrap"
                        className={block('header')}
                    >
                        <QueryStatusIcon status={status} className={block('icon')} />
                        {showDuration && (
                            <QueryDuration
                                className={block('field', {hidden: hideDuration})}
                                status={status}
                                startTime={startTime}
                                endTime={endTime}
                            />
                        )}
                        {showMode && (
                            <Text
                                color="complementary"
                                className={block('field', {hidden: hideMode})}
                            >
                                {mode}
                            </Text>
                        )}
                        {showStartTime && (
                            <Text color="complementary" ref={startTimeRef}>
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
                    {showMenu && (
                        <div className={block('actions')}>
                            <RowActionsMenu item={item} actions={actions} size="s" />
                        </div>
                    )}
                </>
            }
        />
    );
};
