import {expect, test} from '../../fixtures';

test('custom controls', async ({page, openStory}) => {
    await openStory('modules-queryeditortoolbar--custom-controls');
    const toolbar = page.locator('#storybook-root');
    await expect(toolbar.getByRole('button', {name: 'Export'})).toBeVisible();
    await expect(toolbar).toHaveScreenshot();
});

test('responsive toolbar', async ({page, openStory}) => {
    await openStory('modules-queryeditortoolbar--responsive');
    const toolbar = page.locator('#storybook-root');
    const run = toolbar.getByRole('button', {name: 'Run'});
    const more = toolbar.getByRole('button', {name: 'More actions'});
    const validate = toolbar.getByRole('button', {name: 'Validate'});

    await toolbar.evaluate((root) => (root.style.width = '1200px'));
    await expect(validate).toBeVisible();
    await expect(more).toBeHidden();
    await expect(toolbar).toHaveScreenshot();

    await toolbar.evaluate((root) => (root.style.width = '1080px'));
    await expect(validate).toBeHidden();
    await expect(run).toHaveText('Run');
    await expect(toolbar).toHaveScreenshot();

    await toolbar.evaluate((root) => (root.style.width = '560px'));
    await expect(run).toHaveText('');
    await expect(toolbar.getByText('Production')).toBeVisible();
    await expect(toolbar).toHaveScreenshot();

    await toolbar.evaluate((root) => (root.style.width = '320px'));
    await expect(toolbar.getByText('Production')).toBeHidden();
    await expect(toolbar).toHaveScreenshot();

    await more.press('Enter');
    await expect(page.getByText('Save as', {exact: true})).toBeVisible();
    await page.getByText('Selectors', {exact: true}).click();
    await expect(page.getByRole('dialog', {name: 'Selectors'})).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', {name: 'Selectors'})).toBeHidden();
});
