import {expect, test} from '../../fixtures';

test('CellChart previews and keyboard expansion', async ({page, openStory}) => {
    await openStory('components-cellchart--presentation-modes');
    const previews = page.getByRole('button', {name: 'Open chart Daily visitors'});
    await expect(previews.locator('svg')).toHaveCount(3);
    await expect(page.locator('#storybook-root')).toHaveScreenshot();
    // Chart measures the dialog after it opens using a Date.now-based debounce.
    await page.clock.setSystemTime(new Date('2026-11-01T12:00:00Z'));
    await previews.first().press('Enter');
    const dialog = page.getByRole('dialog', {name: 'Daily visitors'});
    await expect(dialog.getByText('This week').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
});

test('CellChart unequal intervals', async ({page, openStory}) => {
    await openStory('components-cellchart--unequal-intervals');
    await page.getByRole('button', {name: /Open chart Response time/}).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('img', {name: 'Search [0, 10) · 53'})).toBeVisible();
    await expect(dialog).toHaveScreenshot();
});

test('CellChart loads visible rows after scrolling, sorting and transposing', async ({
    page,
    openStory,
}) => {
    test.slow();
    await openStory('components-cellchart--thousand-rows');
    const first = page.getByRole('button', {name: 'Open chart worker-0001'});
    const last = page.getByRole('button', {name: 'Open chart worker-1000'});
    await expect(first.locator('svg')).toBeVisible();
    await expect(last.locator('svg')).toHaveCount(0);
    await last.scrollIntoViewIfNeeded();
    await expect(last.locator('svg')).toBeVisible();
    await expect(first.locator('svg')).toHaveCount(0);
    const host = page.getByText('Host', {exact: true}).first();
    await host.click();
    await host.click();
    await page.getByRole('button', {name: 'Transpose'}).click();
    await expect(last.locator('svg')).toBeVisible();
    await expect(first.locator('svg')).toHaveCount(0);
});
