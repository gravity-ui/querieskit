import type {AttachItem} from '../../types/attachments';
import type {VcsItem} from '../../types/queriesVcs';
import React, {useId, useState} from 'react';
import {LayoutSideContentLeft} from '@gravity-ui/icons';
import {Button, Icon} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import type {QueryHistoryRow} from '../../types/history';
import type {NavigationCluster, NavigationItem, NavigationMetaItem} from '../../types/navigation';
import type {SavedQuery} from '../../types/savedQueries';
import type {TutorialHistoryRow} from '../../types/tutorial';
import type {QueryPageProps} from '../../types/queryPage';
import {QueriesSidebar} from '../../widgets/QueriesSidebar';
import {QueryTabs} from '../../modules/QueryTabs';
import {QueryComparison} from '../../modules/QueryComparison';
import {DeleteQueryDialog} from './internal/DeleteQueryDialog';
import {useHistoryActions} from './internal/useHistoryActions';
import {QueryWorkspace} from './internal/QueryWorkspace';
import {QueryPagePanel} from './internal/QueryPagePanel';
import {QueryPageLayout} from '../../modules/QueryPageLayout';
import {useLayoutState} from '../../helpers/useLayoutState';
import i18n from './i18n';
import './QueryPage.scss';

const block = cn('qp-query-page');
export function QueryPage<
    THistory extends QueryHistoryRow = QueryHistoryRow,
    TSaved extends SavedQuery = SavedQuery,
    TNavigation extends NavigationItem = NavigationItem,
    TCluster extends NavigationCluster = NavigationCluster,
    TTutorial extends TutorialHistoryRow = TutorialHistoryRow,
    TCustom extends object = Record<string, unknown>,
    TRow extends Record<string, unknown> = Record<string, unknown>,
    TMetaItem extends NavigationMetaItem = NavigationMetaItem,
    TVcs extends VcsItem = VcsItem,
    TAttachment extends AttachItem = AttachItem,
    TValue = string,
>(
    props: QueryPageProps<
        THistory,
        TSaved,
        TNavigation,
        TCluster,
        TTutorial,
        TCustom,
        TRow,
        TMetaItem,
        TVcs,
        TAttachment,
        TValue
    >,
): React.JSX.Element;
export function QueryPage<
    THistory extends QueryHistoryRow = QueryHistoryRow,
    TSaved extends SavedQuery = SavedQuery,
    TNavigation extends NavigationItem = NavigationItem,
    TCluster extends NavigationCluster = NavigationCluster,
    TTutorial extends TutorialHistoryRow = TutorialHistoryRow,
    TCustom extends object = Record<string, unknown>,
    TRow extends Record<string, unknown> = Record<string, unknown>,
    TMetaItem extends NavigationMetaItem = NavigationMetaItem,
    TVcs extends VcsItem = VcsItem,
>(
    props: QueryPageProps<
        THistory,
        TSaved,
        TNavigation,
        TCluster,
        TTutorial,
        TCustom,
        TRow,
        TMetaItem,
        TVcs
    >,
): React.JSX.Element;
export function QueryPage<
    THistory extends QueryHistoryRow = QueryHistoryRow,
    TSaved extends SavedQuery = SavedQuery,
    TNavigation extends NavigationItem = NavigationItem,
    TCluster extends NavigationCluster = NavigationCluster,
    TTutorial extends TutorialHistoryRow = TutorialHistoryRow,
    TCustom extends object = Record<string, unknown>,
    TRow extends Record<string, unknown> = Record<string, unknown>,
    TMetaItem extends NavigationMetaItem = NavigationMetaItem,
    TVcs extends VcsItem = VcsItem,
    TAttachment extends AttachItem = AttachItem,
    TValue = string,
