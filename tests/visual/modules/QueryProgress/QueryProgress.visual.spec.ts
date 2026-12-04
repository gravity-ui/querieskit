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

    await openNode();
    await expect
        .poll(async () => {
            const popupBounds = await popup.boundingBox();
            const graphBounds = await graph.boundingBox();
            return Boolean(popupBounds && graphBounds && popupBounds.y < graphBounds.y);
        })
        .toBe(true);
    // This control is outside the graph: a bounding box alone cannot detect clipping.
    await popup.getByRole('radio', {name: 'Stages', exact: true}).check();
    await expect(popup.getByText('stages content', {exact: true})).toBeVisible();
    await expectInsideViewport(page, popup);
    await expect(popup.locator('..')).toHaveAttribute('data-floating-ui-placement', /^bottom/);
    await popup.getByRole('radio', {name: 'Details', exact: true}).check();
    await expect(popup.getByText('details content', {exact: true})).toBeVisible();
    await expectInsideViewport(page, popup);
    await expect(popup.locator('..')).toHaveAttribute('data-floating-ui-placement', /^top/);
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
