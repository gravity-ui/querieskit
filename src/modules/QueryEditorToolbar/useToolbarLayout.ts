import {useElementSize} from '../../helpers/useLayoutState';
import type {QueryEditorToolbarProps} from '../../types/queryEditor';

export const useToolbarLayout = (props: QueryEditorToolbarProps) => {
    const {responsive, primaryActionsView, rightActionsView} = props;
    const enabled = Boolean(responsive);
    const [ref, {width}] = useElementSize(enabled);
    const options = typeof responsive === 'object' ? responsive : undefined;
    const {expanded = 1200, labeled = 1080, selectors = 560} = options?.breakpoints ?? {};
    const showLabels = enabled && width >= labeled;

    const isInMenu = (id: string, defaultVisibility: 'expanded' | 'labeled' | 'always') => {
        if (!enabled) {
            return false;
        }
        switch (options?.visibility?.[id] ?? defaultVisibility) {
            case 'expanded':
                return width < expanded;
            case 'labeled':
                return width < labeled;
            case 'menu':
                return true;
            default:
                return false;
        }
    };

    return {
        ref,
        isInMenu,
        showPrimaryLabels: (!enabled || showLabels) && primaryActionsView !== 'icons',
        showRightLabels: enabled
            ? showLabels && rightActionsView !== 'icons'
            : rightActionsView === 'icons-with-text',
        collapseSelectors: enabled && width < selectors,
        renderCompactSelectors: options?.renderCompactSelectors,
    };
};
