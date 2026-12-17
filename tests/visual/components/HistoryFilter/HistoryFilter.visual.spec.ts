import {expect, test} from '../../fixtures';

test('HistoryFilter default', async ({page, openStory}) => {
    await openStory('components-historyfilter--default');
    await page.locator('#storybook-root').getByRole('button').click();
    await expect(page.getByRole('button', {name: 'Apply', exact: true})).toBeVisible();
    await expect(page.locator('.qp-history-filter')).toHaveScreenshot('default.png');
});

test('HistoryFilter controlled', async ({page, openStory}) => {
    await openStory('components-historyfilter--controlled');
    await page.locator('#storybook-root').getByRole('button').click();
    await expect(page.getByRole('button', {name: 'Apply', exact: true})).toBeVisible();
    await expect(page.locator('.qp-history-filter')).toHaveScreenshot('controlled.png');
});

test('HistoryFilter changed', async ({page, openStory}) => {
    await openStory('components-historyfilter--changed');
    await expect(page.locator('#storybook-root').getByRole('button')).toBeVisible();
    await expect(page.locator('#storybook-root')).toHaveScreenshot('changed.png');
});

test('HistoryFilter typed choices and popup spacing', async ({page, openStory}) => {
    await openStory('components-historyfilter--typed-choices');
    await page.locator('#storybook-root').getByRole('button').click();
    const popup = page.locator('.qp-history-filter-story');
    await expect(popup).toHaveCSS('width', '360px');
    await expect(popup).toHaveScreenshot();
    const all = popup.getByRole('checkbox', {name: 'All', exact: true});
    await all.press('Space');
    await expect(all).toBeChecked();
    await popup.getByRole('button', {name: 'Reset'}).click();
    await expect(all).toBeChecked({indeterminate: true});
});
