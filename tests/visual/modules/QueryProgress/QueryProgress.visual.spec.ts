import type {Locator, Page} from '@playwright/test';
import {expect, test} from '../../fixtures';
import {prepareCanvas} from '../../canvas';

test('graph progress', async ({page, openStory}) => {
    await openStory('modules-queryprogress--default');
    await prepareCanvas(page, page.locator('.qp-query-graph'), 'Fit');
    await expect(page.getByText('Completed', {exact: true})).toBeVisible();
    await expect(page.locator('#storybook-root')).toHaveScreenshot('graph-progress.png');
});

test('timeline progress', async ({page, openStory}) => {
    await openStory('modules-queryprogress--timeline');
    await expect(page.getByRole('link', {name: 'Fetch source', exact: true})).toBeVisible();
    await prepareCanvas(page, page.locator('.qp-query-timeline'), 'Fit all');
    await expect(page.locator('#storybook-root')).toHaveScreenshot('timeline-progress.png');
});

test('empty timeline progress', async ({page, openStory}) => {
    await openStory('modules-queryprogress--without-timeline-data');
    await expect(page.getByText('No timeline data', {exact: true})).toBeVisible();
    await expect(page.locator('#storybook-root')).toHaveScreenshot('empty-timeline-progress.png');
});

async function expectInsideViewport(page: Page, popup: Locator) {
    await expect(popup).toBeVisible();
    await expect
        .poll(async () => {
            const rect = await popup.boundingBox();
            const viewport = page.viewportSize();
            return Boolean(
                rect &&
                viewport &&
                rect.x >= 0 &&
                rect.y >= 0 &&
                rect.x + rect.width <= viewport.width &&
                rect.y + rect.height <= viewport.height,
            );
        })
        .toBe(true);
}

test('node popup stays accessible near the viewport bottom', async ({page, openStory}) => {
    await page.setViewportSize({width: 1280, height: 1000});
    await openStory('modules-queryprogress--popup-near-viewport-bottom');
    const graph = page.locator('.qp-query-graph');
    const popup = page.locator('.qp-query-graph__popup');
    const openNode = async () => {
        await prepareCanvas(page, graph, 'Fit');
        // The story contains one node, centered by Fit in the canvas viewport.
        const bounds = await graph.boundingBox();
        if (!bounds) throw new Error('Graph has no bounding box');
        await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
        await expectInsideViewport(page, popup);
    };

    const expectAboveGraph = async () => {
        await expect
            .poll(async () => {
                const popupBounds = await popup.boundingBox();
                const graphBounds = await graph.boundingBox();
                return Boolean(popupBounds && graphBounds && popupBounds.y < graphBounds.y);
            })
            .toBe(true);
    };

    await openNode();
    await expectAboveGraph();
    // This control is outside the graph: a bounding box alone cannot detect clipping.
    await popup.getByRole('radio', {name: 'Stages', exact: true}).check();
    await expect(popup.getByText('stages content', {exact: true})).toBeVisible();
    await expectInsideViewport(page, popup);
    await expect
        .poll(async () => {
            const popupBounds = await popup.boundingBox();
            const graphBounds = await graph.boundingBox();
            return Boolean(
                popupBounds &&
                graphBounds &&
                popupBounds.y >= graphBounds.y &&
                popupBounds.y + popupBounds.height <= graphBounds.y + graphBounds.height,
            );
        })
        .toBe(true);
    await popup.getByRole('radio', {name: 'Details', exact: true}).check();
    await expect(popup.getByText('details content', {exact: true})).toBeVisible();
    await expectInsideViewport(page, popup);
    await expectAboveGraph();
    await expect
        .poll(() => popup.evaluate((element) => element.scrollHeight <= element.clientHeight + 1))
        .toBe(true);

    await page.setViewportSize({width: 900, height: 800});
    await expectInsideViewport(page, popup);
    await popup.getByRole('radio', {name: 'Jobs', exact: true}).check();
    await expectInsideViewport(page, popup);
    // Verify that content really overflows a scroll container inside the popup.
    await expect
        .poll(() =>
            popup.evaluate((element) =>
                [element, ...element.querySelectorAll('*')].some(
                    (node) =>
                        node.scrollHeight > node.clientHeight &&
                        /auto|scroll/.test(getComputedStyle(node).overflowY),
                ),
            ),
        )
        .toBe(true);
    const lastItem = popup.getByRole('button', {name: 'Last item', exact: true});
    await lastItem.scrollIntoViewIfNeeded();
    await lastItem.click();
    await expect(popup.getByRole('button', {name: 'Last item reached'})).toBeVisible();
    await expectInsideViewport(page, popup);

    await page.keyboard.press('Escape');
    await expect(popup).toHaveCount(0);
    await openNode();
    await page.mouse.click(4, 4);
    await expect(popup).toHaveCount(0);
    await page.setViewportSize({width: 1280, height: 1000});
    await openNode();
    await page.getByRole('radio', {name: 'Timeline', exact: true}).check();
    await expect(popup).toHaveCount(0);
});

