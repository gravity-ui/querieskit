import {expect, test} from '../../fixtures';

test('sidebar and workspace', async ({page, openStory}) => {
    await openStory('modules-querypagelayout--single-workspace');
    await expect(page.getByRole('textbox', {name: 'Find a query', exact: true})).toBeVisible();
    await expect(page.getByRole('textbox', {name: 'Query text', exact: true})).toBeVisible();
    await expect(page.locator('#storybook-root')).toHaveScreenshot('sidebar-and-workspace.png');
});

test('custom header', async ({page, openStory}) => {
    await openStory('modules-querypagelayout--custom-header');
    await expect(page.getByText('Single workspace', {exact: true})).toBeVisible();
    await expect(page.locator('#storybook-root')).toHaveScreenshot('custom-header.png');
});

test('split workspaces retain the sidebar when opened and closed', async ({page, openStory}) => {
    await openStory('modules-querypagelayout--controlled');
    const sidebarSearch = page.getByRole('textbox', {name: 'Find a query', exact: true});
    const editors = page.getByRole('textbox', {name: 'Query text', exact: true});
    await expect(sidebarSearch).toBeVisible();
    await expect(editors).toHaveCount(1);

    await page.getByRole('button', {name: 'Toggle split externally', exact: true}).click();
    await expect(sidebarSearch).toBeVisible();
    await expect(editors).toHaveCount(2);
    await expect(
        page.getByRole('separator', {name: 'Resize workspaces', exact: true}),
    ).toBeVisible();
    await expect(
        page.getByRole('button', {name: 'Close split workspace', exact: true}),
    ).toBeVisible();
    await expect(page.locator('#storybook-root')).toHaveScreenshot('split-workspaces.png');

    await page.getByRole('button', {name: 'Close split workspace', exact: true}).click();
    await expect(sidebarSearch).toBeVisible();
    await expect(editors).toHaveCount(1);
    await expect(
        page.getByRole('separator', {name: 'Resize workspaces', exact: true}),
    ).toBeHidden();
    await expect(page.getByRole('button', {name: 'Split workspace', exact: true})).toBeVisible();
});
