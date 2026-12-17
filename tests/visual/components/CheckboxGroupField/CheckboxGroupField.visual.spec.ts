import {expect, test} from '../../fixtures';

test('checkbox group select all and clear with keyboard', async ({page, openStory}) => {
    await openStory('components-checkboxgroupfield--select-all');
    const group = page.getByRole('group', {name: 'Status'});
    const all = group.getByRole('checkbox', {name: 'All', exact: true});
    await expect(all).toBeChecked({indeterminate: true});
    await expect(group).toHaveScreenshot();
    await all.press('Space');
    await expect(group.getByRole('checkbox', {checked: true})).toHaveCount(4);
    await all.press('Space');
    await expect(group.getByRole('checkbox', {checked: true})).toHaveCount(0);
});
