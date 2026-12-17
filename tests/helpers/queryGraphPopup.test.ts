import {describe, expect, it} from 'vitest';

import {placeQueryGraphPopup} from '../../src/components/QueryGraph/helpers/popup';

const container = {left: 0, top: 0, width: 800, height: 600};
const popup = {width: 440, height: 300};
// Too wide to fit beside a node in the middle of the container.
const wide = {width: 600, height: 300};
const node = (left: number, top: number) => ({left, top, width: 50, height: 50});

describe('placeQueryGraphPopup', () => {
    it('opens to the right of the node when there is room', () => {
        expect(
            placeQueryGraphPopup({node: node(100, 250), popup, container, viewport: container}),
        ).toStrictEqual({
            left: 158,
            top: 250,
        });
    });

    it('uses the same side placement for short popups', () => {
        const short = {width: 440, height: 100};
        expect(
            placeQueryGraphPopup({
                node: node(100, 40),
                popup: short,
                container,
                viewport: container,
            }),
        ).toStrictEqual({
            left: 158,
            top: 40,
        });
    });

    it('opens to the left when there is no room on the right', () => {
        expect(
            placeQueryGraphPopup({node: node(600, 250), popup, container, viewport: container}),
        ).toStrictEqual({
            left: 152,
            top: 250,
        });
    });

    it('keeps a side popup inside the container vertically', () => {
        expect(
            placeQueryGraphPopup({node: node(100, 500), popup, container, viewport: container}).top,
        ).toBe(284);
    });

    it('opens below the node and its label when neither side fits', () => {
        expect(
            placeQueryGraphPopup({
                node: node(300, 40),
                popup: wide,
                container,
                viewport: container,
            }),
        ).toStrictEqual({
            left: 184,
            top: 122,
        });
    });

    it('flips above the node near the bottom edge when neither side fits', () => {
        expect(
            placeQueryGraphPopup({
                node: node(300, 500),
                popup: wide,
                container,
                viewport: container,
            }),
        ).toStrictEqual({
            left: 184,
            top: 192,
        });
    });

    it('uses the viewport when the graph is too short to fit a popup', () => {
        expect(
            placeQueryGraphPopup({
                node: {left: 218, top: 265, width: 65, height: 65},
                popup,
                container: {left: 0, top: 200, width: 500, height: 195},
                viewport: {width: 500, height: 800},
            }),
        ).toStrictEqual({left: 44, top: 362});
    });

    it('allows overlap when a zoomed node fills the viewport', () => {
        expect(
            placeQueryGraphPopup({
                node: {left: 120, top: 20, width: 260, height: 260},
                popup,
                container: {left: 0, top: 0, width: 500, height: 300},
                viewport: {width: 500, height: 300},
            }),
        ).toStrictEqual({left: 44, top: 16});
    });
});
