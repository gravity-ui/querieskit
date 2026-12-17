import React from 'react';
import {
    Button,
    Divider,
    DropdownMenu,
    type DropdownMenuItem,
    Flex,
    Icon,
    Popup,
    Select,
    useForkRef,
} from '@gravity-ui/uikit';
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
import type {
    QueryEditorToolbarAction,
    QueryEditorToolbarActionId,
    QueryEditorToolbarActionOverride,
    QueryEditorToolbarProps,
} from '../../types/queryEditor';
import {useToolbarLayout} from './useToolbarLayout';
import i18n from './i18n';
import './QueryEditorToolbar.scss';

const block = cn('qp-query-editor-toolbar');

type ToolbarAction = Omit<QueryEditorToolbarAction, 'onClick'> &
    QueryEditorToolbarActionOverride & {
        onClick?: () => void;
        view?: 'normal' | 'action' | 'flat';
        panelId?: string;
        selected?: boolean;
        share?: boolean;
        save?: QueryEditorToolbarProps['saveProps'];
    };

const getCustomAction = (action: QueryEditorToolbarAction): ToolbarAction => {
    const {id, title, icon, onClick, loading, disabled} = action;

    return {id, title, icon, onClick, loading, disabled};
};

const getActions = (props: QueryEditorToolbarProps) => {
    const {panels, hiddenActions, actionStates, onStop, saveProps, actionOverrides} = props;
    const standard = (
        id: QueryEditorToolbarActionId,
        action: Omit<ToolbarAction, 'id'>,
    ): ToolbarAction => {
        return {...action, id, ...actionOverrides?.[id]};
    };

    const primary: ToolbarAction[] = [];
    if (onStop) {
        primary.push(
            standard('stop', {
                title: i18n('action_stop'),
                icon: StopIcon,
                onClick: onStop,
                view: 'normal',
            }),
        );
    } else if (!hiddenActions?.includes('run')) {
        primary.push(
            standard('run', {
                title: i18n('action_run'),
                icon: PlayIcon,
                onClick: props.onRun,
                view: 'action',
                ...actionStates?.run,
            }),
        );
    }
    if (!hiddenActions?.includes('format')) {
        primary.push(
            standard('format', {
                title: i18n('action_format'),
                icon: SquareDashedTextIcon,
                onClick: props.onFormat,
                ...actionStates?.format,
            }),
        );
    }
    if (!hiddenActions?.includes('validate')) {
        primary.push(
            standard('validate', {
                title: i18n('action_validate'),
                icon: CheckIcon,
                onClick: props.onValidate,
                ...actionStates?.validate,
            }),
        );
    }

    const right: ToolbarAction[] = [];
    if (props.rightActionsSlot !== undefined) {
        return {primary, right};
    }
    if (props.onShareClick) {
        right.push(
            standard('share', {
                title: i18n('action_share'),
                icon: ShareIcon,
                onClick: props.onShareClick,
                share: true,
            }),
        );
    }
    if (saveProps) {
        right.push(
            standard('save', {
                title: i18n('action_save'),
                icon: SaveIcon,
                onClick: saveProps.onSave,
                save: saveProps,
                disabled: saveProps.disabled,
                loading: saveProps.loading,
            }),
        );
    }
    right.push(...(props.rightActions ?? []).map(getCustomAction));
    if (panels) {
        const panelActions = [
            {
                id: 'attachments',
                title: i18n('action_attachments'),
                icon: PaperclipIcon,
                panelId: panels.attachmentsId,
            },
            {
                id: 'parameters',
                title: i18n('action_parameters'),
                icon: ParametersIcon,
                panelId: panels.parametersId,
            },
            {
                id: 'settings',
                title: i18n('action_settings'),
                icon: GearIcon,
                panelId: panels.settingsId,
            },
        ] as const;
        for (const {id, ...action} of panelActions) {
            if (!props.hiddenPanels?.includes(id)) {
                right.push(
                    standard(id, {
                        ...action,
                        selected: panels.activePanel === id,
                        onClick: () => panels.onPanelToggle(id),
                    }),
                );
            }
        }
    }

    return {primary, right};
};

const getSaveItems = (save: NonNullable<ToolbarAction['save']>, title: string) => {
    return [
        {text: title, action: save.onSave},
        {text: i18n('action_save-as'), action: save.onSaveAs},
    ];
};

const getMenuItems = (action: ToolbarAction): DropdownMenuItem[] => {
    const {title, icon, disabled, loading, save, indicator, selected, onClick} = action;
    const items = save ? getSaveItems(save, title) : [{text: title, action: () => onClick?.()}];

    return items.map((item) => ({
        ...item,
        disabled: disabled || loading || !onClick,
        selected,
        iconStart: <Icon data={icon} size={16} />,
        iconEnd: indicator,
    }));
};

const ActionButton = ({
    action,
    showLabel,
    shareOpen,
    shareButtonRef,
}: {
    action: ToolbarAction;
    showLabel: boolean;
} & Pick<QueryEditorToolbarProps, 'shareOpen' | 'shareButtonRef'>) => {
    const {
        title,
        icon,
        onClick,
        disabled,
        loading,
        save,
        share,
        panelId,
        selected,
        renderButton,
        indicator,
    } = action;
    const button = save ? (
        <DropdownMenu
            disabled={disabled || loading}
            popupProps={{placement: 'bottom-start'}}
            items={getSaveItems(save, title)}
            renderSwitcher={(switcherProps) => (
                <Button
                    {...switcherProps}
                    view="flat"
                    title={title}
                    aria-label={title}
                    disabled={disabled}
                    loading={loading}
                >
                    <Icon data={icon} size={16} />
                    {showLabel && title}
                    {indicator}
                </Button>
            )}
        />
    ) : (
        <Button
            title={title}
            aria-label={title}
            view={action.view ?? 'flat'}
            onClick={onClick}
            disabled={!onClick || disabled}
            loading={loading}
            selected={selected}
            aria-controls={panelId}
            aria-expanded={share ? shareOpen : selected}
            aria-haspopup={share ? 'dialog' : undefined}
            ref={share ? shareButtonRef : undefined}
        >
            <Icon data={icon} size={16} />
            {showLabel && title}
            {indicator}
        </Button>
    );

    return renderButton ? renderButton(button) : button;
};

