import {expect, test} from '../../fixtures';

test('custom controls', async ({page, openStory}) => {
    await openStory('modules-queryeditortoolbar--custom-controls');
    const toolbar = page.locator('#storybook-root');
    await expect(toolbar.getByRole('button', {name: 'Export'})).toBeVisible();
    await expect(toolbar).toHaveScreenshot();
});
