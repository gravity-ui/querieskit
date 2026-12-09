import type {ReactNode} from 'react';

export type QueryPageLayoutHeaderContext = {
    /** Present only in the rightmost visible header when secondary content is supplied. */
    splitToggle: ReactNode;
    split: boolean;
};

/** A page shell independent of query widgets, tab models and application state. */
export type QueryPageLayoutProps = {
    sidebar: ReactNode;
    /** Optional sidebar element ID for an external visibility control. */
    sidebarId?: string;
    /** Hides the sidebar and its divider while preserving the mounted sidebar content. */
    sidebarHidden?: boolean;
    children: ReactNode;
    /** Nodes use the standard header with a split toggle. A renderer owns its placement. */
    header?: ReactNode | ((context: QueryPageLayoutHeaderContext) => ReactNode);
    /** Optional second workspace. Omit to disable splitting; content stays mounted while closed. */
    secondary?: ReactNode;
    secondaryHeader?: ReactNode | ((context: QueryPageLayoutHeaderContext) => ReactNode);
    /** Preferred width in pixels; constrained to leave at least 320px for the workspace. */
    sidebarWidth?: number;
    /** Defaults to 300; the sidebar minimum is 240px. */
    defaultSidebarWidth?: number;
    onSidebarWidthChange?: (width: number) => void;
    split?: boolean;
    /** Defaults to false. Both workspace contents retain their state across toggles. */
    defaultSplit?: boolean;
    onSplitChange?: (split: boolean) => void;
    /** Preferred primary-workspace fraction of available workspace width. */
    splitRatio?: number;
    /** Defaults to 0.5. Effective widths are clamped to 320px per workspace. */
    defaultSplitRatio?: number;
    onSplitRatioChange?: (ratio: number) => void;
    /** The parent must provide a bounded height. */
    className?: string;
    /** Additional classes on the layout regions, for composition and external positioning. */
    classNames?: Partial<
        Record<'layout' | 'sidebar' | 'sidebarDivider' | 'workspace' | 'content', string>
    >;
};
