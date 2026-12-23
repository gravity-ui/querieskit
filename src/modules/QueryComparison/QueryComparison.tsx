import React, {useState} from 'react';
import {Flex, Loader, Text} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import type {QueryComparisonProps} from '../../types/queryComparison';
import {ComparisonBlock} from './internal/ComparisonBlock';
import {ComparisonToolbar} from './internal/ComparisonToolbar';
import i18n from './i18n';
import './QueryComparison.scss';

const block = cn('qp-query-comparison');

export function QueryComparison({
    items,
    loading,
    error,
    onBlockChange,
    readOnly = !onBlockChange,
    mode: controlledMode,
    defaultMode = 'split',
    onModeChange,
    header,
    versionSelection,
    actions,
    maxBlockHeight = 600,
    className,
}: QueryComparisonProps) {
    const [localMode, setLocalMode] = useState(defaultMode);
    const mode = controlledMode ?? localMode;
    const hasError = error !== undefined && error !== null && typeof error !== 'boolean';
    const isEmpty = !loading && !hasError && items.length === 0;

    return (
        <Flex direction="column" gap={3} className={block(null, className)}>
            <ComparisonToolbar
                className={block('toolbar')}
                header={header}
                versionSelection={versionSelection}
                actions={actions}
                mode={mode}
                onModeChange={(next) => {
                    if (controlledMode === undefined) setLocalMode(next);
                    onModeChange?.(next);
                }}
            />
            <Flex direction="column" gap={3} className={block('list')}>
                {loading && (
                    <Flex justifyContent="center" role="status" aria-label={i18n('value_loading')}>
                        <Loader size="m" />
                    </Flex>
                )}
                {!loading && hasError && error}
                {isEmpty && <Text color="secondary">{i18n('value_empty')}</Text>}
                {items.map((item) => (
                    <ComparisonBlock
                        key={item.id}
                        item={item}
                        mode={mode}
                        readOnly={readOnly}
                        onChange={onBlockChange}
                        maxHeight={maxBlockHeight}
                    />
                ))}
            </Flex>
        </Flex>
    );
}
