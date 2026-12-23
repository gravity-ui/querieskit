// @vitest-environment jsdom

import React, {act} from 'react';
import {type Root, createRoot} from 'react-dom/client';
import {ThemeProvider} from '@gravity-ui/uikit';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {setLang} from '../../src/i18n';
import {HistoryComparisonActions} from '../../src/modules/HistoryComparisonActions';

describe('HistoryComparisonActions', () => {
    let container: HTMLDivElement;
    let root: Root;

    beforeEach(() => {
        globalThis.IS_REACT_ACT_ENVIRONMENT = true;
        container = document.createElement('div');
        document.body.append(container);
        root = createRoot(container);
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        setLang('en');
    });

    function render(comparedRowIds: string[]) {
        const comparison = {
            enabled: true,
            comparedRowIds,
            onCancel: vi.fn(),
            onCompare: vi.fn(),
            onChange: vi.fn(),
        };

        act(() => {
            root.render(
                <ThemeProvider>
                    <HistoryComparisonActions comparison={comparison} />
                </ThemeProvider>,
            );
        });

        return comparison;
    }

    function button(label: string) {
        const element = container.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
        if (!element) {
            throw new Error(`Button not found: ${label}`);
        }

        return element;
    }

    it('allows resetting an incomplete selection and disables comparison', () => {
        const {onCancel, onCompare} = render(['baseline']);

        expect(button('Compare queries').disabled).toBe(true);
        act(() => button('Compare queries').click());
        expect(onCompare).not.toHaveBeenCalled();
        act(() => button('Reset selection').click());
        expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it.each(['Reset selection', 'Compare queries'])(
        'shows the %s tooltip on keyboard focus',
        async (label) => {
            render(['baseline', 'candidate']);
            const action = button(label);

            await act(async () => action.focus());

            expect(document.activeElement).toBe(action);
            expect(document.body.textContent).toContain(label);
        },
    );

    it('enables comparison for a pair and localizes the accessible names', () => {
        setLang('ru');
        const {onCompare, onCancel} = render(['baseline', 'candidate']);

        expect(button('Сбросить выбор').disabled).toBe(false);
        act(() => button('Сравнить запросы').click());
        expect(onCompare).toHaveBeenCalledTimes(1);
        expect(onCancel).not.toHaveBeenCalled();
    });
});
