// @vitest-environment jsdom
import React, {act, useState} from 'react';
import {type Root, createRoot} from 'react-dom/client';
import {ThemeProvider, configure} from '@gravity-ui/uikit';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {QueryPage} from '../../src/pages/QueryPage';
import type {QueryPageProps, QueryPageQueryTab} from '../../src/types/queryPage';

const editorPropsSeen = vi.hoisted(() => vi.fn());
vi.mock('../../src/components/MonacoEditor', () => ({
    MonacoEditor: (props: Record<string, unknown>) => {
        editorPropsSeen(props);
        return <Counter name="editor" />;
    },
}));
vi.mock('../../src/modules/QueryComparison', () => ({
    QueryComparison: ({className}: {className?: string}) => (
        <div className={className}>
            <Counter name="comparison" />
        </div>
    ),
}));
vi.mock('../../src/modules/QueryResults', () => ({QueryResults: () => null}));
vi.mock('../../src/modules/QueryProgress', () => ({QueryProgress: () => null}));
vi.mock('../../src/modules/QueryStatistics', () => ({QueryStatistics: () => null}));
vi.mock('../../src/modules/NavigationMeta', () => ({NavigationMeta: () => null}));

function Counter({name}: {name: string}) {
    const [count, setCount] = useState(0);
    return (
        <button data-counter={name} onClick={() => setCount(count + 1)}>
            {name}: {count}
        </button>
    );
}

type QueryOnlyProps = Omit<QueryPageProps, 'tabsProps'> & {
    tabsProps: Omit<QueryPageProps['tabsProps'], 'items'> & {items: QueryPageQueryTab[]};
};

function createProps(): QueryOnlyProps {
    return {
        sidebarProps: {
            className: 'consumer-sidebar',
            tabs: [
                {
                    id: 'custom',
                    type: 'custom',
                    title: 'Sidebar',
                    icon: <span>S</span>,
                    renderContent: () => <Counter name="sidebar" />,
                },
            ],
        },
        tabsProps: {
            activeTab: 'query-a',
            onActiveTabChange: vi.fn(),
            onAddTab: vi.fn(),
            onCloseTab: vi.fn(),
            items: [
                {
                    id: 'query-a',
                    type: 'query',
                    title: 'Query A',
                    status: 'draft',
                    editorProps: {
                        className: 'consumer-editor',
                        value: 'select 1',
                        onChange: vi.fn(),
                        clusters: [],
                        engines: [],
                        clusterId: '',
                        engineId: '',
                        onClusterChange: vi.fn(),
                        onEngineChange: vi.fn(),
                        onRun: vi.fn(),
                        onFormat: vi.fn(),
                        onValidate: vi.fn(),
                    },
                    executionPanelProps: {
                        className: 'consumer-results',
                        tabs: [
                            {
                                id: 'custom',
                                type: 'custom',
                                title: 'Results',
                                renderContent: () => <Counter name="results" />,
                            },
                        ],
                    },
                },
            ],
        },
        className: 'consumer-page',
    };
}

