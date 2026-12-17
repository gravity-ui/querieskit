import {expect, test} from '../../fixtures';

test('auto labels follow the sidebar width independently of the viewport', async ({
    page,
    openStory,
}) => {
    await openStory('widgets-queriessidebar--responsive-labels');
    const sidebar = page.locator('.qp-queries-sidebar');
    const tab = sidebar.getByRole('tab').first();
    const label = tab.locator('.qp-queries-sidebar__tab-label');

    await expect(label).toBeVisible();
    const title = await label.innerText();
    await sidebar.evaluate((element) => element.style.setProperty('width', '479px'));
    await expect(label).toBeHidden();
    await expect(tab).toHaveAccessibleName(title);
    await sidebar.evaluate((element) => element.style.setProperty('width', '480px'));
    await expect(label).toBeVisible();
    await expect(tab).toHaveAccessibleName(title);
});

test('custom sidebar breakpoint includes the exact width', async ({page, openStory}) => {
    await openStory('widgets-queriessidebar--custom-breakpoint');
    const sidebar = page.locator('.qp-queries-sidebar');
    const tab = sidebar.getByRole('tab').first();
    const label = tab.locator('.qp-queries-sidebar__tab-label');
    await expect(label).toBeVisible();
    const title = await label.innerText();
    await expect(sidebar.getByRole('tablist')).toHaveScreenshot();
    await sidebar.evaluate((element) => element.style.setProperty('width', '359px'));
    await expect(label).toBeHidden();
    await expect(tab).toHaveAccessibleName(title);
    await sidebar.evaluate((element) => element.style.setProperty('width', '360px'));
    await expect(label).toBeVisible();
});
