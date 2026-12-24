import {useLayoutEffect, useRef, useState} from 'react';
import type {QueryStatus} from '../../types/history';

type Params = {
    status: QueryStatus;
    showDuration: boolean;
    showStartTime: boolean;
    showMode: boolean;
};

export const useMetadataLayout = ({status, showDuration, showStartTime, showMode}: Params) => {
    const headerRef = useRef<HTMLDivElement>(null);
    const startTimeRef = useRef<HTMLSpanElement>(null);
    const [visibleCount, setVisibleCount] = useState(2);

    useLayoutEffect(() => {
        const header = headerRef.current;
        const startTime = startTimeRef.current;
        if (!header || !startTime || (!showDuration && !showMode)) {
            return undefined;
        }

        // Reserve the status and start time, then fit the intervening fields in DOM order.
        const fields = Array.from(header.children);
        const icon = fields[0];
        const optional = fields.slice(1, fields.indexOf(startTime));

        const measure = () => {
            const gap = parseFloat(getComputedStyle(header).columnGap);
            let remaining =
                header.getBoundingClientRect().width -
                icon.getBoundingClientRect().width -
                startTime.getBoundingClientRect().width -
                gap;
            let count = 0;
            for (const field of optional) {
                remaining -= field.getBoundingClientRect().width + gap;
                if (remaining < 0) {
                    break;
                }
                count++;
            }
            setVisibleCount(count);
        };

        if (!globalThis.ResizeObserver) {
            return undefined;
        }

        measure();
        const observer = new ResizeObserver(measure);
        for (const element of [header, icon, ...optional, startTime]) {
            observer.observe(element);
        }
        return () => observer.disconnect();
    }, [status, showDuration, showMode, showStartTime]);

    return {
        headerRef,
        startTimeRef,
        hideDuration: showStartTime && visibleCount === 0,
        hideMode: showStartTime && visibleCount < (showDuration ? 2 : 1),
    };
};