describe('QueryPage', () => {
    let container: HTMLDivElement;
    let root: Root;
    function render(value: QueryPageProps) {
        act(() =>
            root.render(
                <ThemeProvider>
                    <QueryPage {...value} />
                </ThemeProvider>,
            ),
        );
    }
    function button(label: string) {
        const node = container.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`);
        expect(node, label).not.toBeNull();
        return node!;
    }
    function click(label: string) {
        act(() => button(label).click());
    }
    function separator(label: string) {
        return container.querySelector<HTMLElement>(`[role="separator"][aria-label="${label}"]`)!;
    }
    function key(label: string, keyName: string, shiftKey = false) {
        act(() =>
            separator(label).dispatchEvent(
                new KeyboardEvent('keydown', {
                    key: keyName,
                    shiftKey,
                    bubbles: true,
                    cancelable: true,
                }),
            ),
        );
    }
    function editorHidden() {
        return container.querySelector<HTMLElement>('.qp-query-workspace__editor-region')!.hidden;
    }
    function sidebarHidden() {
        return container.querySelector<HTMLElement>('.qp-query-page__sidebar')!.hidden;
    }
    beforeEach(() => {
        globalThis.IS_REACT_ACT_ENVIRONMENT = true;
        configure({lang: 'en'});
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => ({
                matches: false,
                addEventListener: vi.fn(),
                removeEventListener: vi.fn(),
            })),
        );
        editorPropsSeen.mockClear();
        vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (
            this: HTMLElement,
        ) {
            return this.classList.contains('qp-query-page') ? 1000 : 0;
        });
        vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (
            this: HTMLElement,
        ) {
            if (this.classList.contains('qp-query-page')) return 800;
            if (this.classList.contains('qp-query-workspace')) return 760;
            return 0;
        });
        container = document.createElement('div');
        document.body.append(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('passes the VCS tab contract through sidebarProps', () => {
        const location = {providerId: 'git', repositoryId: 'demo', branch: 'main', path: '/'};
        const repositories = {
            items: [
                {id: 'demo', title: 'Demo'},
                {id: 'other', title: 'Other'},
            ],
        };
        const renderHeader = vi.fn(({repositories: config}) => (
            <span>{config.items[1].title}</span>
        ));
        const props = createProps();
        props.sidebarProps = {
            tabs: [
                {
                    id: 'source',
                    type: 'vcs',
                    props: {
                        location,
                        onUpdate: vi.fn(),
                        providers: {items: []},
                        branches: {items: []},
                        listState: {loaded: true},
                        items: [],
                        repositories,
                        renderHeader,
                        detail: {
                            openedFile: {
                                item: {path: '/query.sql', title: 'query.sql', kind: 'file'},
                                location,
                            },
                            renderContent: ({item}) => <div>Source preview: {item.title}</div>,
                        },
                    },
                },
            ],
        };
        render(props);
        expect(container.textContent).toContain('Source preview: query.sql');
        expect(renderHeader).toHaveBeenCalledWith(expect.objectContaining({repositories}));
        expect(container.textContent).toContain('Other');
        expect(
            container.querySelector('[role="tab"][aria-label="Version control"]'),
        ).not.toBeNull();
    });

    it('hides an empty draft without changing layout state or remounting the editor', () => {
        const value = createProps();
        const tab = value.tabsProps.items[0];
        tab.executionPanelProps = {
            tabs: [],
            expanded: true,
            onExpandedChange: vi.fn(),
            onCollapsedChange: vi.fn(),
            headerActions: <span>Actions alone</span>,
            emptyContent: <span>Empty content alone</span>,
        };
        render(value);
        const editor = container.querySelector('[data-counter="editor"]');
        const results = container.querySelector<HTMLElement>('.qp-query-workspace__results')!;
        const workspace = container.querySelector<HTMLElement>('.qp-query-workspace')!;
        expect(results.hidden).toBe(true);
        expect(separator('Resize results').parentElement!.hidden).toBe(true);
        expect(editorHidden()).toBe(false);
        expect(workspace.style.gridTemplateRows).toBe('minmax(160px, 1fr)');
        tab.status = 'running';
        render(value);
        expect(results.hidden).toBe(false);
        expect(editorHidden()).toBe(true);
        tab.status = 'draft';
        render(value);
        expect(results.hidden).toBe(true);
        expect(editorHidden()).toBe(false);
        expect(container.querySelector('[data-counter="editor"]')).toBe(editor);
        expect(tab.executionPanelProps.onExpandedChange).not.toHaveBeenCalled();
        expect(tab.executionPanelProps.onCollapsedChange).not.toHaveBeenCalled();
    });

    it.each(['running', 'completed', 'failed', 'aborted'] as const)(
        'shows an empty panel for status %s',
        (status) => {
            const value = createProps();
            value.tabsProps.items[0].status = status;
            value.tabsProps.items[0].executionPanelProps.tabs = [];
            render(value);
            expect(
                container.querySelector<HTMLElement>('.qp-query-workspace__results')!.hidden,
            ).toBe(false);
            expect(separator('Resize results').parentElement!.hidden).toBe(false);
        },
    );

    it.each([
        {execution: {startedAt: '12:00'}},
        {execution: {author: 'Author'}},
        {statusContent: <span>Queued</span>},
        {loading: true},
        {error: true},
    ])('shows a draft panel with execution information: %j', (props) => {
        const value = createProps();
        value.tabsProps.items[0].executionPanelProps = {tabs: [], ...props};
        render(value);
        expect(container.querySelector<HTMLElement>('.qp-query-workspace__results')!.hidden).toBe(
            false,
        );
    });

    it('retains panel state and size while hidden and across query tab switches', () => {
        const value = createProps();
        const tab = value.tabsProps.items[0];
        addSecondTab(value);
        tab.status = 'completed';
        tab.executionPanelProps.emptyContent = <Counter name="empty" />;
        tab.executionPanelProps.tabs = [];
        tab.executionPanelProps.onCollapsedChange = vi.fn();
        render(value);
        const results = container.querySelector<HTMLElement>('.qp-query-workspace__results')!;
        const counter = container.querySelector<HTMLButtonElement>('[data-counter="empty"]')!;
        act(() => counter.click());
        key('Resize results', 'ArrowUp');
        const height = separator('Resize results').getAttribute('aria-valuenow');
        tab.status = 'draft';
        render(value);
        expect(results.hidden).toBe(true);
        value.tabsProps.activeTab = 'query-b';
        render(value);
        value.tabsProps.activeTab = 'query-a';
        tab.status = 'completed';
        render(value);
        expect(results.hidden).toBe(false);
        expect(container.querySelector('[data-counter="empty"]')).toBe(counter);
        expect(counter.textContent).toBe('empty: 1');
        expect(separator('Resize results').getAttribute('aria-valuenow')).toBe(height);
        expect(tab.executionPanelProps.onCollapsedChange).not.toHaveBeenCalled();
    });

    it('keeps the sidebar visible and retains consumer actions without a secondary workspace', () => {
        const value = createProps();
        const customAction = vi.fn();
        value.tabsProps.actions = (
            <button aria-label="Custom action" onClick={customAction}>
                Action
            </button>
        );
        render(value);
        click('Custom action');
        expect(customAction).toHaveBeenCalledOnce();
        expect(sidebarHidden()).toBe(false);
        expect(container.querySelector('[aria-label="Split workspace"]')).toBeNull();
    });

    it('keeps split selection and callbacks independent even when group IDs overlap', () => {
        const value = createProps();
        addSecondTab(value);
        const secondary = createProps().tabsProps;
        secondary.items[0].title = 'Secondary A';
        secondary.items.push({
            ...createProps().tabsProps.items[0],
            id: 'query-b',
            title: 'Secondary B',
        });
        value.secondaryTabsProps = secondary;
        value.defaultSplit = true;
        render(value);
        expect(panel('Query A').hidden).toBe(false);
        expect(panel('Secondary A').hidden).toBe(false);
        expect(panel('Query A').id).not.toBe(panel('Secondary A').id);
        expect(button('Query A').getAttribute('aria-controls')).toBe(panel('Query A').id);
        expect(button('Secondary A').getAttribute('aria-controls')).toBe(panel('Secondary A').id);
        click('Secondary B');
        expect(secondary.onActiveTabChange).toHaveBeenCalledExactlyOnceWith('query-b');
        expect(value.tabsProps.onActiveTabChange).not.toHaveBeenCalled();
        expect(panel('Secondary A').hidden).toBe(false);
        secondary.activeTab = 'query-b';
        render(value);
        expect(panel('Secondary B').hidden).toBe(false);
        expect(panel('Query A').hidden).toBe(false);
        click('Close tab Secondary A');
        expect(secondary.onCloseTab).toHaveBeenCalledExactlyOnceWith('query-a');
        expect(value.tabsProps.onCloseTab).not.toHaveBeenCalled();
        click('Query B');
        expect(value.tabsProps.onActiveTabChange).toHaveBeenCalledExactlyOnceWith('query-b');
        expect(secondary.onActiveTabChange).toHaveBeenCalledTimes(1);
    });

    it('toggles the shared sidebar from the primary strip alongside consumer start actions', () => {
        const value = createProps();
        const onStartAction = vi.fn();
        value.tabsProps.startActions = (
            <button aria-label="Primary action" onClick={onStartAction} />
        );
        value.secondaryTabsProps = {
            ...createProps().tabsProps,
            startActions: <button aria-label="Secondary action" />,
        };
        value.defaultSplit = true;
        render(value);

        const toggle = button('Hide sidebar');
        const sidebar = container.querySelector<HTMLElement>('.qp-query-page__sidebar')!;
        expect(container.querySelectorAll('[aria-label="Hide sidebar"]')).toHaveLength(1);
        expect(toggle.getAttribute('aria-controls')).toBe(sidebar.id);
        expect(toggle.getAttribute('aria-expanded')).toBe('true');
        expect(toggle.compareDocumentPosition(button('Primary action'))).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
        expect(button('Secondary action')).toBeDefined();
        click('Primary action');
        expect(onStartAction).toHaveBeenCalledOnce();

        key('Resize sidebar', 'ArrowRight');
        click('Hide sidebar');
        expect(sidebar.hidden).toBe(true);
        expect(button('Show sidebar').getAttribute('aria-expanded')).toBe('false');
        expect(separator('Resize workspaces').getAttribute('aria-valuenow')).toBe('497');
        click('Show sidebar');
        expect(sidebar.hidden).toBe(false);
        expect(separator('Resize sidebar').getAttribute('aria-valuenow')).toBe('316');
        expect(separator('Resize workspaces').getAttribute('aria-valuenow')).toBe('336');
    });

    it('lazily mounts the secondary workspace and retains its state while split is closed', () => {
        const value = createProps();
        const secondary = createProps().tabsProps;
        secondary.items[0].title = 'Secondary A';
        const activity = vi.fn(({active}: {active: boolean}) => (
            <Counter name={active ? 'secondary-active' : 'secondary-inactive'} />
        ));
        secondary.items[0].executionPanelProps.tabs = [
            {id: 'activity', type: 'custom', title: 'Activity', renderContent: activity},
        ];
        value.secondaryTabsProps = secondary;
        value.onSplitChange = vi.fn();
        render(value);
        expect(activity).not.toHaveBeenCalled();
        const primaryEditor = panel('Query A').querySelector('[data-counter="editor"]');
        click('Split workspace');
        expect(activity).toHaveBeenLastCalledWith({active: true});
        const secondaryEditor =
            panel('Secondary A').querySelector<HTMLButtonElement>('[data-counter="editor"]')!;
        act(() => secondaryEditor.click());
        click('Close split workspace');
        expect(activity).toHaveBeenLastCalledWith({active: false});
        expect(container.contains(secondaryEditor)).toBe(true);
        expect(sidebarHidden()).toBe(false);
        click('Split workspace');
        expect(panel('Secondary A').querySelector('[data-counter="editor"]')).toBe(secondaryEditor);
        expect(secondaryEditor.textContent).toBe('editor: 1');
        expect(panel('Query A').querySelector('[data-counter="editor"]')).toBe(primaryEditor);
        expect(vi.mocked(value.onSplitChange).mock.calls).toEqual([[true], [false], [true]]);
    });

    it('keeps split controlled and forwards the preferred split ratio', () => {
        const value = createProps();
        value.secondaryTabsProps = createProps().tabsProps;
        value.split = false;
        value.onSplitChange = vi.fn();
        value.splitRatio = 0.5;
        value.onSplitRatioChange = vi.fn();
        render(value);
        click('Split workspace');
        expect(value.onSplitChange).toHaveBeenCalledExactlyOnceWith(true);
        expect(button('Split workspace').getAttribute('aria-expanded')).toBe('false');
        value.split = true;
        render(value);
        const handle = separator('Resize workspaces');
        const initial = handle.getAttribute('aria-valuenow');
        key('Resize workspaces', 'ArrowRight');
        expect(value.onSplitRatioChange).toHaveBeenCalledOnce();
        expect(vi.mocked(value.onSplitRatioChange).mock.calls[0][0]).toBeGreaterThan(0.5);
        expect(handle.getAttribute('aria-valuenow')).toBe(initial);
    });

    it('preserves widget state through hiding, expansion and collapse, and forwards classes and editor props', () => {
        const value = createProps();
        render(value);
        const counters = Array.from(
            container.querySelectorAll<HTMLButtonElement>('[data-counter]'),
        );
        expect(counters).toHaveLength(3);
        act(() => counters.forEach((counter) => counter.click()));
        expect(sidebarHidden()).toBe(false);
        click('Expand panel');
        expect(editorHidden()).toBe(true);
        click('Collapse content');
        expect(editorHidden()).toBe(false);
        expect(container.querySelector('.qp-query-workspace_collapsed')).not.toBeNull();
        click('Expand content');
        for (const counter of counters) {
            expect(container.contains(counter)).toBe(true);
            expect(counter.textContent).toContain(': 1');
        }
        for (const className of [
            'consumer-page',
            'consumer-sidebar',
            'consumer-editor',
            'consumer-results',
        ]) {
            expect(container.querySelector(`.${className}`)).not.toBeNull();
        }
        expect(editorPropsSeen.mock.calls.at(-1)?.[0].value).toBe('select 1');
    });

    it('calls original layout callbacks exactly once, including legacy onClose', () => {
        const value = createProps();
        const expanded = vi.fn();
        const collapsed = vi.fn();
        const closed = vi.fn();
        Object.assign(value.tabsProps.items[0].executionPanelProps, {
            onExpandedChange: expanded,
            onCollapsedChange: collapsed,
            onClose: closed,
        });
        render(value);
        click('Expand panel');
        click('Collapse content');
        expect(expanded.mock.calls).toEqual([[true], [false]]);
        expect(collapsed.mock.calls).toEqual([[true]]);
        expect(closed).toHaveBeenCalledOnce();
        click('Expand content');
        expect(collapsed.mock.calls).toEqual([[true], [false]]);
        expect(closed).toHaveBeenCalledOnce();
    });

    it('leaves controlled visibility and dimensions unchanged until the parent rerenders', () => {
        const value = createProps();
        value.sidebarWidth = 300;
        value.tabsProps.items[0].executionPanelHeight = 300;
        value.onSidebarWidthChange = vi.fn();
        value.tabsProps.items[0].onExecutionPanelHeightChange = vi.fn();
        value.tabsProps.items[0].executionPanelProps.expanded = false;
        value.tabsProps.items[0].executionPanelProps.collapsed = false;
        value.tabsProps.items[0].executionPanelProps.onExpandedChange = vi.fn();
        value.tabsProps.items[0].executionPanelProps.onCollapsedChange = vi.fn();
        render(value);
        click('Expand panel');
        click('Collapse content');
        key('Resize sidebar', 'ArrowRight');
        key('Resize results', 'ArrowUp');
        expect(sidebarHidden()).toBe(false);
        expect(editorHidden()).toBe(false);
        expect(separator('Resize sidebar').getAttribute('aria-valuenow')).toBe('300');
        expect(separator('Resize results').getAttribute('aria-valuenow')).toBe('300');
        expect(value.onSidebarWidthChange).toHaveBeenCalledExactlyOnceWith(316);
        expect(
            value.tabsProps.items[0].onExecutionPanelHeightChange,
        ).toHaveBeenCalledExactlyOnceWith(316);
        render({
            ...value,
            sidebarWidth: 400,
            tabsProps: {
                ...value.tabsProps,
                items: [
                    {
                        ...value.tabsProps.items[0],
                        executionPanelHeight: 400,
                        executionPanelProps: {
                            ...value.tabsProps.items[0].executionPanelProps,
                            expanded: true,
                        },
                    },
                ],
            },
        });
        expect(sidebarHidden()).toBe(false);
        expect(editorHidden()).toBe(true);
        expect(
            value.tabsProps.items[0].executionPanelProps.onExpandedChange,
        ).toHaveBeenCalledExactlyOnceWith(true);
        expect(
            value.tabsProps.items[0].executionPanelProps.onCollapsedChange,
        ).toHaveBeenCalledExactlyOnceWith(true);
        render({
            ...value,
            tabsProps: {
                ...value.tabsProps,
                items: [
                    {
                        ...value.tabsProps.items[0],
                        executionPanelProps: {
                            ...value.tabsProps.items[0].executionPanelProps,
                            expanded: true,
                            collapsed: true,
                        },
                    },
                ],
            },
        });
        expect(editorHidden()).toBe(false);
        expect(container.querySelector('.qp-query-workspace_collapsed')).not.toBeNull();
    });

    it('forwards sidebar resize and constrains result panel keyboard changes', () => {
        const value = createProps();
        value.onSidebarWidthChange = vi.fn();
        value.tabsProps.items[0].onExecutionPanelHeightChange = vi.fn();
        render(value);
        key('Resize sidebar', 'ArrowRight');
        expect(separator('Resize sidebar').getAttribute('aria-valuenow')).toBe('316');
        expect(value.onSidebarWidthChange).toHaveBeenCalledExactlyOnceWith(316);
        key('Resize results', 'ArrowUp', true);
        key('Resize results', 'ArrowDown');
        key('Resize results', 'Home');
        key('Resize results', 'ArrowDown');
        key('Resize results', 'End');
        expect(
            vi.mocked(value.tabsProps.items[0].onExecutionPanelHeightChange!).mock.calls,
        ).toEqual([[364], [348], [120], [594]]);
        expect(separator('Resize results').getAttribute('aria-valuenow')).toBe('594');
    });

    it('resizes with captured pointer movement and stops after release or cancellation', () => {
        const value = createProps();
        render(value);
        const handle = separator('Resize sidebar');
        handle.setPointerCapture = vi.fn();
        handle.releasePointerCapture = vi.fn();
        function pointer(type: string, x: number, id = 1) {
            const event = new MouseEvent(type, {clientX: x, button: 0, bubbles: true});
            Object.defineProperty(event, 'pointerId', {value: id});
            act(() => handle.dispatchEvent(event));
        }
        pointer('pointerdown', 300);
        expect(handle.setPointerCapture).toHaveBeenCalledWith(1);
        pointer('pointermove', 360, 2);
        expect(handle.getAttribute('aria-valuenow')).toBe('300');
        pointer('pointermove', 360);
        expect(handle.getAttribute('aria-valuenow')).toBe('360');
        pointer('pointerup', 360);
        expect(handle.releasePointerCapture).toHaveBeenCalledWith(1);
        pointer('pointermove', 400);
        expect(handle.getAttribute('aria-valuenow')).toBe('360');
        pointer('pointerdown', 360);
        pointer('pointercancel', 360);
        pointer('pointermove', 400);
        expect(handle.getAttribute('aria-valuenow')).toBe('360');
    });

    it('initializes uncontrolled collapse defaults without emitting events', () => {
        const value = createProps();
        value.tabsProps.items[0].executionPanelProps.defaultCollapsed = true;
        value.tabsProps.items[0].executionPanelProps.onCollapsedChange = vi.fn();
        render(value);
        expect(sidebarHidden()).toBe(false);
        expect(editorHidden()).toBe(false);
        expect(container.querySelector('.qp-query-workspace_collapsed')).not.toBeNull();
        expect(
            value.tabsProps.items[0].executionPanelProps.onCollapsedChange,
        ).not.toHaveBeenCalled();
    });
    function panel(title: string) {
        return container.querySelector<HTMLElement>(
            `.qp-query-page__panel[aria-label="${title}"]`,
        )!;
    }
    function addSecondTab(value: QueryOnlyProps): QueryPageQueryTab {
        const second = {...createProps().tabsProps.items[0], id: 'query-b', title: 'Query B'};
        value.tabsProps.items.push(second);
        return second;
    }

    it('lazily retains independent workspaces, preserves keys on reorder, and disposes only removed tabs', () => {
        const value = createProps();
        const first = value.tabsProps.items[0];
        const second = addSecondTab(value);
        render(value);
        expect(container.querySelectorAll('[data-counter="editor"]')).toHaveLength(1);
        const sidebar = container.querySelector<HTMLButtonElement>('[data-counter="sidebar"]')!;
        const editorA =
            panel('Query A').querySelector<HTMLButtonElement>('[data-counter="editor"]')!;
        const resultsA = panel('Query A').querySelector<HTMLButtonElement>(
            '[data-counter="results"]',
        )!;
        act(() => {
            sidebar.click();
            editorA.click();
            resultsA.click();
        });
        key('Resize results', 'ArrowUp');
        click('Expand panel');
        expect(container.querySelector('[role="tab"][aria-label="Query B"]')).not.toBeNull();
        value.tabsProps.activeTab = 'query-b';
        render(value);
        expect(panel('Query A').hidden).toBe(true);
        expect(panel('Query B').hidden).toBe(false);
        const editorB =
            panel('Query B').querySelector<HTMLButtonElement>('[data-counter="editor"]')!;
        expect(editorB.textContent).toBe('editor: 0');
        act(() => editorB.click());
        expect(sidebar.textContent).toBe('sidebar: 1');
        value.tabsProps.items = [second, first];
        value.tabsProps.activeTab = 'query-a';
        render(value);
        expect(panel('Query A').querySelector('[data-counter="editor"]')).toBe(editorA);
        expect(editorA.textContent).toBe('editor: 1');
        expect(resultsA.textContent).toBe('results: 1');
        expect(panel('Query A').querySelector('.qp-query-workspace_expanded')).not.toBeNull();
        act(() =>
            panel('Query A')
                .querySelector<HTMLButtonElement>('[aria-label="Collapse panel"]')!
                .click(),
        );
        expect(
            panel('Query A')
                .querySelector('[aria-label="Resize results"]')
                ?.getAttribute('aria-valuenow'),
        ).toBe('316');
        value.tabsProps.items = [second];
        value.tabsProps.activeTab = 'query-b';
        render(value);
        expect(container.contains(editorA)).toBe(false);
        expect(panel('Query B').querySelector('[data-counter="editor"]')).toBe(editorB);
        value.tabsProps.items = [second, first];
        value.tabsProps.activeTab = 'query-a';
        render(value);
        expect(panel('Query A').querySelector('[data-counter="editor"]')).not.toBe(editorA);
        expect(panel('Query A').querySelector('[data-counter="editor"]')?.textContent).toBe(
            'editor: 0',
        );
    });

    it('invokes workspace renderers lazily and retains their children across new callbacks and visibility changes', () => {
        const value = createProps();
        const first = value.tabsProps.items[0];
        const second = addSecondTab(value);
        const secondRenderer = vi.fn(({children, active}) => (
            <div data-active={active}>{children}</div>
        ));
        second.renderWorkspace = secondRenderer;
        const renderWrapper = (hidden: boolean) => {
            first.renderWorkspace = ({children, active}) => (
                <div data-active={active}>
                    <div hidden={hidden}>{children}</div>
                    <Counter name="file" />
                </div>
            );
            render(value);
        };
        renderWrapper(false);
        expect(secondRenderer).not.toHaveBeenCalled();
        const editor =
            panel('Query A').querySelector<HTMLButtonElement>('[data-counter="editor"]')!;
        const results = panel('Query A').querySelector<HTMLButtonElement>(
            '[data-counter="results"]',
        )!;
        const file = panel('Query A').querySelector<HTMLButtonElement>('[data-counter="file"]')!;
        act(() => {
            editor.click();
            results.click();
            file.click();
        });
        renderWrapper(true);
        renderWrapper(false);
        expect(panel('Query A').querySelector('[data-counter="editor"]')).toBe(editor);
        expect(editor.textContent).toBe('editor: 1');
        expect(results.textContent).toBe('results: 1');
        expect(file.textContent).toBe('file: 1');
        value.tabsProps.activeTab = second.id;
        renderWrapper(false);
        expect(secondRenderer).toHaveBeenCalledWith(expect.objectContaining({active: true}));
        expect(panel('Query A').querySelector('[data-active]')?.getAttribute('data-active')).toBe(
            'false',
        );
        value.tabsProps.activeTab = first.id;
        renderWrapper(false);
        expect(secondRenderer).toHaveBeenLastCalledWith(expect.objectContaining({active: false}));
        expect(panel('Query A').querySelector('[data-counter="editor"]')).toBe(editor);
        value.tabsProps.items = [second];
        render(value);
        expect(container.contains(editor)).toBe(false);
        expect(container.contains(file)).toBe(false);
    });

    it('forwards editor visibility and execution slots through query tabs', () => {
        const value = createProps();
        const tab = value.tabsProps.items[0];
        tab.editorProps.hiddenActions = ['format'];
        tab.editorProps.hiddenPanels = ['parameters'];
        tab.executionPanelProps.headerActions = <Counter name="stop" />;
        tab.executionPanelProps.statusContent = <Counter name="status" />;
        render(value);
        expect(container.querySelector('[aria-label="Format"]')).toBeNull();
        expect(container.querySelector('[aria-label="Parameters"]')).toBeNull();
        const stop = container.querySelector<HTMLButtonElement>('[data-counter="stop"]')!;
        const status = container.querySelector<HTMLButtonElement>('[data-counter="status"]')!;
        act(() => {
            stop.click();
            status.click();
        });
        click('Collapse content');
        expect(stop.closest('[hidden]')).toBeNull();
        expect(status.closest('[hidden]')).toBeNull();
        click('Expand panel');
        expect(container.querySelector('[data-counter="stop"]')).toBe(stop);
        expect(status.textContent).toBe('status: 1');
    });

    it('keeps selection controlled and uses the strip fallback for missing selection and empty items', () => {
        const value = createProps();
        addSecondTab(value);
        render(value);
        click('Query B');
        expect(value.tabsProps.onActiveTabChange).toHaveBeenCalledExactlyOnceWith('query-b');
        expect(panel('Query A').hidden).toBe(false);
        expect(panel('Query B').hidden).toBe(true);
        expect(panel('Query A').getAttribute('role')).toBe('tabpanel');
        expect(button('Query A').getAttribute('aria-controls')).toBe(panel('Query A').id);
        expect(button('Query B').getAttribute('aria-controls')).toBe(panel('Query B').id);
        expect(button('Query A').getAttribute('aria-selected')).toBe('true');

        click('Close tab Query A');
        expect(value.tabsProps.onCloseTab).toHaveBeenCalledExactlyOnceWith('query-a');
        expect(panel('Query A')).not.toBeNull();
        value.tabsProps.activeTab = 'missing';
        render(value);
        expect(panel('Query A').hidden).toBe(false);
        expect(value.tabsProps.onActiveTabChange).toHaveBeenCalledTimes(1);
        value.tabsProps.items = [];
        render(value);
        expect(container.querySelector('[data-counter="editor"]')).toBeNull();
        expect(container.querySelector('[data-counter="sidebar"]')).not.toBeNull();
        click('New query');
        expect(value.tabsProps.onAddTab).toHaveBeenCalledOnce();
    });

    it('reports inactive retained results and respects explicit consumer inactivity', () => {
        const value = createProps();
        const second = addSecondTab(value);
        const activityA = vi.fn(({active}: {active: boolean}) => <span>{String(active)}</span>);
        const activityB = vi.fn(({active}: {active: boolean}) => <span>{String(active)}</span>);
        value.tabsProps.items[0].executionPanelProps.tabs = [
            {id: 'custom', type: 'custom', title: 'Results', renderContent: activityA},
        ];
        second.executionPanelProps.tabs = [
            {id: 'custom', type: 'custom', title: 'Results', renderContent: activityB},
        ];
        render(value);
        expect(activityA).toHaveBeenLastCalledWith({active: true});
        expect(activityB).not.toHaveBeenCalled();
        value.tabsProps.activeTab = 'query-b';
        render(value);
        expect(activityA).toHaveBeenLastCalledWith({active: false});
        expect(activityB).toHaveBeenLastCalledWith({active: true});
        second.executionPanelProps.active = false;
        render(value);
        expect(activityB).toHaveBeenLastCalledWith({active: false});
    });
    it('renders and retains a comparison workspace without an editor or results', () => {
        const value: QueryPageProps = createProps();
        value.tabsProps.items.push({
            id: 'comparison',
            type: 'comparison',
            leftTitle: 'A',
            rightTitle: 'B',
            comparisonProps: {items: [], className: 'consumer-comparison'},
        });
        render(value);
        expect(container.querySelector('[data-counter="comparison"]')).toBeNull();
        const editor = panel('Query A').querySelector('[data-counter="editor"]');
        value.tabsProps.activeTab = 'comparison';
        render(value);
        const comparisonPanel = panel('A / B');
        expect(comparisonPanel.hidden).toBe(false);
        expect(comparisonPanel.querySelector('.consumer-comparison')).not.toBeNull();
        expect(comparisonPanel.querySelector('.qp-query-workspace')).toBeNull();
        expect(comparisonPanel.querySelector('[data-counter="results"]')).toBeNull();
        const counter = comparisonPanel.querySelector<HTMLButtonElement>(
            '[data-counter="comparison"]',
        )!;
        act(() => counter.click());
        value.tabsProps.activeTab = 'query-a';
        render(value);
        expect(panel('Query A').querySelector('[data-counter="editor"]')).toBe(editor);
        expect(comparisonPanel.hidden).toBe(true);
        value.tabsProps.activeTab = 'comparison';
        render(value);
        expect(counter.textContent).toBe('comparison: 1');
        value.tabsProps.items = value.tabsProps.items.filter((tab) => tab.id !== 'comparison');
        render(value);
        expect(container.contains(counter)).toBe(false);
        expect(panel('Query A').hidden).toBe(false);
    });
});
