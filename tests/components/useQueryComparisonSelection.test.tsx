// @vitest-environment jsdom
import React, {act} from 'react';
import {type Root, createRoot} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {
    type QueryComparisonSelection,
    useQueryComparisonSelection,
} from '../../src/modules/QueriesHistory';
import type {QueryHistoryRow} from '../../src/types/history';

const rows: QueryHistoryRow[] = ['sales', 'costs', 'forecast'].map((title) => ({
    id: title,
    title,
    status: 'completed',
    height: 52,
}));

describe('useQueryComparisonSelection', () => {
    let root: Root;
    let selection: QueryComparisonSelection;
    const onCompare = vi.fn();

    const History = () => {
        selection = useQueryComparisonSelection({onCompare});
        return null;
    };

    beforeEach(() => {
        globalThis.IS_REACT_ACT_ENVIRONMENT = true;
        onCompare.mockClear();
        root = createRoot(document.createElement('div'));
        act(() => root.render(<History />));
    });

    afterEach(() => {
        act(() => root.unmount());
    });

    it('keeps the remaining query on its side and reports the ordered pair', () => {
        act(() => selection.getComparisonActions(rows[0])[0].onClick(rows[0]));
        expect(selection.canCompare).toBe(false);
        act(() => selection.comparison.onChange(rows[1], true));
        act(() => selection.comparison.onChange(rows[0], false));
        expect(selection.comparison.pinned).toStrictEqual({id: 'costs', side: 'modified'});
        act(() => selection.comparison.onChange(rows[2], true));
        expect(selection.canCompare).toBe(true);
        act(() => selection.comparison.onCompare());
        expect(onCompare).toHaveBeenCalledExactlyOnceWith({original: rows[2], modified: rows[1]});
        expect(selection.comparison.enabled).toBe(false);
    });

    it('supports custom entry points and exits when the last selection is cleared', () => {
        act(() => selection.startComparison(rows[0], 'modified'));
        act(() => selection.comparison.onChange(rows[0], false));
        expect(selection.comparison.enabled).toBe(false);
        expect(selection.comparison.comparedRowIds).toStrictEqual([]);
        expect(onCompare).not.toHaveBeenCalled();
    });
});
