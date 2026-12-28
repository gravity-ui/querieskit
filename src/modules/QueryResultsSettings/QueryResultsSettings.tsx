import React, {useState} from 'react';
import {
    Button,
    Checkbox,
    Flex,
    Icon,
    NumberInput,
    Popup,
    RadioGroup,
    Text,
} from '@gravity-ui/uikit';
import Sliders from '@gravity-ui/icons/svgs/sliders.svg';
import cn from 'bem-cn-lite';
import type {
    QueryResultFormatterSettings,
    QueryResultsSettingsProps,
} from '../../types/queryResults';
import i18n from './i18n';
import './QueryResultsSettings.scss';

const block = cn('qp-query-results-settings');

export const QueryResultsSettings = ({
    value = {},
    onChange,
    groups = ['numbers', 'strings', 'limits', 'copy'],
}: QueryResultsSettingsProps) => {
    const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
    const [open, setOpen] = useState(false);
    const title = i18n('title_format');
    const {numberFormat = {}} = value;
    const update = (patch: QueryResultFormatterSettings) => onChange({...value, ...patch});
    const updateNumbers = (patch: QueryResultFormatterSettings['numberFormat']) =>
        update({numberFormat: {...numberFormat, ...patch}});

    return (
        <>
            <Button
                ref={setAnchor}
                view="flat"
                selected={open}
                aria-label={title}
                title={title}
                aria-expanded={open}
                onClick={() => setOpen(!open)}
            >
                <Icon data={Sliders} size={16} />
            </Button>
            <Popup
                anchorElement={anchor}
                placement="bottom-end"
                open={open}
                onOpenChange={setOpen}
                aria-label={title}
            >
                <Flex direction="column" gap={3} className={block()}>
                    <Text variant="subheader-2">{title}</Text>
                    {groups.includes('numbers') && (
                        <Flex direction="column" gap={2}>
                            <NumberInput
                                label={i18n('field_precision')}
                                controlProps={{'aria-label': i18n('field_precision')}}
                                min={0}
                                max={20}
                                hasClear
                                placeholder={i18n('value_auto')}
                                value={numberFormat.precision ?? null}
                                onUpdate={(precision) =>
                                    updateNumbers({
                                        precision:
                                            precision === null ? undefined : Math.trunc(precision),
                                    })
                                }
                            />
                            <Checkbox
                                checked={numberFormat.useGrouping ?? false}
                                onUpdate={(useGrouping) => updateNumbers({useGrouping})}
                            >
                                {i18n('field_grouping')}
                            </Checkbox>
                            <Checkbox
                                checked={numberFormat.notation === 'scientific'}
                                onUpdate={(enabled) =>
                                    updateNumbers({notation: enabled ? 'scientific' : 'standard'})
                                }
                            >
                                {i18n('field_scientific')}
                            </Checkbox>
                            <Checkbox
                                checked={value.numberAlign === 'right'}
                                onUpdate={(enabled) =>
                                    update({numberAlign: enabled ? 'right' : 'left'})
                                }
                            >
                                {i18n('field_align')}
                            </Checkbox>
                        </Flex>
                    )}
                    {groups.includes('strings') && (
                        <Flex direction="column" gap={2}>
                            <Checkbox
                                checked={value.formatJsonStrings ?? false}
                                onUpdate={(formatJsonStrings) => update({formatJsonStrings})}
                            >
                                {i18n('field_json')}
                            </Checkbox>
                            <Checkbox
                                checked={value.omitStructNull ?? true}
                                onUpdate={(omitStructNull) => update({omitStructNull})}
                            >
                                {i18n('field_null')}
                            </Checkbox>
                            <Checkbox
                                checked={value.binaryAsHex ?? true}
                                onUpdate={(binaryAsHex) => update({binaryAsHex})}
                            >
                                {i18n('field_binary')}
                            </Checkbox>
                            <Checkbox
                                checked={value.escapeWhitespace ?? false}
                                onUpdate={(escapeWhitespace) => update({escapeWhitespace})}
                            >
                                {i18n('field_whitespace')}
                            </Checkbox>
                        </Flex>
                    )}
                    {groups.includes('limits') && (
                        <Flex direction="column" gap={2}>
                            {(['maxStringSize', 'maxListSize'] as const).map((field) => {
                                const label =
                                    field === 'maxStringSize'
                                        ? i18n('field_characters')
                                        : i18n('field_items');
                                return (
                                    <NumberInput
                                        key={field}
                                        label={label}
                                        controlProps={{'aria-label': label}}
                                        hasClear
                                        min={1}
                                        placeholder={i18n('value_unlimited')}
                                        value={value[field] ?? null}
                                        onUpdate={(size) =>
                                            update({
                                                [field]:
                                                    size === null ? undefined : Math.trunc(size),
                                            })
                                        }
                                    />
                                );
                            })}
                        </Flex>
                    )}
                    {groups.includes('copy') && (
                        <Flex direction="column" gap={1}>
                            <Text variant="subheader-1">{i18n('field_copy')}</Text>
                            <RadioGroup
                                aria-label={i18n('field_copy')}
                                direction="vertical"
                                value={value.copyMode ?? 'default'}
                                options={[
                                    {value: 'default', content: i18n('value_copy-default')},
                                    {value: 'original', content: i18n('value_copy-original')},
                                    {value: 'formatted', content: i18n('value_copy-formatted')},
                                ]}
                                onUpdate={(mode) =>
                                    update({
                                        copyMode:
                                            mode === 'original' || mode === 'formatted'
                                                ? mode
                                                : undefined,
                                    })
                                }
                            />
                        </Flex>
                    )}
                </Flex>
            </Popup>
        </>
    );
};
