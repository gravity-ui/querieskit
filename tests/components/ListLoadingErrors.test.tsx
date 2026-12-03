// @vitest-environment jsdom

import React, {act} from 'react';
import {type Root, createRoot} from 'react-dom/client';
import {Button, ThemeProvider, configure} from '@gravity-ui/uikit';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {QueriesHistory} from '../../src/modules/QueriesHistory';
import {SavedQueries} from '../../src/modules/SavedQueries';
import {TutorialsHistory} from '../../src/modules/TutorialsHistory';
import {QueriesList} from '../../src/modules/QueriesList';
import type {QueriesHistoryProps} from '../../src/types/queriesHistory';

// Keep the complete list chain real; replace only browser measurements and
// unrelated heavy dependencies, as in SavedQueries integration tests.
vi.mock('../../src/components/HistoryFilter', () => ({
    HistoryFilter: () => <button aria-label="History filters" />,
}));
vi.mock('../../src/components/MonacoEditor', () => ({
    MonacoEditor: () => null,
    MonacoLanguage: {YQL: 'yql'},
}));
vi.mock('@gravity-ui/uikit', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@gravity-ui/uikit')>();
    const ReactModule = await import('react');
    return {
        ...actual,
        List: ReactModule.forwardRef(function TestList(
            {
                items,
                renderItem,
            }: {
                items: object[];
                renderItem: (item: object, active: boolean, index: number) => React.ReactNode;
            },
            ref,
        ) {
            ReactModule.useImperativeHandle(ref, () => ({
                refContainer: {current: {resetAfterIndex: () => undefined}},
            }));
            return (
                <div data-testid="list">
                    {items.map((item, index) => (
                        <div key={index}>{renderItem(item, false, index)}</div>
                    ))}
                </div>
            );
        }),
    };
});

class IntersectionObserverMock {
    static current: IntersectionObserverMock | undefined;
    private callback: IntersectionObserverCallback;
    constructor(callback: IntersectionObserverCallback) {
        this.callback = callback;
        IntersectionObserverMock.current = this;
    }
    public observe() {}
    public disconnect() {}
    public intersect() {
        this.callback([{isIntersecting: true} as IntersectionObserverEntry], this as never);
    }
}

const ITEM = {id: 'one', title: 'Existing result', height: 52, status: 'completed' as const};
const modules = [
    {Component: QueriesHistory, name: 'QueriesHistory', emptyTitle: 'No queries'},
    {Component: SavedQueries, name: 'SavedQueries', emptyTitle: 'No saved queries'},
    {Component: TutorialsHistory, name: 'TutorialsHistory', emptyTitle: 'No tutorials'},
];

