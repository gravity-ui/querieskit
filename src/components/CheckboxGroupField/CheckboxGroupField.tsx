import React from 'react';
import {Checkbox, Flex, Text} from '@gravity-ui/uikit';
import type {CheckboxGroupFieldProps} from '../../types/simpleFormFields';
import i18n from './i18n';

export const CheckboxGroupField = <TId extends string = string>({
    value = [],
    items,
    title,
    onChange,
    showSelectAll = false,
    wrap = false,
}: CheckboxGroupFieldProps<TId>) => {
    const selected = new Set(value);
    const allSelected = items.length > 0 && items.every(({id}) => selected.has(id));
    const partiallySelected = !allSelected && items.some(({id}) => selected.has(id));

    const handleChange = (id: TId, checked: boolean) => {
        onChange(checked ? [...value, id] : value.filter((item) => item !== id));
    };

    return (
        <Flex direction="column" gap={4} role="group" aria-label={title}>
            <Text variant="body-1">{title}</Text>
            <Flex gap={4} wrap={wrap || undefined}>
                {showSelectAll && (
                    <Checkbox
                        checked={allSelected}
                        indeterminate={partiallySelected}
                        disabled={!items.length}
                        onUpdate={(checked) => onChange(checked ? items.map(({id}) => id) : [])}
                    >
                        {i18n('action_all')}
                    </Checkbox>
                )}
                {items.map(({id, title: label}) => (
                    <Checkbox
                        key={id}
                        checked={selected.has(id)}
                        onUpdate={(checked) => handleChange(id, checked)}
                    >
                        {label}
                    </Checkbox>
                ))}
            </Flex>
        </Flex>
    );
};
