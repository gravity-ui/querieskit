// @vitest-environment jsdom
import React, {act} from 'react';
import type {PopupProps} from '@gravity-ui/uikit';
import {type Root, createRoot} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {QueryGraph} from '../../src/components/QueryGraph/QueryGraph';
import {QueryGraphRenderer} from '../../src/components/QueryGraph/internal/QueryGraphRenderer';
import type {QueryGraphNode, QueryGraphProps} from '../../src/types/queryGraph';

const captured = vi.hoisted(() => ({
    canvas: undefined as any,
    handlers: new Map<string, (event: any) => void>(),
    calculateLayout: vi.fn(),
    setEntities: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    api: {
        zoomToViewPort: vi.fn(),
        zoomToRect: vi.fn(),
        getGraphColors: vi.fn(),
        updateGraphColors: vi.fn(),
    },
    graph: {
        cameraService: {
            getCameraState: () => ({x: 0, y: 0, scale: 0.1, scaleMin: 0.05, scaleMax: 4}),
            zoom: vi.fn(),
            set: vi.fn(),
        },
        hitTest: {
            waitUsableRectUpdate: (callback: (rect: any) => void) =>
                callback({x: 0, y: 0, width: 600, height: 65}),
        },
    },
}));

vi.mock('@gravity-ui/graph', () => ({
    ECanDrag: {NONE: 'none'},
    GraphState: {ATTACHED: 'attached'},
    useLayeredLayout: ({blocks, connections, layoutOptions}: any) => {
        const result = React.useMemo(() => {
            captured.calculateLayout({blocks, connections, layoutOptions});
            return {
                blocks: Object.fromEntries(
                    blocks.map(({id}: any, index: number) => [id, {x: index * 145, y: 0}]),
                ),
                edges: {},
            };
        }, [blocks, connections, layoutOptions]);
        return {result, isLoading: false};
    },
}));
vi.mock('@gravity-ui/graph/react', () => ({
    useGraph: () => captured,
    useGraphEvent: (_graph: unknown, name: string, handler: (event: any) => void) => {
        captured.handlers.set(name, handler);
    },
    GraphCanvas: (props: any) => {
        captured.canvas = props;
        return <canvas />;
    },
}));
vi.mock('@gravity-ui/uikit', () => ({
    useThemeValue: () => 'light',
    Button: ({children, view: _view, pin: _pin, ...props}: any) => (
        <button {...props}>{children}</button>
    ),
    Popup: ({open, children, className}: PopupProps) =>
        open ? <div className={className}>{children}</div> : null,
    Icon: () => null,
    Loader: () => <span>Loading</span>,
    Text: ({children}: any) => <span>{children}</span>,
    Tooltip: ({children, content, open}: any) => (
        <>
            {children}
            {open && <div role="tooltip">{content}</div>}
        </>
    ),
}));
vi.mock('../../src/components/QueryGraph/internal/QueryGraphCanvasBlock', () => ({
    QueryGraphCanvasBlock: class {},
}));
vi.mock('../../src/components/QueryGraph/internal/QueryGraphConnection', () => ({
    QueryGraphConnection: class {},
}));
vi.mock('../../src/components/QueryGraph/internal/queryGraphIcons', () => ({
    getQueryGraphNodeIconSvgs: () => ({}),
}));
vi.mock('../../src/components/QueryGraph/internal/QueryGraphPopup', () => ({
    QueryGraphPopup: ({
        node,
        renderActions,
    }: {
        node: QueryGraphNode;
        renderActions?: QueryGraphProps['renderNodePopupActions'];
    }) => (
        <div data-popup>
            {node.name}
            {renderActions?.({node})}
        </div>
    ),
}));

const nodes: QueryGraphNode[] = [
    {
        id: 'source',
        kind: 'operation',
        name: 'ReadTable',
        label: 'The full untruncated table operation name',
        status: 'running',
        progress: {fraction: 0.1},
    },
    {id: 'target', kind: 'output', name: 'Full output table path'},
];
const edges = [{id: 'edge', source: 'source', target: 'target'}];

