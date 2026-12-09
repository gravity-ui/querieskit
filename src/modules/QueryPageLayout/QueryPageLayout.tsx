import React, {useId, useLayoutEffect, useRef} from 'react';
import {LayoutColumns} from '@gravity-ui/icons';
import {Button, Flex, Icon} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import {ResizeHandle} from '../../components/ResizeHandle';
import {useElementSize, useLayoutState} from '../../helpers/useLayoutState';
import type {QueryPageLayoutProps} from '../../types/queryPageLayout';
import i18n from './i18n';
import './QueryPageLayout.scss';

const block = cn('qp-query-page-layout');
const MIN_SIDEBAR = 240;
const MIN_WORKSPACE = 320;
const DIVIDER = 6;

function getDimensions({
    containerWidth,
    preferredWidth,
    preferredRatio,
    isSplit,
    sidebarHidden,
}: {
    containerWidth: number;
    preferredWidth: number;
    preferredRatio: number;
    isSplit: boolean;
    sidebarHidden: boolean;
}) {
    const maxWidth = containerWidth
        ? Math.max(
              MIN_SIDEBAR,
              containerWidth - MIN_WORKSPACE * (isSplit ? 2 : 1) - DIVIDER * (isSplit ? 2 : 1),
          )
        : undefined;
    const width = Math.max(
        MIN_SIDEBAR,
        Math.min(maxWidth ?? Infinity, Number.isFinite(preferredWidth) ? preferredWidth : 300),
    );
    const sidebarWidth = sidebarHidden ? 0 : width;
    const sidebarDividerWidth = sidebarHidden ? 0 : DIVIDER;
    const workspaceWidth = Math.max(
        MIN_WORKSPACE * 2,
        containerWidth - sidebarWidth - sidebarDividerWidth - DIVIDER,
    );
    const primaryWidth = Math.max(
        MIN_WORKSPACE,
        Math.min(
            workspaceWidth - MIN_WORKSPACE,
            workspaceWidth * (Number.isFinite(preferredRatio) ? preferredRatio : 0.5),
        ),
    );
    const sidebarColumns = `${sidebarWidth}px ${sidebarDividerWidth}px`;
    const lastColumn = `minmax(${MIN_WORKSPACE}px, 1fr)`;
    const gridTemplateColumns = isSplit
        ? `${sidebarColumns} ${primaryWidth}px ${DIVIDER}px ${lastColumn}`
        : `${sidebarColumns} ${lastColumn}`;

    return {maxWidth, width, workspaceWidth, primaryWidth, gridTemplateColumns};
}

export function QueryPageLayout({
    sidebar,
    sidebarId: providedSidebarId,
    sidebarHidden = false,
    header,
    secondaryHeader,
    children,
    secondary,
    sidebarWidth,
    defaultSidebarWidth = 300,
    onSidebarWidthChange,
    split,
    defaultSplit = false,
    onSplitChange,
    splitRatio,
    defaultSplitRatio = 0.5,
    onSplitRatioChange,
    className,
    classNames,
}: QueryPageLayoutProps) {
    const generatedSidebarId = useId();
    const sidebarId = providedSidebarId ?? generatedSidebarId;
    const primaryId = useId();
    const secondaryId = useId();
    const toggleRef = useRef<HTMLButtonElement>(null);
    const restoreToggleFocus = useRef<HTMLButtonElement | null>(null);
    const [rootRef, rootSize] = useElementSize();
    const [preferredWidth, changeWidth] = useLayoutState(
        sidebarWidth,
        defaultSidebarWidth,
        onSidebarWidthChange,
    );
    const [requestedSplit, changeSplit] = useLayoutState(split, defaultSplit, onSplitChange);
    const [preferredRatio, changeRatio] = useLayoutState(
        splitRatio,
        defaultSplitRatio,
        onSplitRatioChange,
    );
    const canSplit = secondary !== undefined;
    const isSplit = canSplit && requestedSplit;
    const {maxWidth, width, workspaceWidth, primaryWidth, gridTemplateColumns} = getDimensions({
        containerWidth: rootSize.width,
        preferredWidth,
        preferredRatio,
        isSplit,
        sidebarHidden,
    });
    useLayoutEffect(() => {
        const previousToggle = restoreToggleFocus.current;
        restoreToggleFocus.current = null;
        if (!previousToggle || previousToggle.isConnected) return;
        const doc = previousToggle.ownerDocument;
        // Recover focus lost when the button moved, without overriding an editor or dialog.
        if (doc.activeElement === doc.body || doc.activeElement === null) {
            toggleRef.current?.focus();
        }
    }, [isSplit]);
    const splitLabel = i18n(isSplit ? 'action_close-split' : 'action_open-split');
    const splitToggle = canSplit ? (
        <Button
            ref={toggleRef}
            view="flat-secondary"
            size="s"
            aria-label={splitLabel}
            title={splitLabel}
            aria-expanded={isSplit}
            aria-controls={secondaryId}
            onBlur={() => {
                restoreToggleFocus.current = null;
            }}
            onClick={(event) => {
                restoreToggleFocus.current = event.currentTarget;
                changeSplit(!isSplit);
            }}
        >
            <Icon data={LayoutColumns} size={16} />
        </Button>
    ) : null;
    const renderHeader = (content: QueryPageLayoutProps['header'], toggle: React.ReactNode) =>
        typeof content === 'function' ? (
            content({splitToggle: toggle, split: isSplit})
        ) : (
            <Flex alignItems="center" gap={2} className={block('header')}>
                {content}
                <Flex grow={1} justifyContent="end">
                    {toggle}
                </Flex>
            </Flex>
        );
    return (
        <div ref={rootRef} className={block(null, className)}>
            <div className={block('layout', classNames?.layout)} style={{gridTemplateColumns}}>
                <div
                    id={sidebarId}
                    hidden={sidebarHidden}
                    className={block('sidebar', classNames?.sidebar)}
                >
                    {sidebar}
                </div>
                <div
                    hidden={sidebarHidden}
                    className={block('sidebar-divider', classNames?.sidebarDivider)}
                >
                    <ResizeHandle
                        orientation="vertical"
                        value={width}
                        min={MIN_SIDEBAR}
                        max={maxWidth}
                        label={i18n('action_resize-sidebar')}
                        controls={sidebarId}
                        onChange={changeWidth}
                    />
                </div>
                <div id={primaryId} className={block('workspace', classNames?.workspace)}>
                    {renderHeader(header, isSplit ? null : splitToggle)}
                    <div className={block('content', classNames?.content)}>{children}</div>
                </div>
                <div hidden={!isSplit} className={block('split-divider')}>
                    <ResizeHandle
                        orientation="vertical"
                        value={primaryWidth}
                        min={MIN_WORKSPACE}
                        max={workspaceWidth - MIN_WORKSPACE}
                        label={i18n('action_resize-split')}
                        controls={`${primaryId} ${secondaryId}`}
                        onChange={(next) => changeRatio(next / workspaceWidth)}
                    />
                </div>
                <div
                    id={secondaryId}
                    hidden={!isSplit}
                    className={block('workspace', {secondary: true}, classNames?.workspace)}
                >
                    {renderHeader(secondaryHeader, isSplit ? splitToggle : null)}
                    <div className={block('content', classNames?.content)}>{secondary}</div>
                </div>
            </div>
        </div>
    );
}
