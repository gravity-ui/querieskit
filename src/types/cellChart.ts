import type {ReactNode} from 'react';

/** A half-open interval [from, to) and its non-negative frequency. */
export type CellChartBin = {from: number; to: number; count: number};

export type CellChartProps = {
    title?: string;
    /** Pass the cell's defaultContent to retain a textual fallback. */
    fallback?: ReactNode;
    className?: string;
} & (
    | {
          type: 'line' | 'area' | 'bar';
          /** Values share a category axis, ordered by position. A null keeps its position as a gap. */
          series: readonly {name: string; data: readonly (number | null)[]}[];
          categories?: readonly string[];
      }
    | {
          type: 'histogram';
          /** Intervals within each series must be ordered and non-overlapping. */
          series: readonly {name: string; data: readonly CellChartBin[]}[];
      }
);
