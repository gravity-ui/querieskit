// @vitest-environment jsdom
import React, {act, useState} from 'react';
import {type Root, createRoot} from 'react-dom/client';
import {ThemeProvider, configure} from '@gravity-ui/uikit';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {QueryPageLayout, type QueryPageLayoutProps} from '../../src/modules/QueryPageLayout';

function Counter({name}: {name: string}) {
    const [count, setCount] = useState(0);
    return (
        <button data-counter={name} onClick={() => setCount(count + 1)}>
            {name}: {count}
        </button>
    );
}

describe('QueryPageLayout', () => {
    let container: HTMLDivElement;
    let root: Root;
    let viewportWidth: number;
    let resize: () => void;

    function render(props: Partial<QueryPageLayoutProps> = {}) {
        act(() =>
            root.render(
                <ThemeProvider>
                    <QueryPageLayout sidebar={<Counter name="sidebar" />} {...props}>
                        {props.children ?? <Counter name="workspace" />}
                    </QueryPageLayout>
                </ThemeProvider>,
            ),
        );
    }
    function button(label: string) {
        const node = container.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`);
        expect(node, label).not.toBeNull();
        return node!;
    }
    function click(label: string) {
        act(() => button(label).click());
    }
    function sidebar() {
        return container.querySelector<HTMLElement>('.qp-query-page-layout__sidebar')!;
    }
    function separator() {
        return container.querySelector<HTMLElement>(
            '[role="separator"][aria-label="Resize sidebar"]',
        )!;
    }
    function key(keyName: string, shiftKey = false) {
        act(() =>
            separator().dispatchEvent(
                new KeyboardEvent('keydown', {
                    key: keyName,
                    shiftKey,
                    bubbles: true,
                    cancelable: true,
                }),
            ),
        );
    }

    beforeEach(() => {
        viewportWidth = 1000;
        vi.stubGlobal(
            'ResizeObserver',
            class {
                constructor(callback: () => void) {
                    resize = callback;
                }
                public observe() {}
                public disconnect() {}
            },
        );
        globalThis.IS_REACT_ACT_ENVIRONMENT = true;
        configure({lang: 'en'});
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => ({
                matches: false,
                addEventListener: vi.fn(),
                removeEventListener: vi.fn(),
            })),
        );
        vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (
            this: HTMLElement,
        ) {
            return this.classList.contains('qp-query-page-layout') ? viewportWidth : 0;
        });
        container = document.createElement('div');
        document.body.append(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('keeps the sidebar visible and offers no split without secondary content', () => {
        render({split: true});
        expect(sidebar().hidden).toBe(false);
        expect(container.querySelector('[aria-label="Split workspace"]')).toBeNull();
        expect(container.querySelector('[aria-label="Close split workspace"]')).toBeNull();
        expect(separator().getAttribute('aria-valuenow')).toBe('300');
    });

    it('retains both workspace drafts and sidebar state across split toggles', () => {
        const onSplitChange = vi.fn();
        render({secondary: <Counter name="secondary" />, onSplitChange});
        const counters = Array.from(
            container.querySelectorAll<HTMLButtonElement>('[data-counter]'),
        );
        act(() => counters.forEach((counter) => counter.click()));
        click('Split workspace');
        const second = container.querySelector<HTMLElement>(
            '.qp-query-page-layout__workspace_secondary',
        )!;
        expect(second.hidden).toBe(false);
        expect(second.contains(button('Close split workspace'))).toBe(true);
        expect(document.activeElement).toBe(button('Close split workspace'));
        click('Close split workspace');
        expect(second.hidden).toBe(true);
        expect(document.activeElement).toBe(button('Split workspace'));
        click('Split workspace');
        for (const counter of counters) {
            expect(container.contains(counter)).toBe(true);
            expect(counter.textContent).toContain(': 1');
        }
        expect(sidebar().hidden).toBe(false);
        expect(onSplitChange.mock.calls).toEqual([[true], [false], [true]]);
    });

    it('resizes sidebar within the limits of visible workspaces', () => {
        render({secondary: 'Secondary'});
        key('End');
        expect(separator().getAttribute('aria-valuenow')).toBe('674');
        click('Split workspace');
        expect(separator().getAttribute('aria-valuenow')).toBe('348');
        click('Close split workspace');
        expect(separator().getAttribute('aria-valuenow')).toBe('674');
    });

    it('proposes controlled split, sidebar and ratio changes without changing props', () => {
        const onSplitChange = vi.fn();
        const onSidebarWidthChange = vi.fn();
        const onSplitRatioChange = vi.fn();
        const props = {
            secondary: 'Secondary',
            sidebarWidth: 300,
            split: false,
            splitRatio: 0.5,
            onSplitChange,
            onSidebarWidthChange,
            onSplitRatioChange,
        };
        render(props);
        click('Split workspace');
        expect(onSplitChange).toHaveBeenCalledExactlyOnceWith(true);
        expect(button('Split workspace')).toBeDefined();
        key('ArrowRight');
        expect(onSidebarWidthChange).toHaveBeenCalledExactlyOnceWith(316);
        expect(separator().getAttribute('aria-valuenow')).toBe('300');
        render({...props, split: true});
        const splitHandle = button('Resize workspaces');
        act(() =>
            splitHandle.dispatchEvent(
                new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}),
            ),
        );
        expect(onSplitRatioChange).toHaveBeenCalledExactlyOnceWith(360 / 688);
        expect(splitHandle.getAttribute('aria-valuenow')).toBe('344');
        render({...props, split: true, splitRatio: 360 / 688});
        expect(splitHandle.getAttribute('aria-valuenow')).toBe('360');
    });

    it('does not steal focus after a deferred controlled split request', () => {
        const onSplitChange = vi.fn();
        const props = {secondary: 'Secondary', split: false, onSplitChange};
        render(props);
        act(() => button('Split workspace').focus());
        click('Split workspace');
        expect(onSplitChange).toHaveBeenCalledExactlyOnceWith(true);
        const workspace = container.querySelector<HTMLButtonElement>('[data-counter="workspace"]')!;
        act(() => workspace.focus());
        render({...props, split: true});
        expect(document.activeElement).toBe(workspace);
    });

    it('initializes uncontrolled split and ratio once and clamps effective sizes', () => {
        const onSplitRatioChange = vi.fn();
        render({
            secondary: 'Secondary',
            defaultSplit: true,
            defaultSplitRatio: 0.9,
            onSplitRatioChange,
        });
        expect(button('Resize workspaces').getAttribute('aria-valuenow')).toBe('368');
        expect(onSplitRatioChange).not.toHaveBeenCalled();
        render({secondary: 'Secondary', defaultSplit: false, defaultSplitRatio: 0.5});
        expect(button('Close split workspace')).toBeDefined();
        expect(button('Resize workspaces').getAttribute('aria-valuenow')).toBe('368');
    });

    it('preserves the preferred ratio across narrow and wide containers without callbacks', () => {
        const onSplitRatioChange = vi.fn();
        render({
            secondary: 'Secondary',
            defaultSplit: true,
            defaultSplitRatio: 0.6,
            onSplitRatioChange,
        });
        expect(button('Resize workspaces').getAttribute('aria-valuenow')).toBe('368');
        act(() => {
            viewportWidth = 1400;
            resize();
        });
        expect(Number(button('Resize workspaces').getAttribute('aria-valuenow'))).toBeCloseTo(
            652.8,
        );
        act(() => {
            viewportWidth = 500;
            resize();
        });
        expect(separator().getAttribute('aria-valuenow')).toBe('240');
        expect(button('Resize workspaces').getAttribute('aria-valuenow')).toBe('320');
        expect(
            container.querySelector<HTMLElement>('.qp-query-page-layout__workspace_secondary')!
                .hidden,
        ).toBe(false);
        act(() => {
            viewportWidth = 1400;
            resize();
        });
        expect(Number(button('Resize workspaces').getAttribute('aria-valuenow'))).toBeCloseTo(
            652.8,
        );
        expect(onSplitRatioChange).not.toHaveBeenCalled();
    });

    it('converts pointer movement to a ratio without remounting workspace content', () => {
        const onSplitRatioChange = vi.fn();
        render({secondary: <Counter name="secondary" />, defaultSplit: true, onSplitRatioChange});
        const handle = button('Resize workspaces');
        handle.setPointerCapture = vi.fn();
        handle.releasePointerCapture = vi.fn();
        const primary = container.querySelector('[data-counter="workspace"]');
        const pointer = (type: string, x: number) =>
            act(() => {
                const event = new MouseEvent(type, {clientX: x, button: 0, bubbles: true});
                Object.defineProperty(event, 'pointerId', {value: 1});
                handle.dispatchEvent(event);
            });
        pointer('pointerdown', 500);
        pointer('pointermove', 516);
        pointer('pointerup', 516);
        expect(onSplitRatioChange).toHaveBeenCalledExactlyOnceWith(360 / 688);
        expect(handle.getAttribute('aria-valuenow')).toBe('360');
        expect(container.querySelector('[data-counter="workspace"]')).toBe(primary);
    });

    it('supplies the toggle only to the rightmost visible custom header', () => {
        render({
            secondary: 'Secondary',
            header: ({splitToggle, split}) => (
                <header data-primary data-split={split}>
                    {splitToggle}
                </header>
            ),
            secondaryHeader: ({splitToggle, split}) => (
                <header data-secondary data-split={split}>
                    {splitToggle}
                </header>
            ),
        });
        const primary = container.querySelector('[data-primary]')!;
        const second = container.querySelector('[data-secondary]')!;
        expect(primary.contains(button('Split workspace'))).toBe(true);
        click('Split workspace');
        expect(primary.querySelector('button')).toBeNull();
        expect(primary.getAttribute('data-split')).toBe('true');
        expect(second.contains(button('Close split workspace'))).toBe(true);
    });
});
