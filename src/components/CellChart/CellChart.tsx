import React, {useEffect, useId, useRef, useState} from 'react';
import {Dialog} from '@gravity-ui/uikit';
import cn from 'bem-cn-lite';
import type {CellChartProps} from '../../types/cellChart';
import {Chart} from '../Chart';
import {Histogram} from './Histogram';
import {Thumbnail} from './Thumbnail';
import {type TrendProps, getColor, getIsValid} from './plot';
import i18n from './i18n';

import './CellChart.scss';

const block = cn('qp-cell-chart');

function getCategories({series, categories}: TrendProps) {
    if (!categories) {
        return series[0].data.map((_, index) => String(index + 1));
    }

    // Gravity Charts uses the label itself as a category ID.
    if (new Set(categories).size !== categories.length) {
        return categories.map((label, index) => `${index + 1} · ${label}`);
    }

    return [...categories];
}

function getPoints(type: TrendProps['type'], data: readonly (number | null)[]) {
    return data.map((y, x) => {
        const isIsolated =
            type !== 'bar' &&
            y !== null &&
            (x === 0 || data[x - 1] === null) &&
            (x === data.length - 1 || data[x + 1] === null);

        if (isIsolated) {
            return {x, y, marker: {states: {normal: {enabled: true}}}};
        }

        return {x, y};
    });
}

const Trend = (props: TrendProps) => (
    <div className={block('expanded')}>
        <Chart
            controlsVisibility="hover"
            data={{
                xAxis: {
                    type: 'category',
                    categories: getCategories(props),
                },
                legend: {enabled: props.series.length > 1},
                series: {
                    data: props.series.map(({name, data}, index) => ({
                        type: props.type === 'bar' ? 'bar-x' : props.type,
                        name,
                        color: getColor(index),
                        nullMode: 'skip' as const,
                        data: getPoints(props.type, data),
                    })),
                },
            }}
        />
    </div>
);

// All cells share one observer. Keep the button mounted to preserve row geometry and focus.
const visibleCallbacks = new WeakMap<Element, (visible: boolean) => void>();
let observer: IntersectionObserver | undefined;

const CellChartView = (props: CellChartProps) => {
    const ref = useRef<HTMLButtonElement>(null);
    const [visible, setVisible] = useState(typeof IntersectionObserver === 'undefined');
    const [open, setOpen] = useState(false);
    const titleId = useId();
    const title = props.title ?? props.series.map(({name}) => name).join(', ');
    const valid = getIsValid(props);
    useEffect(() => {
        const button = ref.current;
        if (!button || typeof IntersectionObserver === 'undefined') {
            return undefined;
        }

        observer ??= new IntersectionObserver((entries) => {
            for (const entry of entries) {
                visibleCallbacks.get(entry.target)?.(entry.isIntersecting);
            }
        });
        visibleCallbacks.set(button, setVisible);
        observer.observe(button);
        return () => {
            observer?.unobserve(button);
            visibleCallbacks.delete(button);
        };
    }, [valid]);

    if (!valid) {
        return <>{props.fallback ?? i18n('value_empty')}</>;
    }

    return (
        <>
            <button
                type="button"
                className={block(null, props.className)}
                ref={ref}
                aria-label={i18n('action_expand') + ' ' + title}
                aria-haspopup="dialog"
                onClick={() => setOpen(true)}
            >
                {visible && <Thumbnail {...props} />}
            </button>
            {open && (
                <Dialog
                    open
                    onClose={() => setOpen(false)}
                    aria-labelledby={titleId}
                    maxWidth="l"
                    fullWidth
                >
                    <Dialog.Header id={titleId} caption={title} />
                    <Dialog.Body>
                        {props.type === 'histogram' ? (
                            <Histogram {...props} />
                        ) : (
                            <Trend {...props} />
                        )}
                    </Dialog.Body>
                </Dialog>
            )}
        </>
    );
};

// Failures inside a child renderer happen after renderCellContent has returned.
export class CellChart extends React.Component<CellChartProps> {
    public static getDerivedStateFromError() {
        return {failed: true};
    }

    public state = {failed: false};

    public componentDidUpdate(previous: CellChartProps) {
        if (!this.state.failed) {
            return;
        }

        const current = this.props;
        if (
            previous.type !== current.type ||
            previous.series !== current.series ||
            (previous.type !== 'histogram' &&
                current.type !== 'histogram' &&
                previous.categories !== current.categories)
        ) {
            this.setState({failed: false});
        }
    }

    public render(): React.ReactNode {
        if (this.state.failed) {
            return this.props.fallback ?? i18n('value_empty');
        }

        return <CellChartView {...this.props} />;
    }
}
