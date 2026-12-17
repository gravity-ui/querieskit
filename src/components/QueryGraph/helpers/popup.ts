import type {Middleware} from '@floating-ui/dom';

const POPUP_INSET = 16;
const POPUP_GAP = 8;
// Node labels are drawn under the block.
const POPUP_LABEL_SPACE = 24;

type Size = {width: number; height: number};
type Rect = Size & {left: number; top: number};
type Position = {left: number; top: number};

function fitPopup(node: Rect, popup: Size, container: Rect): Position | undefined {
    const minLeft = container.left + POPUP_INSET;
    const minTop = container.top + POPUP_INSET;
    const maxLeft = container.left + container.width - POPUP_INSET - popup.width;
    const maxTop = container.top + container.height - POPUP_INSET - popup.height;
    if (maxLeft < minLeft || maxTop < minTop) {
        return undefined;
    }

    const right = node.left + node.width + POPUP_GAP;
    const left = node.left - POPUP_GAP - popup.width;
    const top = Math.max(minTop, Math.min(node.top, maxTop));
    if (right <= maxLeft && right >= minLeft) {
        return {left: right, top};
    }
    if (left >= minLeft && left <= maxLeft) {
        return {left, top};
    }

    const below = node.top + node.height + POPUP_LABEL_SPACE + POPUP_GAP;
    const above = node.top - POPUP_GAP - popup.height;
    const alignedLeft = Math.max(minLeft, Math.min(node.left, maxLeft));
    if (below <= maxTop && below >= minTop) {
        return {left: alignedLeft, top: below};
    }
    if (above >= minTop && above <= maxTop) {
        return {left: alignedLeft, top: above};
    }

    return undefined;
}

export function placeQueryGraphPopup({
    node,
    popup,
    container,
    viewport,
}: {
    node: Rect;
    popup: Size;
    container: Rect;
    viewport: Size;
}): Position {
    const left = Math.max(0, container.left);
    const top = Math.max(0, container.top);
    const visibleGraph = {
        left,
        top,
        width: Math.min(viewport.width, container.left + container.width) - left,
        height: Math.min(viewport.height, container.top + container.height) - top,
    };
    const position =
        fitPopup(node, popup, visibleGraph) ??
        fitPopup(node, popup, {left: 0, top: 0, ...viewport});
    if (position) {
        return position;
    }

    // When even the viewport cannot fit the popup, allow it to cover the node
    // instead of leaving just a few pixels for the scrollable content.
    return {
        left: Math.max(
            POPUP_INSET,
            Math.min(node.left, viewport.width - POPUP_INSET - popup.width),
        ),
        top: POPUP_INSET,
    };
}

export const graphPopupMiddleware: Middleware = {
    name: 'queryGraphPopup',
    fn({rects, elements}) {
        const {reference, floating} = elements;
        const graph = reference instanceof Element ? reference.parentElement : undefined;
        if (!graph) {
            return {};
        }

        const {documentElement} = floating.ownerDocument;
        const position = placeQueryGraphPopup({
            node: reference.getBoundingClientRect(),
            popup: rects.floating,
            container: graph.getBoundingClientRect(),
            viewport: {
                width: documentElement.clientWidth,
                height: documentElement.clientHeight,
            },
        });

        return {x: position.left, y: position.top};
    },
};
