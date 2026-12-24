import {expect, test} from '../../fixtures';

test('history durations', async ({page, openStory}) => {
    await openStory('modules-querieshistory--narrow-duration');
    await expect(page.getByText('Five-minute query', {exact: true})).toBeVisible();
    await expect(page.getByText('Twenty-seven-hour query', {exact: true})).toBeVisible();
    await expect(page.locator('#storybook-root')).toHaveScreenshot('history.png');
});

test('completed failed and running queries', async ({page, openStory}) => {
    await openStory('modules-querieshistory--default');
    await expect(page.locator('.qp-history-row_completed')).toContainText('Query 1');
    await expect(page.locator('.qp-history-row_failed')).toContainText('Query 2');
    await expect(page.locator('.qp-history-row_running')).toContainText('Query 3');
    await expect(page.locator('#storybook-root')).toHaveScreenshot('statuses.png');
});

test('row actions overlay the full title width until editing starts', async ({page, openStory}) => {
    await openStory('modules-querieshistory--narrow');
    const row = page.locator('a[href="/queries/1"]');
    const title = row.locator('.qp-history-row__title');
    const more = row.getByRole('button', {name: 'More actions'});
    await expect(title).toBeVisible();
    await expect(more).toHaveCount(0);
    const initialPosition = await title.boundingBox();
    const headerEnd = await row
        .locator('.qp-history-row__header')
        .evaluate((element) => element.getBoundingClientRect().right);
    expect(await title.evaluate((element) => element.getBoundingClientRect().right)).toBe(
        headerEnd,
    );

    await row.hover();
    await expect(more).toBeVisible();
    expect(await title.boundingBox()).toEqual(initialPosition);
    await more.click();
    await page.getByText('Edit', {exact: true}).click();
    const editingRow = page.locator('.qp-history-row').filter({has: page.getByRole('textbox')});
    const editor = editingRow.getByRole('textbox');
    await expect(editor).toHaveValue('Query 1');
    await expect(editor).toBeFocused();
    await editor.hover();
    const actions = editingRow.getByRole('button', {name: 'More actions'});
    const actionsStart = await actions.evaluate((element) => element.getBoundingClientRect().left);
    expect(
        await editor.evaluate((element) => element.getBoundingClientRect().right),
    ).toBeLessThanOrEqual(actionsStart);
});

test('ordinary title search', async ({page, openStory}) => {
    await openStory('modules-querieshistory--default');
    await page.getByRole('textbox').fill('Query 2');
    await expect(page.getByText('Query 2', {exact: true})).toBeVisible();
    await expect(page.getByText('Query 1', {exact: true})).toHaveCount(0);
    await expect(page.locator('.qp-search-row-layout')).toHaveCount(0);
    await expect(page.locator('#storybook-root')).toHaveScreenshot('title-search.png');
});

test('full text search finds query content', async ({page, openStory}) => {
    await openStory('modules-querieshistory--default');
    await page.getByRole('textbox').fill('test_session');
    await expect(page.getByText('Nothing found', {exact: true})).toBeVisible();
    await page.getByRole('button', {name: 'Search in query text'}).click();
    await expect(page.getByRole('button', {name: 'Search in query text'})).toHaveAttribute(
        'aria-pressed',
        'true',
    );
    await expect(page.locator('.qp-history-row')).toHaveCount(0);
    await expect(page.locator('a[href="/queries/1"]')).toBeVisible();
    await expect(page.locator('.qp-search-row-layout').first()).toBeVisible();
    await expect(page.locator('.monaco-editor .view-lines').first()).toContainText('SELECT');
    await expect(page.locator('.monaco-editor .view-lines').first()).toContainText('test_session');
    await expect(page.locator('#storybook-root')).toHaveScreenshot('fulltext-search.png');
});

