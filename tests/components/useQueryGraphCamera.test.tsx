// @vitest-environment jsdom
import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {useQueryGraphCamera} from '../../src/components/QueryGraph/internal/useQueryGraphCamera';

type CameraSnapshot = {x: number; y: number; width: number; height: number; scale: number};

const events = vi.hoisted(() => ({
    change: undefined as ((camera: CameraSnapshot) => void) | undefined,
}));
vi.mock('@gravity-ui/graph/react', () => ({
    useGraphEvent: (_graph: unknown, _event: string, handler: (camera: CameraSnapshot) => void) => {
        events.change = handler;
    },
}));

describe('QueryGraph camera resize policy', () => {
    let state: CameraSnapshot;
    let frames: Map<number, FrameRequestCallback>;
    let nextFrame: number;
    let container: HTMLDivElement;
    let root: ReturnType<typeof createRoot>;
    let fit: () => void;
    let deferredFit: (() => void) | undefined;
    let deferFit: boolean;
    const update = (patch: Partial<typeof state>) => {
        const next = {...state, ...patch};
        events.change?.(next);
        state = next;
    };
    const graph = {
        cameraService: {getCameraState: () => state, set: vi.fn(update)},
        hitTest: {
            waitUsableRectUpdate: (callback: (rect: object) => void) => {
                const run = () => callback({x: 0, y: 0, width: 65, height: 65});
                if (deferFit) deferredFit = run;
                else run();
                return () => {
                    deferredFit = undefined;
                };
            },
        },
    };
    const api = {
        zoomToRect: vi.fn(() =>
            update({x: state.width / 2, y: state.height / 2, scale: state.height / 400}),
        ),
    };
    function Harness({active}: {active: boolean}) {
        // The harness implements only the camera API used by this hook.
        const camera = useQueryGraphCamera(
            graph as unknown as Parameters<typeof useQueryGraphCamera>[0],
            api as unknown as Parameters<typeof useQueryGraphCamera>[1],
            active,
            () => {},
        );
        fit = camera.fit;
        return null;
    }
    const render = (active = true) => act(() => root.render(<Harness active={active} />));
    const flush = () =>
        act(() => {
            const pending = [...frames.values()];
            frames.clear();
            pending.forEach((callback) => callback(0));
        });
    const center = () => ({
        x: (state.width / 2 - state.x) / state.scale,
        y: (state.height / 2 - state.y) / state.scale,
    });

    beforeEach(() => {
        globalThis.IS_REACT_ACT_ENVIRONMENT = true;
        state = {x: 400, y: 200, width: 800, height: 400, scale: 1};
        deferFit = false;
        deferredFit = undefined;
        frames = new Map();
        nextFrame = 0;
        vi.clearAllMocks();
        vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
            frames.set(++nextFrame, callback);
            return nextFrame;
        });
        vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
        container = document.createElement('div');
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        vi.unstubAllGlobals();
    });

    it('coalesces resize events and keeps auto fitting until manual navigation', () => {
        render();
        act(() => {
            update({height: 200});
            update({height: 151});
        });
        flush();
        expect(api.zoomToRect).toHaveBeenCalledTimes(1);
        expect(state.y).toBe(75.5);
        act(() => update({height: 300}));
        flush();
        expect(api.zoomToRect).toHaveBeenCalledTimes(2);
    });

    it('preserves the world point at the center and scale after manual zoom and pan', () => {
        render();
        act(() => update({x: 450, y: 230, scale: 0.75}));
        const before = center();
        act(() => {
            update({width: 1000, height: 200});
            update({height: 151});
        });
        flush();
        expect(center().x).toBeCloseTo(before.x);
        expect(center().y).toBeCloseTo(before.y);
        expect(state.scale).toBe(0.75);
        expect(api.zoomToRect).not.toHaveBeenCalled();
        act(() => fit());
        act(() => update({height: 400}));
        flush();
        expect(api.zoomToRect).toHaveBeenCalledTimes(2);
    });

    it('preserves a manually chosen view through a hidden zero-size viewport', () => {
        render();
        act(() => update({x: 440, y: 220, scale: 0.8}));
        const before = center();
        graph.cameraService.set.mockClear();
        render(false);
        act(() => update({width: 0, height: 0}));
        flush();
        expect(graph.cameraService.set).not.toHaveBeenCalled();
        act(() => update({width: 600, height: 151}));
        flush();
        render(true);
        flush();
        expect(center().x).toBeCloseTo(before.x);
        expect(center().y).toBeCloseTo(before.y);
        expect(state.scale).toBe(0.8);
        expect(api.zoomToRect).not.toHaveBeenCalled();
    });

    it('does not interpret identical camera events as manual navigation', () => {
        render();
        act(() => update({}));
        act(() => update({height: 151}));
        flush();
        expect(api.zoomToRect).toHaveBeenCalledOnce();
    });

    it('keeps auto fitting after a deferred bounds update', () => {
        render();
        deferFit = true;
        act(() => fit());
        expect(api.zoomToRect).not.toHaveBeenCalled();
        act(() => deferredFit?.());
        deferFit = false;
        act(() => update({height: 151}));
        flush();
        expect(api.zoomToRect).toHaveBeenCalledTimes(2);
    });

    it('lets manual navigation supersede a pending resize and deferred fit', () => {
        render();
        deferFit = true;
        act(() => fit());
        act(() => {
            update({height: 151});
            update({x: 420, y: 100, scale: 0.6});
        });
        const before = center();
        flush();
        expect(center()).toEqual(before);
        expect(state.scale).toBe(0.6);
        expect(deferredFit).toBeUndefined();
        expect(api.zoomToRect).not.toHaveBeenCalled();
    });

    it('cancels pending work on unmount', () => {
        render();
        act(() => update({height: 151}));
        expect(frames.size).toBe(1);
        act(() => root.unmount());
        flush();
        expect(api.zoomToRect).not.toHaveBeenCalled();
    });
});
