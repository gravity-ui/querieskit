import React, {useEffect, useImperativeHandle, useMemo, useRef, useState} from 'react';
import {flip, offset, shift, size} from '@floating-ui/dom';
import {ECanDrag, GraphState, type TMultipointConnection} from '@gravity-ui/graph';
import {GraphCanvas, useGraph, useGraphEvent} from '@gravity-ui/graph/react';
import {MagnifierMinus, MagnifierPlus, SquareDashed} from '@gravity-ui/icons';
import {Button, Icon, Popup, Tooltip, useThemeValue} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import type {QueryGraphNode, QueryGraphProps} from '../../../types/queryGraph';
import i18n from '../i18n';
import {type QueryGraphBlock, QueryGraphCanvasBlock} from './QueryGraphCanvasBlock';
import {QueryGraphConnection} from './QueryGraphConnection';
import {QueryGraphPopup} from './QueryGraphPopup';
import type {PopupState} from './queryGraphTypes';
import {useQueryGraphCamera} from './useQueryGraphCamera';
import './QueryGraphRenderer.scss';
const block = cn('qp-query-graph');
const ZOOM_STEP = 0.08;
const POPUP_PADDING = 16;
const popupMiddlewares = [
    offset(12),
    flip({padding: POPUP_PADDING, fallbackPlacements: ['top-start', 'bottom-end', 'top-end']}),
    shift({padding: POPUP_PADDING}),
    size({
        padding: POPUP_PADDING,
        apply({availableWidth, availableHeight, elements}) {
            // Popup's scrollable content is inside the positioned floating element.
            elements.floating.style.setProperty(
                '--qp-query-graph-popup-width',
                `${Math.max(0, availableWidth)}px`,
            );
            elements.floating.style.setProperty(
                '--qp-query-graph-popup-height',
                `${Math.max(0, availableHeight)}px`,
            );
        },
    }),
];
const renderEmptyBlock = () => <React.Fragment />;

type RendererProps = Pick<
    QueryGraphProps,
    'autoCenter' | 'active' | 'renderNodePopup' | 'onNodeClick' | 'className'
> & {
    blocks: QueryGraphBlock[];
    connections: TMultipointConnection[];
    nodes: QueryGraphNode[];
    structureKey: string;
    popup?: PopupState;
    setPopup: React.Dispatch<React.SetStateAction<PopupState | undefined>>;
};

