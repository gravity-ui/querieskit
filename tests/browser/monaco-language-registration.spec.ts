import {expect, test} from '@playwright/test';
import type {} from './fixture/monaco-language-registration';

const expectedTokens = [
    {word: 'SELECT', type: 'keyword.yql'},
    {word: 'SUM', type: 'constant.other.color.yql'},
    {word: 'AS', type: 'keyword.yql'},
    {word: 'FROM', type: 'keyword.yql'},
];

test.beforeEach(async ({page}) => {
    await page.goto('/monaco-language-registration.html');
    await expect
        .poll(() => page.evaluate(() => Boolean(window.languageRegistrationTest)))
        .toBe(true);
});

for (const scenario of ['pending', 'loaded', 'synchronous', 'inactive'] as const) {
    test(`preserves the application's ${scenario} YQL tokenizer`, async ({page}) => {
        await page.evaluate((value) => window.languageRegistrationTest.setup(value), scenario);

        if (scenario === 'loaded' || scenario === 'synchronous') {
            await expect
                .poll(() => page.evaluate(() => window.languageRegistrationTest.snapshot().tokens))
                .toEqual(expectedTokens);
        }

        await page.evaluate(() => window.languageRegistrationTest.registerQueriesKit());
        await page.evaluate(() => {
            window.languageRegistrationTest.activate();
            window.languageRegistrationTest.resolveApplicationLanguage();
        });

        await expect
            .poll(() => page.evaluate(() => window.languageRegistrationTest.snapshot()))
            .toEqual({queriesKitLoaderCalls: 0, tokens: expectedTokens});
    });
}

test('loads the QueriesKit YQL tokenizer when the application has not registered the language', async ({
    page,
}) => {
    await page.evaluate(async () => {
        window.languageRegistrationTest.setup('standalone');
        await window.languageRegistrationTest.registerQueriesKit();
        window.languageRegistrationTest.activate();
    });

    await expect
        .poll(() => page.evaluate(() => window.languageRegistrationTest.snapshot()))
        .toEqual({queriesKitLoaderCalls: 1, tokens: expectedTokens});
});
