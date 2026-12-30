import type {ReactNode} from 'react';

/** A half-open interval [from, to) and its non-negative frequency. */
export type CellChartBin = {from: number; to: number; count: number};

type NumericSeries = readonly {name: string; data: readonly (number | null)[]}[];

export type CellChartData =
    | {
          type: 'line' | 'area' | 'bar' | 'bar-y';
          /** Values share a category axis, ordered by position. A null keeps its position as a gap. */
          series: NumericSeries;
          categories?: readonly string[];
          xValues?: never;
      }
    | {
          type: 'line' | 'area' | 'scatter';
          series: NumericSeries;
          /** Numeric coordinates shared by all series. Area charts require strictly increasing X. */
          xValues: readonly number[];
          categories?: never;
      }
    | {
          type: 'pie';
          series: readonly [{name: string; data: readonly {name: string; value: number}[]}];
      }
    | {
          type: 'heatmap';
          series: readonly [{name: string; data: readonly {x: string; y: string; value: number}[]}];
      }
    | {
          type: 'histogram';
          /** Intervals within each series must be ordered and non-overlapping. */
          series: readonly {name: string; data: readonly CellChartBin[]}[];
      };

export type CellChartProps = CellChartData & {
    title?: string;
    /** Pass the cell's defaultContent to retain a textual fallback. */
    fallback?: ReactNode;
    className?: string;
};
