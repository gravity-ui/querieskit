import {expect, test} from '../../fixtures';

test('embedded results own their padding', async ({page, openStory}) => {
    await openStory('widgets-queryexecutionpanel--embedded-results');
    const content = page.getByRole('tabpanel');
    await expect(content).toHaveCSS('padding', '0px');
    await expect(content.getByRole('cell', {name: /Query result/})).toBeVisible();
    await expect(content.locator('.qp-query-results__toolbar')).toHaveCSS('padding-left', '16px');
    await expect(content.locator('.qp-query-results')).toHaveScreenshot();
    await page.getByRole('tab', {name: 'Notes'}).click();
    await expect(content).toHaveCSS('padding-left', '24px');
});
