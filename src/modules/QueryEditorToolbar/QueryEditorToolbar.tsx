import React from 'react';
import {Button, Divider, DropdownMenu, Flex, Icon, Select} from '@gravity-ui/uikit';
import PlayIcon from '@gravity-ui/icons/svgs/play.svg';
import StopIcon from '@gravity-ui/icons/svgs/circle-stop.svg';
import SquareDashedTextIcon from '@gravity-ui/icons/svgs/square-dashed-text.svg';
import CheckIcon from '@gravity-ui/icons/svgs/list-check.svg';
import PaperclipIcon from '@gravity-ui/icons/svgs/paperclip.svg';
import ParametersIcon from '@gravity-ui/icons/svgs/sliders-vertical.svg';
import GearIcon from '@gravity-ui/icons/svgs/gear.svg';
import EllipsisIcon from '@gravity-ui/icons/svgs/ellipsis.svg';
import SaveIcon from '@gravity-ui/icons/svgs/floppy-disk.svg';
import ShareIcon from '@gravity-ui/icons/svgs/arrow-shape-turn-up-right.svg';
import cn from 'bem-cn-lite';
import type {QueryEditorToolbarAction, QueryEditorToolbarProps} from '../../types/queryEditor';
import i18n from './i18n';
import './QueryEditorToolbar.scss';

const block = cn('qp-query-editor-toolbar');

const ActionButton = ({
    action,
    showLabel,
}: {
    action: QueryEditorToolbarAction;
    showLabel: boolean;
}) => {
    const {title, icon, onClick, disabled, loading} = action;

    return (
        <Button
            title={title}
            aria-label={title}
            view="flat"
            onClick={onClick}
            disabled={disabled}
            loading={loading}
        >
            <Icon data={icon} size={16} />
            {showLabel && title}
        </Button>
    );
};

export function QueryEditorToolbar(props: QueryEditorToolbarProps) {
    const showPrimaryLabels = props.primaryActionsView !== 'icons';
    const actions = [
        {
            id: 'run',
            ...(props.onStop
                ? {
                      title: i18n('action_stop'),
                      icon: StopIcon,
                      onClick: props.onStop,
                      view: 'normal' as const,
                  }
                : {
                      title: i18n('action_run'),
                      icon: PlayIcon,
                      onClick: props.onRun,
                      view: 'action' as const,
                  }),
        },
        {
            id: 'format',
            title: i18n('action_format'),
            icon: SquareDashedTextIcon,
            onClick: props.onFormat,
            view: 'flat',
        },
        {
            id: 'validate',
            title: i18n('action_validate'),
            icon: CheckIcon,
            onClick: props.onValidate,
            view: 'flat',
        },
    ] as const;

    const selectors = (
        <Flex
            wrap
            gap={2}
            alignItems="center"
            justifyContent="end"
            grow={1}
            className={block('selectors')}
        >
            {props.clusterSelector === undefined ? (
                <Select
                    view="clear"
                    label={`${i18n('field_cluster')}:`}
                    aria-label={i18n('field_cluster')}
                    className={block('select')}
                    value={props.clusterId === undefined ? [] : [props.clusterId]}
                    options={props.clusters.map(({id, title, disabled}) => ({
                        value: id,
                        content: title,
                        disabled,
                    }))}
                    disabled={!props.clusters.length}
                    onUpdate={([id]) => {
                        if (id !== undefined && id !== props.clusterId) {
                            props.onClusterChange(id);
                        }
                    }}
                />
            ) : (
                props.clusterSelector
            )}
            <Select
                view="clear"
                label={`${i18n('field_engine')}:`}
                aria-label={i18n('field_engine')}
                className={block('select')}
                value={props.engineId === undefined ? [] : [props.engineId]}
                options={props.engines.map(({id, title, disabled}) => ({
                    value: id,
                    content: title,
                    disabled,
                }))}
                disabled={!props.engines.length}
                onUpdate={([id]) => {
                    if (id !== undefined && id !== props.engineId) {
                        props.onEngineChange(id);
                    }
                }}
            />
            {props.afterEngineSelector}
        </Flex>
    );
    const rightActions =
        props.rightActionsSlot === undefined ? (
            <DefaultRightActions {...props} />
        ) : (
            props.rightActionsSlot
        );

    return (
        <Flex wrap alignItems="center" gap={2} className={block()}>
            <Flex wrap gap={1} alignItems="center">
                {actions
                    .filter(
                        ({id}) =>
                            (id === 'run' && props.onStop) || !props.hiddenActions?.includes(id),
                    )
                    .map(({id, title, icon, onClick, view}) => {
                        const state =
                            id === 'run' && props.onStop ? undefined : props.actionStates?.[id];

                        return (
                            <Button
                                key={id}
                                view={view}
                                size="m"
                                title={title}
                                aria-label={title}
                                onClick={onClick}
                                {...state}
                                disabled={!onClick || state?.disabled}
                            >
                                <Icon data={icon} size={16} />
                                {showPrimaryLabels && title}
                            </Button>
                        );
                    })}
                {props.extraPrimaryActions?.map((action) => (
                    <ActionButton key={action.id} action={action} showLabel={showPrimaryLabels} />
                ))}
                {Boolean(props.additionalActions?.length) && (
                    <DropdownMenu
                        items={props.additionalActions?.map(({id, title, onClick, disabled}) => ({
                            id,
                            text: title,
                            action: onClick,
                            disabled,
                        }))}
                        renderSwitcher={(switcherProps) => (
                            <Button
                                {...switcherProps}
                                view="flat"
                                title={i18n('action_more')}
                                aria-label={i18n('action_more')}
                            >
                                <Icon data={EllipsisIcon} size={16} />
                            </Button>
                        )}
                    />
                )}
            </Flex>
            {props.renderControls ? (
                props.renderControls(selectors, rightActions)
            ) : (
                <>
                    {selectors}
                    <Flex wrap gap={1} alignItems="center" className={block('actions')}>
                        <Divider orientation="vertical" className={block('divider')} />
                        {rightActions}
                    </Flex>
                </>
            )}
        </Flex>
    );
}

