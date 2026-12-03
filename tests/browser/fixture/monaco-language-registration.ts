import * as monaco from 'monaco-editor/editor/editor.api';
import {conf, language} from '../../../src/components/MonacoEditor/monaco-yql-languages/yql/yql';

type Scenario = 'pending' | 'loaded' | 'synchronous' | 'inactive' | 'standalone';

const languageId = 'yql';
const query = 'SELECT SUM(x) AS total FROM t';
let resolveApplicationLanguage: (() => void) | undefined;
let queriesKitLoaderCalls = 0;

const activate = () => monaco.editor.createModel(query, languageId);

window.languageRegistrationTest = {
    setup(scenario: Scenario) {
        if (scenario === 'standalone') return;

        monaco.languages.register({id: languageId});
        const applicationLanguage = new Promise<typeof language>((resolve) => {
            resolveApplicationLanguage = () => resolve(language);
        });
        monaco.languages.setMonarchTokensProvider(
            languageId,
            scenario === 'synchronous' ? language : applicationLanguage,
        );

        if (scenario !== 'inactive') activate();
        if (scenario === 'loaded') resolveApplicationLanguage?.();
    },
    async registerQueriesKit() {
        const {registerLanguage} =
            await import('../../../src/components/MonacoEditor/monaco-yql-languages/_.contribution');
        registerLanguage({
            id: languageId,
            loader: async () => {
                queriesKitLoaderCalls += 1;
                return {conf, language};
            },
        });
    },
    activate() {
        activate();
    },
    resolveApplicationLanguage() {
        resolveApplicationLanguage?.();
    },
    snapshot() {
        const tokens = monaco.editor.tokenize(query, languageId)[0];
        return {
            queriesKitLoaderCalls,
            tokens: ['SELECT', 'SUM', 'AS', 'FROM'].map((word) => ({
                word,
                type: tokens.find((token) => token.offset === query.indexOf(word))?.type ?? '',
            })),
        };
    },
};

declare global {
    interface Window {
        languageRegistrationTest: {
            setup(scenario: Scenario): void;
            registerQueriesKit(): Promise<void>;
            activate(): void;
            resolveApplicationLanguage(): void;
            snapshot(): {
                queriesKitLoaderCalls: number;
                tokens: {word: string; type: string}[];
            };
        };
    }
}
