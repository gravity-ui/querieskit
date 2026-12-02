import type {QueryResultSortOrder} from '../../../types/queryResults';

/** Upstream re-inserts a changed column into its sort map; preserve its priority. */
export function preserveSortPriority(
    previous: QueryResultSortOrder[],
    next: QueryResultSortOrder[],
): QueryResultSortOrder[] {
    const remaining = new Map(next.map((rule) => [rule.columnId, rule]));
    const result: QueryResultSortOrder[] = [];
    for (const rule of previous) {
        const retained = remaining.get(rule.columnId);
        if (retained) {
            result.push(retained);
            remaining.delete(rule.columnId);
        }
    }
    return [...result, ...remaining.values()];
}
