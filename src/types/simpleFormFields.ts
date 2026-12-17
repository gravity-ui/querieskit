import type {RangeValue} from '@gravity-ui/date-components';
import type {DateTime} from '@gravity-ui/date-utils';
import type {SelectProps} from '@gravity-ui/uikit';

export type SwitchFieldProps = {
    value: boolean;
    title?: string;
    onChange: (value: boolean) => void;
};

export type RangeDatePickerFieldProps = {
    value: RangeValue<DateValue>;
    title?: string;
    onChange: (value: RangeValue<DateValue>) => void;
};

export type SelectFieldProps = {
    value: SelectProps['value'];
    options: SelectProps['options'];
    title?: string;
    onChange: (value: string[]) => void;
};

export type CheckboxGroupFieldProps<TId extends string = string> = {
    value: TId[];
    items: CheckboxGroupItem<TId>[];
    showSelectAll?: boolean;
    wrap?: boolean;
    title?: string;
    onChange: (value: TId[]) => void;
};

export type DateValue = DateTime | null;
export type CheckboxGroupItem<TId extends string = string> = {id: TId; title?: string};
