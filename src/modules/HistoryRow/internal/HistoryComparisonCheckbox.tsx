import {Checkbox, Label} from '@gravity-ui/uikit';
import React from 'react';
import type {QueryListRowRenderData} from '../../../types/queryList';
import i18n from '../i18n';

type Props = {
    title: string;
    comparison: QueryListRowRenderData['comparison'];
};

export const HistoryComparisonCheckbox = ({title, comparison}: Props) => {
    if (!comparison?.enabled) {
        return null;
    }

    const {checked, pinnedSide} = comparison;
    const isOriginal = pinnedSide === 'original';
    const ariaLabel = pinnedSide
        ? i18n(isOriginal ? 'context_pinned-left' : 'context_pinned-right', {title})
        : i18n('action_select-for-comparison', {title});

    const handleClick = (event: React.MouseEvent) => {
        // The label also triggers an input click. Only let the input toggle the row.
        if (!(event.target instanceof HTMLInputElement)) {
            event.stopPropagation();
        }
    };

    return (
        <>
            <span onClick={handleClick}>
                <Checkbox checked={checked} controlProps={{'aria-label': ariaLabel}} />
            </span>
            {pinnedSide && (
                <Label size="xs" theme="info">
                    {i18n(isOriginal ? 'value_pinned-left' : 'value_pinned-right')}
                </Label>
            )}
        </>
    );
};
