import {expect, test} from '../../fixtures';

test('controlled sorting and transpose retain source cells', async ({page, openStory}) => {
    await openStory('modules-queryresults--controlled-sorting-and-transpose');
    const table = page.locator('.data-table__box');
    const rows = table.locator('tbody tr');
    const header = page.locator('.data-table__sticky_head');

    await header.getByText('amount', {exact: true}).click();
    await expect(rows.first()).toContainText('#3');
    await expect(rows.first()).toContainText('9007199254740992');
    await header.getByText('group', {exact: true}).click({modifiers: ['ControlOrMeta']});
    await header.getByText('amount', {exact: true}).click({modifiers: ['ControlOrMeta']});
    await expect(rows.first()).toContainText('#1');

    await page.getByRole('button', {name: 'Transpose', exact: true}).click();
    await expect(rows).toHaveCount(3);
    await expect(header.getByText('#1', {exact: true})).toBeVisible();
    await expect(header.locator('.data-table__sort-icon')).toHaveCount(0);
    await expect
        .poll(async () => {
            const heading = await header.locator('th').last().boundingBox();
            const cell = await rows.first().locator('td').last().boundingBox();
            if (!heading || !cell) return Infinity;
            return Math.abs(heading.x + heading.width - cell.x - cell.width);
        })
        .toBeLessThan(2);
    await page.getByRole('button', {name: 'Preview', exact: true}).click();
    await expect(
        page.getByText('Source row second, field details, input index 1, server index 1', {
            exact: true,
        }),
    ).toBeVisible();

    await page.getByRole('button', {name: 'Load more', exact: true}).click();
    await expect(header.getByText('#4', {exact: true})).toBeVisible();
    await expect(rows).toHaveCount(3);
    await page.getByRole('button', {name: 'Show rows', exact: true}).click();
    await expect(rows).toHaveCount(4);
    await expect(rows.first()).toContainText('#1');
    await expect(rows.nth(1)).toContainText('#4');
});

test('query results', async ({page, openStory}) => {
    await openStory('modules-queryresults--default');
    await expect(page.getByRole('cell', {name: '"95.106.17.32" Copy', exact: true})).toBeVisible();
    await expect(page.getByRole('button', {name: 'Download', exact: true})).toBeVisible();
    await expect(page.locator('#storybook-root')).toHaveScreenshot('results.png');
});

test('results error', async ({page, openStory}) => {
    await openStory('modules-queryresults--error');
    await expect(page.getByText('Failed to load query results', {exact: true})).toBeVisible();
    await expect(page.locator('#storybook-root')).toHaveScreenshot('results-error.png');
});

test('results schema', async ({page, openStory}) => {
    await openStory('modules-queryresults--controlled-view');
    await expect(page.getByText('last_visit_time', {exact: true})).toBeVisible();
    await expect(page.locator('.qp-query-results-schema')).toBeVisible();
    await expect(page.locator('#storybook-root')).toHaveScreenshot('results-schema.png');
});

// Geometry assertions catch sticky containment bugs that jsdom cannot model.
test('results header stays below the toolbar before and after scrolling', async ({
    page,
    openStory,
}) => {
    await openStory('modules-queryresults--results-resize-and-scroll');
    const toolbar = page.locator('.qp-query-results__toolbar');
    const header = page.locator('.data-table__sticky_head');
    const firstRow = page.locator('.data-table__box tbody tr').first();
    await expect(header).toBeVisible();
    const headerBox = await header.boundingBox();
    const rowBox = await firstRow.boundingBox();
    if (!headerBox || !rowBox) throw new Error('Table geometry is unavailable');
    expect(headerBox.y + headerBox.height).toBeLessThanOrEqual(rowBox.y + 1);
    const scrollContainer = page.locator('#storybook-root > div');
    await scrollContainer.evaluate((element) => {
        element.scrollTo({top: 100});
    });
    await expect
        .poll(async () => {
            const toolbarBox = await toolbar.boundingBox();
            const stickyBox = await header.boundingBox();
            if (!toolbarBox || !stickyBox) return Infinity;
            return Math.abs(stickyBox.y - toolbarBox.y - toolbarBox.height);
        })
        .toBeLessThan(1);
});