test('narrow full text search keeps the start time visible with actions', async ({
    page,
    openStory,
}) => {
    await openStory('modules-querieshistory--narrow');
    await page.getByRole('textbox').fill('test_session');
    await page.getByRole('button', {name: 'Search in query text'}).click();

    const row = page.locator('a[href="/queries/1"]');
    const startTime = row.getByText('01.11.2026, 11:58', {exact: true});
    await expect(startTime).toBeInViewport({ratio: 1});
    const duration = row.locator('.qp-query-duration');
    await expect(duration).toBeInViewport({ratio: 1});
    const durationEnd = await duration.evaluate((element) => element.getBoundingClientRect().right);
    const initialPosition = await startTime.boundingBox();
    expect(initialPosition?.x).toBe(durationEnd + 8);

    // Capture the row padding, metadata and gap without measuring the lazy Monaco preview.
    const clip = await row.evaluate((element) => {
        const {x, y, width} = element.getBoundingClientRect();
        return {x, y, width, height: 32};
    });
    await expect(page).toHaveScreenshot({clip});

    await startTime.hover();
    const more = row.getByRole('button', {name: 'More actions'});
    await expect(more).toBeVisible();
    await expect(startTime).toBeInViewport({ratio: 1});
    expect(await startTime.boundingBox()).toEqual(initialPosition);
    await expect(page).toHaveScreenshot({clip});
    await more.click();
    await expect(page.getByText('Edit', {exact: true})).toBeVisible();
});

test('empty history', async ({page, openStory}) => {
    await openStory('modules-querieshistory--empty');
    await expect(page.getByText('No queries', {exact: true})).toBeVisible();
    await expect(page.locator('#storybook-root')).toHaveScreenshot('empty.png');
});

test('horizontal scroll keeps row actions visible and usable', async ({page, openStory}) => {
    await openStory('modules-querieshistory--horizontal-scroll');
    const history = page.locator('.qp-query-history');
    const viewport = history.getByRole('list').locator('..');
    await viewport.evaluate((element) => {
        element.scrollTo({top: element.scrollHeight});
    });
    // react-window refines its estimated total height as the last items mount.
    const lastTitle = history.getByText(/^Query 100 –/);
    await lastTitle.scrollIntoViewIfNeeded();
    await expect(lastTitle).toBeInViewport();
    await expect(history.getByText(/^Query 1 –/)).toHaveCount(0);
    await viewport.evaluate((element) => {
        element.scrollTo({top: 0});
    });

    const first = history.getByRole('listitem').filter({hasText: /^Query 1 –/});
    await first.hover({position: {x: 50, y: 12}});
    const more = first.getByRole('button', {name: 'More actions'});
    await expect(first.getByTitle(/Daily aggregate of completed transactions/)).toBeVisible();
    await expect(more).toBeInViewport({ratio: 1});
    const initialX = await more.evaluate((button) => button.getBoundingClientRect().x);
    await viewport.evaluate((element) => {
        element.scrollTo({left: 80});
    });
    await expect(viewport).toHaveJSProperty('scrollLeft', 80);
    await expect(more).toBeInViewport({ratio: 1});
    expect(await more.evaluate((button) => button.getBoundingClientRect().x)).toBe(initialX);
    await more.click();
    await expect(page.getByText('Duplicate', {exact: true})).toBeVisible();
    await expect(page.locator('#storybook-root')).toHaveScreenshot();
});

for (const search of [false, true]) {
    test(`comparison pair in ${search ? 'full text search' : 'history'}`, async ({
        page,
        openStory,
    }) => {
        await openStory('modules-querieshistory--default');
        if (search) {
            await page.getByRole('textbox').fill('test_session');
            await page.getByRole('button', {name: 'Search in query text'}).click();
            await expect(page.locator('.monaco-editor .view-lines').first()).toContainText(
                'SELECT',
            );
        }

        const first = page.locator('a[href="/queries/1"]');
        await first.hover();
        await first.getByRole('button', {name: 'More actions'}).click();
        await page.getByText('Compare with baseline', {exact: true}).click();
        const compare = page.getByRole('button', {name: 'Compare queries'});
        await expect(compare).toBeDisabled();
        await expect(
            page.getByRole('checkbox', {name: 'Query 1 pinned on the right'}),
        ).toBeChecked();
        await page.getByRole('checkbox', {name: 'Select Query 2 for comparison'}).click();
        await expect(compare).toBeEnabled();
        await page.mouse.move(0, 0);
        await expect(page.locator('#storybook-root')).toHaveScreenshot();
        await compare.press('Enter');
        await expect(first).toBeVisible();
        await expect(compare).toHaveCount(0);

        await first.hover();
        await first.getByRole('button', {name: 'More actions'}).click();
        await page.getByText('Choose as a baseline for comparison', {exact: true}).click();
        await expect(
            page.getByRole('checkbox', {name: 'Query 1 pinned on the left'}),
        ).toBeChecked();
        await page.getByRole('button', {name: 'Reset selection'}).press('Space');
        await expect(first).toBeVisible();
    });
}