const MoreActions = ({
    items,
    selectors,
    shareButtonRef,
}: {
    items: DropdownMenuItem[];
    selectors: React.ReactNode;
    shareButtonRef?: QueryEditorToolbarProps['shareButtonRef'];
}) => {
    const [isOpen, setOpen] = React.useState(false);
    const [anchor, setAnchor] = React.useState<HTMLButtonElement | null>(null);
    const ref = useForkRef(setAnchor, shareButtonRef);
    const title = i18n('action_selectors');
    const menuItems = selectors ? [...items, {text: title, action: () => setOpen(true)}] : items;

    if (!menuItems.length) {
        return null;
    }

    return (
        <>
            <DropdownMenu
                items={menuItems}
                renderSwitcher={(switcherProps) => (
                    <Button
                        {...switcherProps}
                        ref={ref}
                        view="flat"
                        title={i18n('action_more')}
                        aria-label={i18n('action_more')}
                        aria-haspopup="menu"
                    >
                        <Icon data={EllipsisIcon} size={16} />
                    </Button>
                )}
            />
            {isOpen && (
                <Popup
                    open
                    anchorElement={anchor}
                    onOpenChange={setOpen}
                    placement="bottom-start"
                    initialFocus={0}
                >
                    <div role="dialog" aria-label={title} className={block('compact-selectors')}>
                        {selectors}
                    </div>
                </Popup>
            )}
        </>
    );
};

const distributeActions = (
    props: QueryEditorToolbarProps,
    isInMenu: ReturnType<typeof useToolbarLayout>['isInMenu'],
) => {
    const {primary, right} = getActions(props);
    const primaryButtons: ToolbarAction[] = [];
    const rightButtons: ToolbarAction[] = [];
    const overflow: ToolbarAction[] = [];

    for (const action of primary) {
        if (action.id !== 'stop' && isInMenu(action.id, 'always')) {
            overflow.push(action);
        } else {
            primaryButtons.push(action);
        }
    }
    for (const extraAction of props.extraPrimaryActions ?? []) {
        const action = getCustomAction(extraAction);
        if (isInMenu(action.id, 'expanded')) {
            overflow.push(action);
        } else {
            primaryButtons.push(action);
        }
    }
    for (const action of right) {
        if (isInMenu(action.id, 'labeled')) {
            overflow.push(action);
        } else {
            rightButtons.push(action);
        }
    }

    const items = [
        ...overflow.flatMap(getMenuItems),
        ...(props.additionalActions ?? []).map(({id, title, onClick, disabled}) => ({
            id,
            text: title,
            action: onClick,
            disabled,
        })),
    ];

    return {primaryButtons, rightButtons, items, shareInMenu: overflow.some(({share}) => share)};
};

export function QueryEditorToolbar(props: QueryEditorToolbarProps) {
    const layout = useToolbarLayout(props);
    const {primaryButtons, rightButtons, items, shareInMenu} = distributeActions(
        props,
        layout.isInMenu,
    );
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
    const inlineSelectors = layout.collapseSelectors ? null : selectors;
    const compactSelectors =
        layout.renderCompactSelectors && layout.collapseSelectors
            ? layout.renderCompactSelectors(selectors)
            : selectors;
    const rightActions =
        props.rightActionsSlot === undefined ? (
            <>
                {rightButtons.map((action) => (
                    <ActionButton
                        key={action.id}
                        action={action}
                        showLabel={layout.showRightLabels}
                        shareButtonRef={props.shareButtonRef}
                        shareOpen={props.shareOpen}
                    />
                ))}
            </>
        ) : (
            props.rightActionsSlot
        );
    const showRightActions =
        !props.responsive || rightButtons.length > 0 || props.rightActionsSlot !== undefined;

    return (
        <Flex ref={layout.ref} wrap alignItems="center" gap={2} className={block()}>
            <Flex wrap gap={1} alignItems="center">
                {primaryButtons.map((action) => (
                    <ActionButton
                        key={action.id === 'stop' ? 'run' : action.id}
                        action={action}
                        showLabel={layout.showPrimaryLabels}
                    />
                ))}
                {(items.length > 0 || layout.collapseSelectors) && (
                    <MoreActions
                        key={String(layout.collapseSelectors)}
                        items={items}
                        selectors={layout.collapseSelectors ? compactSelectors : null}
                        shareButtonRef={shareInMenu ? props.shareButtonRef : undefined}
                    />
                )}
            </Flex>
            {props.renderControls ? (
                props.renderControls(inlineSelectors, rightActions)
            ) : (
                <>
                    {inlineSelectors}
                    {showRightActions && (
                        <Flex wrap gap={1} alignItems="center" className={block('actions')}>
                            <Divider orientation="vertical" className={block('divider')} />
                            {rightActions}
                        </Flex>
                    )}
                </>
            )}
        </Flex>
    );
}
