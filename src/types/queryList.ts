import type {CSSProperties, ComponentPropsWithoutRef, ReactElement, ReactNode} from 'react';
import type {FieldsSelectorOption, FieldsSelectorProps} from './fieldsSelectorProps';
import type {RegisteredFormFields} from './forms';

/** ISO 8601 date string or Unix timestamp in milliseconds. */
export type QueryTimestamp = string | number;

export type QueryListRowRenderProps = {height: number};

export type QueryListHeader = {header: string} & QueryListRowRenderProps;

export type QueryListRow = {
    id: number | string;
    title: string;
    query?: string;
    href?: string;
} & QueryListRowRenderProps;

export type QueryListItem<T extends QueryListRow = QueryListRow> = QueryListHeader | T;

export type QueryListRowVariant = 'default' | 'search';

export type QueryListLinkRenderer = (props: ComponentPropsWithoutRef<'a'>) => ReactElement;

export type QueryListRowAction<T extends QueryListRow = QueryListRow> = {
    text: ReactNode;
    icon?: ReactNode;
    theme?: 'normal' | 'danger';
    hidden?: boolean;
    disabled?: boolean;
    onClick: (item: T) => void;
};

export type QueryListSearchConfig = {
    value?: string;
    fullSearch?: boolean;
    fullSearchAvailable?: boolean;
    hasClear?: boolean;
    onUpdate: (data: {value: string; fullSearch: boolean}) => void;
};

export type HistoryFilterPopupProps = {
    /** CSS width of the popup. Numeric values are pixels. */
    popupWidth?: CSSProperties['width'];
    /** Applied to the popup inside its portal, for scoped spacing overrides. */
    popupClassName?: string;
};

export type QueryListFilterConfig = HistoryFilterPopupProps & {
    customFilter?: never;
    fields?: RegisteredFormFields[];
    values?: Record<string, any>;
    initialValues?: Record<string, any>;
    isChanged?: boolean;
    onApply?: (values: Record<string, any>) => void;
    onReset?: () => void;
};

export type QueryListEditingConfig<T extends QueryListRow = QueryListRow> = {
    rowId?: T['id'];
    onSubmit?: (item: T, title: string) => void;
    onCancel?: (item: T) => void;
};

export type QueryComparisonSide = 'original' | 'modified';

export type QueryListComparisonConfig<T extends QueryListRow = QueryListRow> = {
    enabled: boolean;
    comparedRowIds: T['id'][];
    /** Optional visual marker. The consumer controls selection and replacement. */
    pinned?: {id: T['id']; side: QueryComparisonSide};
    onChange: (item: T, selected: boolean) => void;
    onCancel: () => void;
    onCompare: () => void;
};

type RowFieldKey<T extends QueryListRow> = Exclude<keyof T & string, keyof QueryListRowRenderProps>;

export type QueryListFieldKey<T extends QueryListRow = QueryListRow> = RowFieldKey<T> | 'duration';

export type QueryListFieldOption<K extends string = string> = FieldsSelectorOption<K>;

export type QueryListVisibleFieldsConfig<T extends QueryListRow = QueryListRow> =
    FieldsSelectorProps<QueryListFieldKey<T>>;

export type QueryListEditingRenderData<T extends QueryListRow = QueryListRow> = {
    enabled: boolean;
} & Pick<QueryListEditingConfig<T>, 'onSubmit' | 'onCancel'>;

export type QueryListRowRenderData<T extends QueryListRow = QueryListRow> = {
    item: QueryListItem<T>;
    index: number;
    isActive: boolean;
    variant: QueryListRowVariant;
    comparison?: {
        enabled: boolean;
        checked: boolean;
        pinnedSide?: QueryComparisonSide;
    };
    visibleFields?: QueryListVisibleFieldsConfig<T>;
    actions?: QueryListRowAction<T>[];
    editing?: QueryListEditingRenderData<T>;
    renderLink?: QueryListLinkRenderer;
};
