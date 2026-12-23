import {expect, test} from '../../fixtures';
for (const story of ['default', 'comparison', 'overflow']) {
    test(story, async ({page, openStory}) => {
        await openStory(`modules-querytabs--${story}`);
        await expect(page.getByRole('tab').first()).toBeVisible();
        await expect(page.getByRole('tablist')).toBeVisible();
        await expect(page.locator('#storybook-root')).toHaveScreenshot(`${story}.png`);
    });
}

test('permanent editor with a closable comparison', async ({page, openStory}) => {
    await openStory('modules-querytabs--permanent-editor');
    await expect(page.getByRole('tab', {name: 'Current query', exact: true})).toBeVisible();
    await expect(page.getByRole('button', {name: /Close/})).toHaveCount(1);
    await expect(page.locator('#storybook-root')).toHaveScreenshot();
});