function nodeEvent(node = nodes[0], type = 'mouseenter') {
    const mouseEvent = new MouseEvent(type === 'click' ? 'click' : 'mousemove', {
        clientX: 100,
        clientY: 80,
    });
    return {
        target: {state: {meta: {node}}},
        sourceEvent:
            type === 'click'
                ? mouseEvent
                : new CustomEvent(type, {detail: {sourceEvent: mouseEvent}}),
    };
}

function emit(name: string, event: any) {
    const handler = captured.handlers.get(name);
    if (!handler) throw new Error(`Missing graph event handler: ${name}`);
    const payload =
        name === 'camera-change'
            ? {...captured.graph.cameraService.getCameraState(), ...event}
            : event;
    act(() => handler(payload));
}

describe('QueryGraph interactions', () => {
    let container: HTMLDivElement;
    let root: Root;
    beforeEach(() => {
        globalThis.IS_REACT_ACT_ENVIRONMENT = true;
        vi.clearAllMocks();
        captured.handlers.clear();
        container = document.createElement('div');
        document.body.append(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        vi.unstubAllGlobals();
    });
    const render = (props: Partial<QueryGraphProps> = {}) =>
        act(() => root.render(<QueryGraph nodes={nodes} edges={edges} {...props} />));
    const popup = () => container.querySelector('[data-popup]');
    const popupBox = () => container.querySelector('.qp-query-graph__popup-body') as HTMLElement;
    const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
    const hover = (node = nodes[0]) => {
        emit('mouseenter', nodeEvent(node));
        wait(300);
    };

    beforeEach(() => {
        vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']});
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it.each([0.1, 0.25, 0.5, 1])(
        'opens the hovered node popup after a delay at scale %s and highlights adjacent connections',
        (scale) => {
            render();
            emit('camera-change', {scale});
            emit('mouseenter', nodeEvent());
            expect(popup()).toBeNull();
            expect(captured.setEntities.mock.lastCall?.[0].connections[0].selected).toBe(true);
            wait(300);
            expect(popup()?.textContent).toBe(nodes[0].name);
            emit('mouseleave', nodeEvent(nodes[0], 'mouseleave'));
            expect(captured.setEntities.mock.lastCall?.[0].connections[0].selected).toBe(false);
            wait(200);
            expect(popup()).toBeNull();
            hover(nodes[1]);
            expect(popup()?.textContent).toBe(nodes[1].name);
        },
    );

    it('switches an open hover popup to the next node without the delay', () => {
        render();
        hover();
        emit('mouseleave', nodeEvent(nodes[0], 'mouseleave'));
        emit('mouseenter', nodeEvent(nodes[1]));
        expect(popup()?.textContent).toBe(nodes[1].name);
    });

    it('keeps the hover popup open while the pointer is over it', () => {
        render();
        hover();
        emit('mouseleave', nodeEvent(nodes[0], 'mouseleave'));
        wait(100);
        act(() =>
            popupBox().dispatchEvent(
                new MouseEvent('mouseover', {bubbles: true, relatedTarget: document.body}),
            ),
        );
        wait(1000);
        expect(popup()?.textContent).toBe(nodes[0].name);
        act(() =>
            popupBox().dispatchEvent(
                new MouseEvent('mouseout', {bubbles: true, relatedTarget: document.body}),
            ),
        );
        wait(200);
        expect(popup()).toBeNull();
    });

    it('includes the node actions only when the default popup is rendered', () => {
        const renderNodePopupActions = vi.fn(({node}: {node: QueryGraphNode}) => (
            <button>{node.id}</button>
        ));
        render({renderNodePopupActions, renderNodePopup: () => <span>Custom popup</span>});
        act(() => captured.canvas.click(nodeEvent(nodes[0], 'click')));
        expect(popupBox().textContent).toBe('Custom popup');
        expect(renderNodePopupActions).not.toHaveBeenCalled();

        render({
            renderNodePopupActions,
            renderNodePopup: ({defaultContent}) => <section>{defaultContent}</section>,
        });
        expect(popup()?.querySelector('button')?.textContent).toBe(nodes[0].id);
    });

    it('opens a pinned popup when its content becomes available without a camera change', () => {
        render({renderNodePopup: () => null});
        act(() => captured.canvas.click(nodeEvent(nodes[0], 'click')));
        expect(popup()).toBeNull();

        render({renderNodePopup: ({defaultContent}) => defaultContent});
        expect(popup()?.textContent).toBe(nodes[0].name);
        expect(getComputedStyle(popupBox()).visibility).toBe('visible');
    });

    it('pins the popup on click and closes it when the view becomes inactive', () => {
        const onNodeClick = vi.fn();
        render({onNodeClick});
        emit('mouseenter', nodeEvent());
        act(() => captured.canvas.click(nodeEvent(nodes[0], 'click')));
        expect(popup()?.textContent).toBe(nodes[0].name);
        expect(onNodeClick.mock.calls[0][0]).toBe(nodes[0]);
        emit('mouseleave', nodeEvent(nodes[0], 'mouseleave'));
        wait(1000);
        expect(popup()?.textContent).toBe(nodes[0].name);
        hover(nodes[1]);
        expect(popup()?.textContent).toBe(nodes[0].name);
        render({active: false});
        expect(popup()).toBeNull();
    });

    it('cancels a pending hover popup when the camera moves', () => {
        render();
        emit('mouseenter', nodeEvent());
        emit('camera-change', {scale: 0.1});
        wait(300);
        expect(popup()).toBeNull();
    });

    it('closes the hover popup when the pointer leaves the graph container', () => {
        render();
        hover();
        expect(popup()?.textContent).toBe(nodes[0].name);
        const canvas = container.querySelector('canvas');
        if (!canvas) throw new Error('Missing graph canvas');
        act(() =>
            canvas.dispatchEvent(
                new MouseEvent('mouseout', {bubbles: true, relatedTarget: document.body}),
            ),
        );
        wait(200);
        expect(popup()).toBeNull();
        expect(captured.setEntities.mock.lastCall?.[0].connections[0].selected).toBe(false);
    });

    it('refits a graph changed while inactive even after manual navigation', () => {
        vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
            callback(0);
            return 1;
        });
        vi.stubGlobal('cancelAnimationFrame', vi.fn());
        const setPopup = vi.fn();
        const renderGraph = (active: boolean, structureKey: string) =>
            act(() =>
                root.render(
                    <QueryGraphRenderer
                        nodes={nodes}
                        blocks={[]}
                        connections={[]}
                        active={active}
                        autoCenter
                        structureKey={structureKey}
                        setPopup={setPopup}
                    />,
                ),
            );
        renderGraph(true, 'initial');
        act(() => captured.canvas.onStateChanged({state: 'attached'}));
        emit('camera-change', {x: 40});
        captured.api.zoomToRect.mockClear();
        renderGraph(false, 'initial');
        renderGraph(false, 'changed');
        expect(captured.api.zoomToRect).not.toHaveBeenCalled();
        renderGraph(true, 'changed');
        expect(captured.api.zoomToRect).toHaveBeenCalledOnce();
    });

    it('updates progress without recalculating layout or refitting the camera', () => {
        vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
            callback(0);
            return 1;
        });
        vi.stubGlobal('cancelAnimationFrame', vi.fn());
        render();
        act(() => captured.canvas.onStateChanged({state: 'attached'}));
        expect(captured.api.zoomToRect).toHaveBeenCalledTimes(1);
        captured.api.zoomToRect.mockClear();
        hover();
        const initialLayoutCount = captured.calculateLayout.mock.calls.length;
        const updated = nodes.map((node) => ({
            ...node,
            label: 'Updated full label',
            progress: {fraction: 0.75},
        }));
        render({nodes: updated, edges: edges.map((edge) => ({...edge}))});
        expect(initialLayoutCount).toBe(1);
        expect(captured.calculateLayout).toHaveBeenCalledTimes(initialLayoutCount);
        expect(popup()?.textContent).toBe(nodes[0].name);
        expect(captured.setEntities.mock.lastCall?.[0].blocks[0].meta.node.progress.fraction).toBe(
            0.75,
        );
        expect(captured.api.zoomToRect).not.toHaveBeenCalled();
    });
});