describe.each(modules)('$name loading errors', ({Component, emptyTitle}) => {
    let container: HTMLDivElement;
    let root: Root;
    const render = (props: Partial<QueriesHistoryProps> = {}) => {
        act(() => {
            root.render(
                <ThemeProvider>
                    <Component
                        items={[]}
                        search={{onUpdate: vi.fn()}}
                        renderRowItem={() => <span data-testid="row">Existing result</span>}
                        {...(Component === TutorialsHistory
                            ? {
                                  engineFilter: {
                                      engines: [{id: 'yql', title: 'YQL'}],
                                      onUpdate: vi.fn(),
                                  },
                              }
                            : {filter: {}})}
                        {...props}
                    />
                </ThemeProvider>,
            );
        });
    };
    beforeEach(() => {
        globalThis.IS_REACT_ACT_ENVIRONMENT = true;
        configure({lang: 'en'});
        vi.stubGlobal('IntersectionObserver', IntersectionObserverMock);
        IntersectionObserverMock.current = undefined;
        container = document.createElement('div');
        document.body.append(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        vi.unstubAllGlobals();
    });

    it('replaces empty content with the error and keeps search and filter controls available', () => {
        const onUpdate = vi.fn();
        render({error: 'Loading failed', search: {onUpdate}});
        expect(container.textContent).toContain('Loading failed');
        expect(container.querySelector('.qp-empty-content')).toBeNull();
        const input = container.querySelector('input');
        expect(input).not.toBeNull();
        expect(
            container.querySelector('[aria-label="History filters"], [aria-label="Engine"]'),
        ).not.toBeNull();
        act(() => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(
                input,
                'another query',
            );
            input?.dispatchEvent(new Event('input', {bubbles: true}));
        });
        expect(onUpdate).toHaveBeenLastCalledWith({value: 'another query', fullSearch: false});
        expect(container.textContent).toContain('Loading failed');
        expect(container.textContent).not.toContain('Nothing found');
    });

    it('prioritizes the error over the active filter empty state', () => {
        act(() => {
            root.render(
                <ThemeProvider>
                    <Component
                        items={[]}
                        search={{onUpdate: vi.fn()}}
                        error="Loading failed"
                        {...(Component === TutorialsHistory
                            ? {
                                  engineFilter: {
                                      engines: [{id: 'yql', title: 'YQL'}],
                                      value: 'yql',
                                      onUpdate: vi.fn(),
                                  },
                              }
                            : {filter: {isChanged: true}})}
                    />
                </ThemeProvider>,
            );
        });
        expect(container.textContent).toContain('Loading failed');
        expect(container.textContent).not.toContain('Nothing found');
        expect(container.querySelector('.qp-empty-content')).toBeNull();
    });

    it('shows loading during retry and restores the normal empty result on success', () => {
        const retry = vi.fn();
        const error = <Button onClick={retry}>Retry loading</Button>;
        render({error});
        const retryButton = Array.from(container.querySelectorAll('button')).find(
            (button) => button.textContent === 'Retry loading',
        );
        expect(retryButton).toBeDefined();
        act(() => retryButton?.click());
        expect(retry).toHaveBeenCalledTimes(1);
        render({error, loading: true});
        expect(container.querySelector('.qp-list-spinner')).not.toBeNull();
        expect(container.textContent).not.toContain('Retry loading');
        expect(container.querySelector('.qp-empty-content')).toBeNull();
        expect(container.querySelector('input')).not.toBeNull();
        render({error: undefined, loading: false});
        expect(container.textContent).toContain(emptyTitle);
        expect(container.querySelector('.qp-list-spinner')).toBeNull();
        expect(container.querySelector('input')).toBeNull();
    });

    it.each([undefined, null, false, true])('keeps legacy empty behavior for error=%s', (error) => {
        render({error});
        expect(container.textContent).toContain(emptyTitle);
        expect(container.querySelector('input')).toBeNull();
        render({error, search: {value: 'missing', onUpdate: vi.fn()}});
        expect(container.textContent).toContain('Nothing found');
    });

    it('retains the mounted list and rows through a background failure and retry', () => {
        const onLoadMore = vi.fn();
        const props = {items: [ITEM], hasMore: true, onLoadMore, loading: false};
        render(props);
        const list = container.querySelector('[data-testid="list"]');
        const row = container.querySelector('[data-testid="row"]');
        expect(row).not.toBeNull();
        render({...props, error: 'Refresh failed'});
        expect(container.querySelector('[data-testid="list"]')).toBe(list);
        expect(container.querySelector('[data-testid="row"]')).toBe(row);
        expect(container.textContent).toContain('Refresh failed');
        expect(container.textContent?.indexOf('Refresh failed')).toBeLessThan(
            container.textContent?.indexOf('Existing result') ?? -1,
        );
        act(() => IntersectionObserverMock.current?.intersect());
        expect(onLoadMore).not.toHaveBeenCalled();
        render({...props, error: 'Refresh failed', loading: true});
        expect(container.querySelector('[data-testid="row"]')).toBe(row);
        expect(container.textContent).toContain('Refresh failed');
        act(() => IntersectionObserverMock.current?.intersect());
        expect(onLoadMore).not.toHaveBeenCalled();
        render(props);
        expect(container.textContent).not.toContain('Refresh failed');
        expect(container.querySelector('[data-testid="row"]')).toBe(row);
        act(() => IntersectionObserverMock.current?.intersect());
        expect(onLoadMore).toHaveBeenCalledTimes(1);
    });

    it('does not auto-load an empty failed page and resumes pagination after error clears', () => {
        const onLoadMore = vi.fn();
        const props = {hasMore: true, onLoadMore, loading: false};
        render({...props, error: 'Loading failed'});
        expect(container.textContent).toContain('Loading failed');
        expect(container.querySelector('.qp-list-spinner')).toBeNull();
        act(() => IntersectionObserverMock.current?.intersect());
        expect(onLoadMore).not.toHaveBeenCalled();
        render(props);
        expect(container.querySelector('.qp-list-spinner')).not.toBeNull();
        act(() => IntersectionObserverMock.current?.intersect());
        expect(onLoadMore).toHaveBeenCalledTimes(1);
        render({items: [ITEM]});
        expect(container.querySelector('[data-testid="row"]')).not.toBeNull();
        expect(container.textContent).not.toContain('Loading failed');
    });

    it('supports the shared default list appearance with an error', () => {
        act(() => {
            root.render(
                <ThemeProvider>
                    <QueriesList
                        title="List"
                        items={[]}
                        search={{value: 'missing', onUpdate: vi.fn()}}
                        renderRow={() => null}
                        error="Loading failed"
                    />
                </ThemeProvider>,
            );
        });
        expect(container.textContent).toContain('Loading failed');
        expect(container.querySelector('.qp-empty-content')).toBeNull();
        expect(container.querySelector('input')).not.toBeNull();
    });
});