// The completed node is drawn on canvas, so DOM visibility alone cannot detect
// clipping or an off-screen camera. Measure its green pixels in CSS coordinates.
async function completedNodeBounds(graph: Locator) {
    return graph.evaluate((element) => {
        const root = element.getBoundingClientRect();
        let left = Infinity;
        let right = -Infinity;
        let top = Infinity;
        let bottom = -Infinity;
        for (const canvas of element.querySelectorAll('canvas')) {
            const context = canvas.getContext('2d');
            if (!context || !canvas.width || !canvas.height) continue;
            const rect = canvas.getBoundingClientRect();
            const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
            for (let y = 0; y < canvas.height; y++) {
                for (let x = 0; x < canvas.width; x++) {
                    const index = (y * canvas.width + x) * 4;
                    const red = pixels[index];
                    const green = pixels[index + 1];
                    const blue = pixels[index + 2];
                    const alpha = pixels[index + 3];
                    if (alpha < 128 || green < red + 20 || green < blue + 10) continue;
                    const cssX = rect.x - root.x + (x * rect.width) / canvas.width;
                    const cssY = rect.y - root.y + (y * rect.height) / canvas.height;
                    left = Math.min(left, cssX);
                    right = Math.max(right, cssX);
                    top = Math.min(top, cssY);
                    bottom = Math.max(bottom, cssY);
                }
            }
        }
        if (!Number.isFinite(left)) return null;
        return {
            width: right - left,
            height: bottom - top,
            centerX: (left + right) / 2,
            centerY: (top + bottom) / 2,
            offsetX: (left + right - root.width) / 2,
            offsetY: (top + bottom - root.height) / 2,
            top,
            bottom,
        };
    });
}

async function expectCompactGraphFits(page: Page, panelHeight: number) {
    const graph = page.locator('.qp-query-graph');
    await expect
        .poll(async () => {
            const content = await page.locator('.qp-query-progress__content').boundingBox();
            const bounds = await graph.boundingBox();
            const progress = await page.locator('.qp-query-progress').boundingBox();
            const node = await completedNodeBounds(graph);
            return Boolean(
                content &&
                bounds &&
                progress &&
                node &&
                Math.abs(progress.height - panelHeight) < 1 &&
                Math.abs(bounds.height - content.height) < 1 &&
                node.top >= 0 &&
                node.bottom <= content.height &&
                Math.abs(node.offsetX) < 4 &&
                Math.abs(node.offsetY) < 4,
            );
        })
        .toBe(true);
}

test('compact graph fits on first render, resize and tab activation', async ({page, openStory}) => {
    await openStory('modules-queryprogress--compact-resizable');
    await expect(page.locator('.qp-query-graph canvas').first()).toBeVisible();
    // Do not click Fit here: this assertion verifies automatic centering.
    await expectCompactGraphFits(page, 195);
    await page.getByRole('button', {name: 'Height 400 px', exact: true}).click();
    await expectCompactGraphFits(page, 400);
    await page.getByRole('button', {name: 'Height 195 px', exact: true}).click();
    await expectCompactGraphFits(page, 195);
    await page.getByRole('radio', {name: 'Timeline', exact: true}).check();
    await expect(page.locator('.qp-query-graph')).toBeHidden();
    await page.getByRole('radio', {name: 'Graph', exact: true}).check();
    await expectCompactGraphFits(page, 195);
});

