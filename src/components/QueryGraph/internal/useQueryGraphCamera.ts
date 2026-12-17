import {useCallback, useEffect, useRef} from 'react';
import {useGraphEvent} from '@gravity-ui/graph/react';
import type {useGraph} from '@gravity-ui/graph/react';

const FIT_PADDING = 120;
const FIT_SCALE_MAX = 1;
const ZOOM_SCALE_MAX = 4;
type GraphResult = ReturnType<typeof useGraph>;
type CameraState = ReturnType<GraphResult['graph']['cameraService']['getCameraState']>;

/** Keeps automatic fitting separate from the user's chosen camera position. */
export function useQueryGraphCamera(
    graph: GraphResult['graph'],
    api: GraphResult['api'],
    active: boolean | undefined,
    onChange: (camera: CameraState) => void,
) {
    const automaticRef = useRef(true);
    const programmaticRef = useRef(false);
    const previousRef = useRef({...graph.cameraService.getCameraState()});
    const visibleRef = useRef(previousRef.current);
    const pendingRef = useRef<CameraState | undefined>(undefined);
    const cancelFitRef = useRef<(() => void) | undefined>(undefined);
    const frameRef = useRef<number | undefined>(undefined);

    useEffect(() => graph.cameraService.set({scaleMax: ZOOM_SCALE_MAX}), [graph]);

    const fit = useCallback(() => {
        automaticRef.current = true;
        pendingRef.current = undefined;
        cancelFitRef.current?.();
        // zoomToViewPort defers its camera write until the hit-test bounds are
        // ready. Own that wait so the write is classified correctly and canceled
        // when the user navigates, the graph is hidden, or it unmounts.
        cancelFitRef.current = graph.hitTest.waitUsableRectUpdate((rect) => {
            if (!active) return;
            programmaticRef.current = true;
            const camera = graph.cameraService;
            try {
                camera.set({scaleMax: FIT_SCALE_MAX});
                api.zoomToRect(rect, {padding: FIT_PADDING});
            } finally {
                camera.set({scaleMax: ZOOM_SCALE_MAX});
                programmaticRef.current = false;
            }
        });
    }, [active, api, graph]);

    const scheduleResize = useCallback(() => {
        if (frameRef.current !== undefined) cancelAnimationFrame(frameRef.current);
        frameRef.current = requestAnimationFrame(() => {
            frameRef.current = undefined;
            const previous = pendingRef.current;
            const current = graph.cameraService.getCameraState();
            if (!previous || !active || current.width <= 0 || current.height <= 0) return;
            pendingRef.current = undefined;
            if (automaticRef.current) {
                fit();
            } else {
                const centerX = (previous.width / 2 - previous.x) / previous.scale;
                const centerY = (previous.height / 2 - previous.y) / previous.scale;
                programmaticRef.current = true;
                try {
                    graph.cameraService.set({
                        x: current.width / 2 - centerX * previous.scale,
                        y: current.height / 2 - centerY * previous.scale,
                        scale: previous.scale,
                    });
                } finally {
                    programmaticRef.current = false;
                }
            }
        });
    }, [active, fit, graph]);

    useGraphEvent(graph, 'camera-change', (next) => {
        const previous = previousRef.current;
        const resized = next.width !== previous.width || next.height !== previous.height;
        previousRef.current = {...next};
        if (!programmaticRef.current) {
            if (resized) {
                pendingRef.current ??= visibleRef.current;
                scheduleResize();
            } else if (
                next.x !== previous.x ||
                next.y !== previous.y ||
                next.scale !== previous.scale
            ) {
                // All QueriesKit camera writes go through fit/resize above. Other
                // position changes originate from canvas navigation or zoom buttons.
                automaticRef.current = false;
                cancelFitRef.current?.();
                // A gesture during a pending resize takes precedence over the
                // previously captured view, including its zoom level.
                if (pendingRef.current) pendingRef.current = {...next};
            }
        }
        if (next.width > 0 && next.height > 0) visibleRef.current = {...next};
        onChange(next);
    });

    useEffect(() => {
        if (active && pendingRef.current) scheduleResize();
        return () => {
            cancelFitRef.current?.();
            if (frameRef.current !== undefined) cancelAnimationFrame(frameRef.current);
            frameRef.current = undefined;
        };
    }, [active, scheduleResize]);

    return {fit, automaticRef};
}
