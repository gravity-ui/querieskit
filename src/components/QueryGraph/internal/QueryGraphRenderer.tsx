import React, {useEffect, useImperativeHandle, useMemo, useRef, useState} from 'react';
import {ECanDrag, GraphState, type TMultipointConnection} from '@gravity-ui/graph';
import {GraphCanvas, useGraph, useGraphEvent} from '@gravity-ui/graph/react';
import {MagnifierMinus, MagnifierPlus, SquareDashed} from '@gravity-ui/icons';
import {Button, Icon, Popup, Tooltip, useThemeValue} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import type {QueryGraphNode, QueryGraphProps} from '../../../types/queryGraph';
import {graphPopupMiddleware} from '../helpers/popup';
import i18n from '../i18n';
import {type QueryGraphBlock, QueryGraphCanvasBlock} from './QueryGraphCanvasBlock';
import {QueryGraphConnection} from './QueryGraphConnection';
import {QueryGraphPopup} from './QueryGraphPopup';
import type {PopupState} from './queryGraphTypes';
import {useQueryGraphCamera} from './useQueryGraphCamera';
import './QueryGraphRenderer.scss';
const block = cn('qp-query-graph');
const ZOOM_STEP_FACTOR = 1.25;
// Hover opens the node popup after a short delay; leaving the node or the popup closes it
// after a grace period, so the pointer can travel from the node into the popup.
const HOVER_OPEN_DELAY = 300;
const HOVER_CLOSE_DELAY = 200;
const renderEmptyBlock = () => <React.Fragment />;

type RendererProps = Pick<
    QueryGraphProps,
    | 'autoCenter'
    | 'active'
    | 'renderNodePopupActions'
    | 'renderNodePopup'
    | 'onNodeClick'
    | 'className'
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
            renderNodePopupActions,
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
        const [hoveredNodeId, setHoveredNodeId] = useState<string>();
        const openTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
        const closeTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
        const clearHoverTimers = () => {
            clearTimeout(openTimerRef.current);
            clearTimeout(closeTimerRef.current);
        };
        const scheduleHoverClose = () => {
            clearTimeout(openTimerRef.current);
            clearTimeout(closeTimerRef.current);
            closeTimerRef.current = setTimeout(
                () => setPopup((current) => (current?.pinned ? current : undefined)),
                HOVER_CLOSE_DELAY,
            );
        };
        const cancelHoverClose = () => clearTimeout(closeTimerRef.current);
        useEffect(() => clearHoverTimers, []);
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
        const [cameraState, setCameraState] = useState(() => graph.cameraService.getCameraState());
        const [popupAnchor, setPopupAnchor] = useState<HTMLSpanElement | null>(null);
        const {scaleMin, scaleMax} = graph.cameraService.getCameraState();
        const {scale} = cameraState;
        const {fit, automaticRef} = useQueryGraphCamera(graph, api, active, (nextCamera) => {
            setCameraState({...nextCamera});
            clearTimeout(openTimerRef.current);
            setHoveredNodeId(undefined);
        });
        useGraphEvent(graph, 'mouseenter', ({target}) => {
            const state = (target as {state?: QueryGraphBlock} | undefined)?.state;
            if (!state?.meta?.node) return;
            const nodeId = state.meta.node.id;
            setHoveredNodeId(nodeId);
            clearHoverTimers();
            const open = () => setPopup((current) => (current?.pinned ? current : {nodeId}));
            // Moving between nodes while a hover popup is open switches it without the delay.
            if (popup && !popup.pinned) open();
            else openTimerRef.current = setTimeout(open, HOVER_OPEN_DELAY);
        });
        useGraphEvent(graph, 'mouseleave', ({target}) => {
            const state = (target as {state?: QueryGraphBlock} | undefined)?.state;
            if (state?.meta?.node) {
                setHoveredNodeId(undefined);
                scheduleHoverClose();
            }
        });

        useEffect(() => {
            if (!rootRef.current) return;

            const background = getComputedStyle(rootRef.current)
                .getPropertyValue('--g-color-base-background')
                .trim();
            // Solid, so arrowheads (fill + stroke) do not get a darker overlapping edge.
            const connection = getComputedStyle(rootRef.current)
                .getPropertyValue('--g-color-line-generic-solid')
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
            clearHoverTimers();
            setHoveredNodeId(undefined);
            return () => {
                if (frame !== undefined) cancelAnimationFrame(frame);
            };
        }, [active, attached, autoCenter, automaticRef, fit, setPopup, structureKey]);

        const handleClick: NonNullable<React.ComponentProps<typeof GraphCanvas>['click']> = ({
            target,
            sourceEvent,
        }) => {
            clearHoverTimers();
            const state = (target as {state?: QueryGraphBlock; isBlock?: boolean} | undefined)
                ?.state;
            if (!state?.meta?.node || !rootRef.current) {
                setPopup(undefined);
                return;
            }
            setPopup({nodeId: state.meta.node.id, pinned: true});
            onNodeClick?.(state.meta.node, sourceEvent as MouseEvent);
        };

        const selectedNode = popup ? nodes.find((node) => node.id === popup.nodeId) : undefined;
        const selectedBlock = popup ? blocks.find((item) => item.id === popup.nodeId) : undefined;

        const defaultContent = selectedNode ? (
            <QueryGraphPopup node={selectedNode} renderActions={renderNodePopupActions} />
        ) : null;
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
                    scheduleHoverClose();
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
                <div className={block('toolbox')}>
                    <Tooltip content={i18n('action_zoom-in')} placement="right">
                        <Button
                            view="raised"
                            className={block('toolbox-button', {position: 'top'})}
                            aria-label={i18n('action_zoom-in')}
                            disabled={scale >= scaleMax}
                            onClick={() => changeZoom(graph, ZOOM_STEP_FACTOR)}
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
                            onClick={() => changeZoom(graph, 1 / ZOOM_STEP_FACTOR)}
                        >
                            <Icon data={MagnifierMinus} />
                        </Button>
                    </Tooltip>
                </div>
                {active && selectedBlock && popupContent !== null && (
                    <>
                        <span
                            ref={setPopupAnchor}
                            className={block('popup-anchor')}
                            aria-hidden
                            style={{
                                left: selectedBlock.x * scale + cameraState.x,
                                top: selectedBlock.y * scale + cameraState.y,
                                width: selectedBlock.width * scale,
                                height: selectedBlock.height * scale,
                            }}
                        />
                        <Popup
                            open={Boolean(popupAnchor)}
                            anchorElement={popupAnchor}
                            strategy="fixed"
                            floatingMiddlewares={[graphPopupMiddleware]}
                            className={block('popup')}
                            onOpenChange={(open) => {
                                if (!open) {
                                    clearHoverTimers();
                                    setPopup(undefined);
                                }
                            }}
                        >
                            <div
                                className={block('popup-body')}
                                onMouseEnter={cancelHoverClose}
                                onMouseLeave={scheduleHoverClose}
                            >
                                {popupContent}
                            </div>
                        </Popup>
                    </>
                )}
            </div>
        );
    },
);

type Graph = ReturnType<typeof useGraph>['graph'];
function changeZoom(graph: Graph, factor: number) {
    const camera = graph.cameraService;
    const state = camera.getCameraState();
    const nextScale = Math.min(state.scaleMax, Math.max(state.scaleMin, state.scale * factor));
    camera.zoom(state.width / 2, state.height / 2, nextScale);
}
