import type {CellChartData} from './cellChart';

/** Only a ready result can be rendered. Other statuses let the caller retain the original cell. */
export type PerspectiveChartResult =
    | {status: 'ready'; chart: CellChartData}
    | {
          status:
              | 'invalid-config'
              | 'invalid-data'
              | 'unsupported-plugin'
              | 'unsupported-configuration'
              | 'empty-data';
      };
