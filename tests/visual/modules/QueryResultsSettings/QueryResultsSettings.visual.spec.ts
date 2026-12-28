import {expect, test} from '../../fixtures';

test('formatting controls update the same source rows', async ({page, openStory}) => {
    await openStory('modules-queryresultssettings--precision-and-copy');
    await expect(page.getByText('123,456,789.99', {exact: true})).toBeVisible();
    await page.getByRole('button', {name: 'Result formatting'}).click();
    await expect(page.getByText('Group digits')).toBeVisible();
    const defaultMode = page.getByRole('radio', {name: 'Default'});
    await expect(defaultMode).toBeChecked();
    await expect(page).toHaveScreenshot();
    for (const name of ['Copy formatted values', 'Copy original values', 'Default']) {
        const option = page.getByRole('radio', {name});
        await option.check();
        await expect(option).toBeChecked();
    }
    await page.getByText('Group digits').click();
    await expect(page.getByText('123456789.99', {exact: true})).toBeVisible();
});