test('compact graph preserves manual navigation on resize and Fit restores auto fit', async ({
    page,
    openStory,
}) => {
    await openStory('modules-queryprogress--compact-resizable');
    const graph = page.locator('.qp-query-graph');
    await expect(graph.locator('canvas').first()).toBeVisible();
    await expectCompactGraphFits(page, 195);
    const initial = await completedNodeBounds(graph);
    if (!initial) throw new Error('Completed node is not rendered');
    await graph.getByRole('button', {name: 'Zoom in', exact: true}).click();
    await graph.getByRole('button', {name: 'Zoom in', exact: true}).click();
    await expect
        .poll(async () => (await completedNodeBounds(graph))?.width ?? 0)
        .toBeGreaterThan(initial.width + 5);
    const bounds = await graph.boundingBox();
    if (!bounds) throw new Error('Graph has no bounding box');
    const startX = bounds.x + bounds.width / 2 + 120;
    const startY = bounds.y + bounds.height / 2;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + 40, startY + 10, {steps: 5});
    await page.mouse.up();
    await expect
        .poll(async () => (await completedNodeBounds(graph))?.offsetX ?? 0)
        .toBeGreaterThan(15);
    const manual = await completedNodeBounds(graph);
    if (!manual) throw new Error('Completed node is not rendered after navigation');
    await page.getByRole('button', {name: 'Height 400 px', exact: true}).click();
    await expect
        .poll(async () => {
            const current = await completedNodeBounds(graph);
            const progress = await page.locator('.qp-query-progress').boundingBox();
            const graphBounds = await graph.boundingBox();
            const contentBounds = await page.locator('.qp-query-progress__content').boundingBox();
            return Boolean(
                current &&
                progress?.height === 400 &&
                graphBounds &&
                contentBounds &&
                Math.abs(graphBounds.height - contentBounds.height) < 1 &&
                Math.abs(current.width - manual.width) <= 2 &&
                Math.abs(current.offsetX - manual.offsetX) <= 2 &&
                Math.abs(current.offsetY - manual.offsetY) <= 2,
            );
        })
        .toBe(true);
    await graph.getByRole('button', {name: 'Fit', exact: true}).click();
    await expectCompactGraphFits(page, 400);
    await page.getByRole('button', {name: 'Height 195 px', exact: true}).click();
    await expectCompactGraphFits(page, 195);
    await expect
        .poll(async () =>
            Math.abs(((await completedNodeBounds(graph))?.width ?? 0) - initial.width),
        )
        .toBeLessThanOrEqual(2);
});

for (const state of ['loading', 'empty', 'error'] as const) {
    test(`compact graph ${state} state fits the panel and keeps its content reachable`, async ({
        page,
        openStory,
    }) => {
        await openStory(`modules-queryprogress--compact-${state}`);
        const graph = page.locator('.qp-query-graph');
        const content = page.locator('.qp-query-progress__content');
        const stateContent = graph.locator('.qp-query-graph__state');
        await expect(stateContent).toBeVisible();
        await expect
            .poll(async () => {
                const contentBounds = await content.boundingBox();
                const graphBounds = await graph.boundingBox();
                const stateBounds = await stateContent.boundingBox();
                return Boolean(
                    contentBounds &&
                    graphBounds &&
                    stateBounds &&
                    contentBounds.height < 195 &&
                    Math.abs(graphBounds.height - contentBounds.height) < 1 &&
                    Math.abs(stateBounds.height - contentBounds.height) < 1,
                );
            })
            .toBe(true);
        if (state === 'loading') {
            await expect(graph.locator('.g-loader')).toBeInViewport({ratio: 1});
        } else if (state === 'empty') {
            await expect(graph.getByText('No graph data', {exact: true})).toBeInViewport({
                ratio: 1,
            });
        } else {
            await expect(graph.getByText('Error details start', {exact: true})).toBeInViewport({
                ratio: 1,
            });
            await expect
                .poll(() =>
                    stateContent.evaluate((element) => element.scrollHeight > element.clientHeight),
                )
                .toBe(true);
            const lastLine = graph.getByText('Error details end', {exact: true});
            await lastLine.scrollIntoViewIfNeeded();
            await expect(lastLine).toBeInViewport({ratio: 1});
            await expect
                .poll(() => stateContent.evaluate((element) => element.scrollTop))
                .toBeGreaterThan(0);
        }
    });
}

test('node popup actions keep the standard sections', async ({page, openStory}) => {
    await openStory('modules-queryprogress--node-popup-actions');
    const graph = page.locator('.qp-query-graph');
    await prepareCanvas(page, graph, 'Fit');
    const bounds = await graph.boundingBox();
    if (!bounds) {
        throw new Error('Graph has no bounding box');
    }
    await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    const popup = page.locator('.qp-query-graph__popup');
    const action = popup.getByRole('button', {name: 'Copy ID'});
    await expect(action).toBeInViewport({ratio: 1});
    await expect(popup).toHaveScreenshot();
    await action.focus();
    await expect(action).toBeFocused();
    for (const name of ['Details', 'Jobs', 'Schemas', 'Stages']) {
        await popup.getByRole('radio', {name, exact: true}).check();
        await expect(action).toBeVisible();
    }
});