function DefaultRightActions(props: QueryEditorToolbarProps) {
    const {panels} = props;
    const showLabels = props.rightActionsView === 'icons-with-text';

    return (
        <>
            {props.onShareClick && (
                <Button
                    view="flat"
                    title={i18n('action_share')}
                    aria-label={i18n('action_share')}
                    ref={props.shareButtonRef}
                    aria-expanded={props.shareOpen}
                    aria-haspopup="dialog"
                    onClick={props.onShareClick}
                >
                    <Icon data={ShareIcon} size={16} />
                    {showLabels && i18n('action_share')}
                </Button>
            )}
            {props.saveProps && (
                <DropdownMenu
                    disabled={props.saveProps.disabled || props.saveProps.loading}
                    popupProps={{placement: 'bottom-start'}}
                    items={[
                        {text: i18n('action_save'), action: props.saveProps.onSave},
                        {
                            text: i18n('action_save-as'),
                            action: props.saveProps.onSaveAs,
                        },
                    ]}
                    renderSwitcher={(switcherProps) => (
                        <Button
                            {...switcherProps}
                            view="flat"
                            title={i18n('action_save')}
                            aria-label={i18n('action_save')}
                            disabled={props.saveProps?.disabled}
                            loading={props.saveProps?.loading}
                        >
                            <Icon data={SaveIcon} size={16} />
                            {showLabels && i18n('action_save')}
                        </Button>
                    )}
                />
            )}
            {props.rightActions?.map((action) => (
                <ActionButton key={action.id} action={action} showLabel={showLabels} />
            ))}
            {panels && !props.hiddenPanels?.includes('attachments') && (
                <Button
                    view="flat"
                    title={i18n('action_attachments')}
                    aria-label={i18n('action_attachments')}
                    selected={panels.activePanel === 'attachments'}
                    aria-expanded={panels.activePanel === 'attachments'}
                    aria-controls={panels.attachmentsId}
                    onClick={() => panels.onPanelToggle('attachments')}
                >
                    <Icon data={PaperclipIcon} size={16} />
                    {showLabels && i18n('action_attachments')}
                </Button>
            )}
            {panels && !props.hiddenPanels?.includes('parameters') && (
                <Button
                    view="flat"
                    size="m"
                    title={i18n('action_parameters')}
                    aria-label={i18n('action_parameters')}
                    selected={panels.activePanel === 'parameters'}
                    aria-expanded={panels.activePanel === 'parameters'}
                    aria-controls={panels.parametersId}
                    onClick={() => panels.onPanelToggle('parameters')}
                >
                    <Icon data={ParametersIcon} size={16} />
                    {showLabels && i18n('action_parameters')}
                </Button>
            )}
            {panels && !props.hiddenPanels?.includes('settings') && (
                <Button
                    view="flat"
                    title={i18n('action_settings')}
                    aria-label={i18n('action_settings')}
                    selected={panels.activePanel === 'settings'}
                    aria-expanded={panels.activePanel === 'settings'}
                    aria-controls={panels.settingsId}
                    onClick={() => panels.onPanelToggle('settings')}
                >
                    <Icon data={GearIcon} size={16} />
                    {showLabels && i18n('action_settings')}
                </Button>
            )}
        </>
    );
}
