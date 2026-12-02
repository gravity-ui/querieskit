import {expect, test} from '../../fixtures';

test('file list', async ({page, openStory}) => {
    await openStory('modules-queriesvcs--default');
    await expect(page.getByText('README.md', {exact: true})).toBeVisible();
    await expect(page.locator('#storybook-root')).toHaveScreenshot('file-list.png');
});

test('repository selector', async ({page, openStory}) => {
    await openStory('modules-queriesvcs--multiple-repositories');
    await expect(page.getByText('Analytics', {exact: true})).toBeVisible();
    await expect(page.getByText('README.md', {exact: true})).toBeVisible();
    await expect(page.locator('#storybook-root')).toHaveScreenshot('repository-selector.png');
});

test('empty repositories', async ({page, openStory}) => {
    await openStory('modules-queriesvcs--repository-states');
    await expect(page.getByText('No repositories', {exact: true})).toBeVisible();
    await expect(page.getByText('README.md', {exact: true})).toHaveCount(0);
    await expect(page.locator('#storybook-root')).toHaveScreenshot('empty-repositories.png');
});

for (const story of ['provider-hint', 'provider-hint-loading']) {
    test(story, async ({page, openStory}) => {
        await openStory(`modules-queriesvcs--${story}`);
        const help = page.getByRole('button', {name: 'VCS help', exact: true});
        await expect(help).toBeEnabled();
        const provider = page.getByRole('combobox', {name: 'VCS', exact: true});
        if (story === 'provider-hint-loading') await expect(provider).toBeDisabled();
        else await expect(provider).toBeEnabled();
        await expect(page.locator('#storybook-root')).toHaveScreenshot(`${story}.png`);
        await help.focus();
        await expect(page.getByText('You can add VCS tokens in Settings → VCS.')).toBeVisible();
        await expect(page.getByRole('combobox', {name: 'VCS', exact: true})).toHaveAttribute(
            'aria-expanded',
            'false',
        );
    });
}