export const QueryGraphRenderer = React.forwardRef<HTMLDivElement, RendererProps>(
    function QueryGraphRendererComponent(
        {
            blocks,
            connections,
            nodes,
            structureKey,
            autoCenter,
            active,
            popup,
            setPopup,
            renderNodePopup,
            onNodeClick,
            className,
        },
        forwardedRef,
    ) {
        const rootRef = useRef<HTMLDivElement | null>(null);
        useImperativeHandle(forwardedRef, () => rootRef.current as HTMLDivElement);
        const attachedRef = useRef(false);
        const centeredRef = useRef(false);
        const previousActiveRef = useRef(false);
        const previousStructureRef = useRef(structureKey);
        const [attached, setAttached] = useState(false);
        const [popupAnchor, setPopupAnchor] = useState<HTMLSpanElement | null>(null);
        const [popupBody, setPopupBody] = useState<HTMLDivElement | null>(null);
        const popupFloatingRef = useRef<HTMLDivElement | null>(null);
        useEffect(() => {
            if (!popupBody) return undefined;
            // Measure intrinsic content, not the capped scroll container. Otherwise a
            // short-to-tall tab switch keeps the old cap and prevents flip from running.
            let frame: number | undefined;
            const observer = new ResizeObserver(() => {
                if (frame !== undefined) cancelAnimationFrame(frame);
                // Let any in-flight autoUpdate finish before invalidating its size cap.
                frame = requestAnimationFrame(() => {
                    popupFloatingRef.current?.style.removeProperty('--qp-query-graph-popup-height');
                });
            });
            observer.observe(popupBody);
            return () => {
                observer.disconnect();
                if (frame !== undefined) cancelAnimationFrame(frame);
            };
        }, [popupBody]);
        const [hoveredNodeId, setHoveredNodeId] = useState<string>();
        const [hoverAnchor, setHoverAnchor] = useState<{left: number; top: number}>();
        const themeValue = useThemeValue();
        const {graph, api, setEntities, start, stop} = useGraph({
            name: 'query-graph',
            settings: {
                connection: QueryGraphConnection,
                canDrag: ECanDrag.NONE,
                canDragCamera: true,
                canZoomCamera: true,
                canCreateNewConnections: false,
                useBezierConnections: true,
                bezierConnectionDirection: 'horizontal',
                showConnectionArrows: true,
                useBlocksAnchors: false,
                blockComponents: {'query-node': QueryGraphCanvasBlock},
            },
        });
        const [camera, setCamera] = useState(graph.cameraService.getCameraState());
        const {scale} = camera;
        const {scaleMin, scaleMax} = graph.cameraService.getCameraState();
        const {fit, automaticRef} = useQueryGraphCamera(graph, api, active, (nextCamera) => {
            setCamera({...nextCamera});
            setHoverAnchor(undefined);
            setHoveredNodeId(undefined);
        });
        useGraphEvent(graph, 'mouseenter', ({target, sourceEvent}) => {
            const state = (target as {state?: QueryGraphBlock} | undefined)?.state;
            if (!state?.meta?.node) return;
            setHoveredNodeId(state.meta.node.id);
            // GraphLayer wraps synthetic mouseenter events around the original pointer event.
            const mouseEvent =
                sourceEvent instanceof CustomEvent ? sourceEvent.detail?.sourceEvent : sourceEvent;
            if (rootRef.current && mouseEvent instanceof MouseEvent) {
                const rect = rootRef.current.getBoundingClientRect();
                setHoverAnchor({
                    left: mouseEvent.clientX - rect.left,
                    top: mouseEvent.clientY - rect.top,
                });
            }
        });
        useGraphEvent(graph, 'mouseleave', ({target}) => {
            const state = (target as {state?: QueryGraphBlock} | undefined)?.state;
            if (state?.meta?.node) {
                setHoveredNodeId(undefined);
                setHoverAnchor(undefined);
            }
        });

        useEffect(() => {
            if (!rootRef.current) return;

            const background = getComputedStyle(rootRef.current)
                .getPropertyValue('--g-color-base-background')
                .trim();
            const connection = getComputedStyle(rootRef.current)
                .getPropertyValue('--g-color-line-generic')
                .trim();
            if (!background || !connection) return;

            const colors = api.getGraphColors();
            api.updateGraphColors({
                ...colors,
                canvas: {
                    ...colors.canvas,
                    belowLayerBackground: background,
                    layerBackground: background,
                    border: background,
                    dots: background,
                },
                connection: {
                    ...colors.connection,
                    background: connection,
                },
            });
        }, [api, themeValue]);

        const visibleConnections = useMemo(
            () =>
                connections.map((connection) => ({
                    ...connection,
                    selected: Boolean(
                        hoveredNodeId &&
                        (connection.sourceBlockId === hoveredNodeId ||
                            connection.targetBlockId === hoveredNodeId),
                    ),
                })),
            [connections, hoveredNodeId],
        );
        useEffect(
            () => setEntities({blocks, connections: visibleConnections}),
            [blocks, setEntities, visibleConnections],
        );
        useEffect(() => {
            if (!attachedRef.current) return;
            if (active) start();
            else stop();
        }, [active, start, stop]);
        useEffect(() => {
            const changed = previousStructureRef.current !== structureKey;
            const becameActive = active && !previousActiveRef.current;
            let frame: number | undefined;
            if (
                attached &&
                active &&
                (!centeredRef.current ||
                    (becameActive && automaticRef.current) ||
                    (autoCenter && changed))
            ) {
                frame = requestAnimationFrame(() => {
                    fit();
                    centeredRef.current = true;
                });
            }
            previousActiveRef.current = Boolean(active);
            if (active) previousStructureRef.current = structureKey;
            setPopup(undefined);
            setHoverAnchor(undefined);
            setHoveredNodeId(undefined);
            return () => {
                if (frame !== undefined) cancelAnimationFrame(frame);
            };
        }, [active, attached, autoCenter, automaticRef, fit, setPopup, structureKey]);

        const handleClick: NonNullable<React.ComponentProps<typeof GraphCanvas>['click']> = ({
            target,
            sourceEvent,
        }) => {
            setHoverAnchor(undefined);
            const state = (target as {state?: QueryGraphBlock; isBlock?: boolean} | undefined)
                ?.state;
            if (!state?.meta?.node || !rootRef.current) {
                setPopup(undefined);
                return;
            }
            const mouseEvent = sourceEvent as MouseEvent;
            const rect = rootRef.current.getBoundingClientRect();
            const [x, y] = graph.cameraService.getRelativeXY(
                mouseEvent.clientX - rect.left,
                mouseEvent.clientY - rect.top,
            );
            setPopup({nodeId: state.meta.node.id, x, y});
            onNodeClick?.(state.meta.node, mouseEvent);
        };

        const selectedNode = popup ? nodes.find((node) => node.id === popup.nodeId) : undefined;
        const hoveredNode = nodes.find((node) => node.id === hoveredNodeId);
        const defaultContent = selectedNode ? <QueryGraphPopup node={selectedNode} /> : null;
        let popupContent: React.ReactNode = null;
        if (selectedNode) {
            popupContent = renderNodePopup
                ? renderNodePopup({node: selectedNode, defaultContent})
                : defaultContent;
        }

        return (
            <div
                ref={rootRef}
                className={block(null, className)}
                onMouseLeave={() => {
                    setHoveredNodeId(undefined);
                    setHoverAnchor(undefined);
                }}
            >
                <GraphCanvas
                    graph={graph}
                    className={block('canvas')}
                    click={handleClick}
                    renderBlock={renderEmptyBlock}
                    onStateChanged={({state}) => {
                        if (state === GraphState.ATTACHED) {
                            if (active) start();
                            attachedRef.current = true;
                            setAttached(true);
                        }
                    }}
                />
                {active && hoverAnchor && hoveredNode && (
                    <Tooltip
                        open
                        content={hoveredNode.label ?? hoveredNode.name}
                        placement="top"
                        offset={12}
                        style={{pointerEvents: 'none'}}
                        onOpenChange={(open) => {
                            if (!open) setHoverAnchor(undefined);
                        }}
                    >
                        <span className={block('hover-anchor')} style={hoverAnchor} />
                    </Tooltip>
                )}
                <div className={block('toolbox')}>
                    <Tooltip content={i18n('action_zoom-in')} placement="right">
                        <Button
                            view="raised"
                            className={block('toolbox-button', {position: 'top'})}
                            aria-label={i18n('action_zoom-in')}
                            disabled={scale >= scaleMax}
                            onClick={() => changeZoom(graph, ZOOM_STEP)}
                        >
                            <Icon data={MagnifierPlus} />
                        </Button>
                    </Tooltip>
                    <Tooltip content={i18n('action_fit')} placement="right">
                        <Button
                            view="raised"
                            pin="brick-brick"
                            aria-label={i18n('action_fit')}
                            onClick={fit}
                        >
                            <Icon data={SquareDashed} />
                        </Button>
                    </Tooltip>
                    <Tooltip content={i18n('action_zoom-out')} placement="right">
                        <Button
                            view="raised"
                            className={block('toolbox-button', {position: 'bottom'})}
                            aria-label={i18n('action_zoom-out')}
                            disabled={scale <= scaleMin}
                            onClick={() => changeZoom(graph, -ZOOM_STEP)}
                        >
                            <Icon data={MagnifierMinus} />
                        </Button>
                    </Tooltip>
                </div>
                {active && popup && popupContent !== null && (
                    <>
                        <span
                            ref={setPopupAnchor}
                            className={block('popup-anchor')}
                            aria-hidden
                            style={{
                                left: popup.x * scale + camera.x,
                                top: popup.y * scale + camera.y,
                            }}
                        />
                        <Popup
                            open={Boolean(popupAnchor)}
                            anchorElement={popupAnchor}
                            strategy="fixed"
                            placement="bottom-start"
                            floatingMiddlewares={popupMiddlewares}
                            floatingRef={popupFloatingRef}
                            className={block('popup')}
                            onOpenChange={(open) => {
                                if (!open) setPopup(undefined);
                            }}
                        >
                            <div ref={setPopupBody} className={block('popup-body')}>
                                {popupContent}
                            </div>
                        </Popup>
                    </>
                )}
            </div>
        );
    },
);

function changeZoom(graph: ReturnType<typeof useGraph>['graph'], delta: number) {
    const camera = graph.cameraService;
    const state = camera.getCameraState();
    const nextScale = Math.min(state.scaleMax, Math.max(state.scaleMin, state.scale + delta));
    camera.zoom(state.width / 2, state.height / 2, nextScale);
}