>({
    sidebarProps,
    historyActions,
    tabsProps,
    className,
    sidebarWidth,
    defaultSidebarWidth = 300,
    onSidebarWidthChange,
    secondaryTabsProps,
    split,
    defaultSplit = false,
    onSplitChange,
    splitRatio,
    defaultSplitRatio,
    onSplitRatioChange,
}: QueryPageProps<
    THistory,
    TSaved,
    TNavigation,
    TCluster,
    TTutorial,
    TCustom,
    TRow,
    TMetaItem,
    TVcs,
    TAttachment,
    TValue
>) {
    const {tabs: sidebarTabs, deleteConfirmation} = useHistoryActions(
        sidebarProps.tabs,
        historyActions,
    );
    const panelPrefix = useId();
    const sidebarId = useId();
    const [sidebarHidden, setSidebarHidden] = useState(false);
    const sidebarLabel = i18n(sidebarHidden ? 'action_show-sidebar' : 'action_hide-sidebar');
    const [splitState, setSplit] = useLayoutState(split, defaultSplit, onSplitChange);
    const splitVisible = Boolean(secondaryTabsProps) && splitState;
    const panelId = (group: string, id: string) =>
        `${panelPrefix}-${group}-${encodeURIComponent(id)}`;
    const renderHeader = (group: typeof tabsProps, name: string, toggle: React.ReactNode) => (
        <QueryTabs
            {...group}
            items={group.items.map((tab) => ({...tab, panelId: panelId(name, tab.id)}))}
            className={block('tabs', group.className)}
            startActions={
                name === 'primary' ? (
                    <>
                        <Button
                            view="flat-secondary"
                            size="s"
                            aria-label={sidebarLabel}
                            title={sidebarLabel}
                            aria-expanded={!sidebarHidden}
                            aria-controls={sidebarId}
                            onClick={() => setSidebarHidden((hidden) => !hidden)}
                        >
                            <Icon data={LayoutSideContentLeft} size={16} />
                        </Button>
                        {group.startActions}
                    </>
                ) : (
                    group.startActions
                )
            }
            actions={
                <>
                    {toggle}
                    {group.actions}
                </>
            }
        />
    );
    const renderPanels = (group: typeof tabsProps, name: string, visible: boolean) => {
        // Match QueryTabs' controlled selection fallback without emitting a change.
        const selected =
            group.items.find((tab) => tab.id === group.activeTab)?.id ?? group.items[0]?.id;
        return group.items.map((tab) => {
            const active = visible && tab.id === selected;
            return (
                <QueryPagePanel
                    key={tab.id}
                    id={panelId(name, tab.id)}
                    role="tabpanel"
                    aria-label={
                        tab.type === 'query' ? tab.title : `${tab.leftTitle} / ${tab.rightTitle}`
                    }
                    className={block('panel')}
                    active={active}
                >
                    {tab.type === 'comparison' ? (
                        <QueryComparison {...tab.comparisonProps} />
                    ) : (
                        <QueryWorkspace tab={tab} active={active} />
                    )}
                </QueryPagePanel>
            );
        });
    };

    return (
        <>
            <DeleteQueryDialog {...deleteConfirmation} />
            <QueryPageLayout
                className={block(null, className)}
                classNames={{
                    layout: block('layout'),
                    sidebar: block('sidebar'),
                    sidebarDivider: block('sidebar-divider'),
                    workspace: block('workspace'),
                    content: block('panels'),
                }}
                sidebarWidth={sidebarWidth}
                sidebarId={sidebarId}
                sidebarHidden={sidebarHidden}
                defaultSidebarWidth={defaultSidebarWidth}
                onSidebarWidthChange={onSidebarWidthChange}
                split={splitState}
                onSplitChange={setSplit}
                splitRatio={splitRatio}
                defaultSplitRatio={defaultSplitRatio}
                onSplitRatioChange={onSplitRatioChange}
                sidebar={<QueriesSidebar {...sidebarProps} tabs={sidebarTabs} />}
                header={({splitToggle}) => renderHeader(tabsProps, 'primary', splitToggle)}
                secondaryHeader={
                    secondaryTabsProps
                        ? ({splitToggle}) =>
                              renderHeader(secondaryTabsProps, 'secondary', splitToggle)
                        : undefined
                }
                secondary={
                    secondaryTabsProps
                        ? renderPanels(secondaryTabsProps, 'secondary', splitVisible)
                        : undefined
                }
            >
                {renderPanels(tabsProps, 'primary', true)}
            </QueryPageLayout>
        </>
    );
}
