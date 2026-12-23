import ArrowRightArrowLeftIcon from '@gravity-ui/icons/svgs/arrow-right-arrow-left.svg';
import ArrowRotateRightIcon from '@gravity-ui/icons/svgs/arrow-rotate-right.svg';
import {ActionTooltip, Button, Flex, Icon} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import React from 'react';
import type {HistoryComparisonActionsProps} from '../../types/historyComparisonActionsProps';
import type {QueryListRow} from '../../types/queryList';
import i18n from './i18n';
import './HistoryComparisonActions.scss';
export type {HistoryComparisonActionsProps} from '../../types/historyComparisonActionsProps';

const block = cn('qp-history-comparison-actions');

export const HistoryComparisonActions = <T extends QueryListRow>({
    comparison: {enabled, comparedRowIds, onCompare, onCancel},
    className,
}: HistoryComparisonActionsProps<T>) => {
    if (!enabled) {
        return null;
    }

    const resetLabel = i18n('action_reset-selection');
    const compareLabel = i18n('action_compare-queries');

    return (
        <Flex
            gap={3}
            alignItems="center"
            justifyContent="center"
            className={block(null, className)}
        >
            <ActionTooltip title={resetLabel}>
                <Button aria-label={resetLabel} onClick={onCancel} width="max">
                    <Icon data={ArrowRotateRightIcon} size={16} />
                </Button>
            </ActionTooltip>
            <ActionTooltip title={compareLabel}>
                <Button
                    aria-label={compareLabel}
                    view="action"
                    onClick={onCompare}
                    disabled={comparedRowIds.length < 2}
                    width="max"
                >
                    <Icon data={ArrowRightArrowLeftIcon} size={16} />
                </Button>
            </ActionTooltip>
        </Flex>
    );
};
