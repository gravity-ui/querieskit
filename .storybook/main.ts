import {fileURLToPath} from 'node:url';
import type {StorybookConfig} from '@storybook/react-vite';
import svgr from 'vite-plugin-svgr';

const config: StorybookConfig = {
    stories: ['../src/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
    addons: ['@storybook/addon-essentials'],
    framework: {
        name: '@storybook/react-vite',
        options: {},
    },
    async viteFinal(viteConfig) {
        const {mergeConfig} = await import('vite');

        return mergeConfig(viteConfig, {
            resolve: {
                alias: {
                    '@gravity-ui/querieskit/modules/QueryEditorToolbar': fileURLToPath(
                        new URL('../src/modules/QueryEditorToolbar/index.ts', import.meta.url),
                    ),
                },
            },
            optimizeDeps: {
                include: [
                    // Pre-bundle React JSX entries so Vite does not serve the raw CJS files.
                    'react/jsx-runtime',
                    'react/jsx-dev-runtime',
                ],
            },
            plugins: [
                svgr({
                    include: /@gravity-ui\/icons\/.*\.svg(?:\?.*)?$/,
                }),
            ],
        });
    },
};

export default config;
