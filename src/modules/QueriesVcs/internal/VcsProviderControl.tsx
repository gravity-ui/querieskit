import React from 'react';
import {ChevronDown, CircleQuestion} from '@gravity-ui/icons';
import {Button, Flex, Icon, Text, Tooltip} from '@gravity-ui/uikit';
import type {SelectRenderControlProps} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import i18n from '../i18n';
import './VcsProviderControl.scss';

const block = cn('qp-vcs-provider-control');

type Props = Pick<SelectRenderControlProps, 'triggerProps' | 'disabled'> & {
    controlRef: React.Ref<HTMLElement>;
    title: string;
    placeholder: boolean;
    hint: React.ReactNode;
};

/** Sibling buttons keep the hint focusable without nesting a button in the Select trigger. */
export function VcsProviderControl({
    controlRef,
    triggerProps,
    disabled,
    title,
    placeholder,
    hint,
}: Props) {
    const ref = controlRef;
    return (
        <div className={block()}>
            <Button
                {...triggerProps}
                ref={(element: HTMLButtonElement | null) => {
                    if (typeof ref === 'function') ref(element);
                    else if (ref) ref.current = element;
                }}
                view="outlined"
                width="max"
                className={block('trigger')}
            >
                <Flex alignItems="center" className={block('content')}>
                    <Text
                        ellipsis
                        color={disabled || placeholder ? 'hint' : 'primary'}
                        className={block('title')}
                    >
                        {title}
                    </Text>
                    <Icon data={ChevronDown} size={16} className={block('arrow', {disabled})} />
                </Flex>
            </Button>
            <Tooltip content={hint}>
                <Button
                    view="flat-secondary"
                    size="s"
                    className={block('hint')}
                    aria-label={i18n('action_provider-help')}
                >
                    <Icon data={CircleQuestion} size={16} />
                </Button>
            </Tooltip>
        </div>
    );
}
