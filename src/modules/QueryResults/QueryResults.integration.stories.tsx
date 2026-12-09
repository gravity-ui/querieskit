import React, {useMemo, useState} from 'react';
import type {Meta, StoryObj} from '@storybook/react';
import {Button, Flex, Pagination, Text} from '@gravity-ui/uikit';
import {DataTypePopup} from '../../components/DataTypePopup';
import type {ParameterType} from '../../types/dataTypes';
import type {
    QueryResultColumn,
    QueryResultFormattedValue,
    QueryResultSortOrder,
    QueryResultsProps,
} from '../../types/queryResults';
import {QueryResults} from './QueryResults';

type Row = {
    id: string;
    sourceIndex: number;
    name: string;
    amount: number;
    details: QueryResultFormattedValue;
};

// Model the escaped output returned by an application formatter or worker.
function prepareDetails(text: string): QueryResultFormattedValue {
    const escape = (value: string) =>
        value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const lines = text.split('\n');
    return {
        html: escape(lines.slice(0, 3).join('\n')),
        fullHtml: escape(text),
        text,
    };
}

const sourceRows: Row[] = [
    ['West', 18000],
    ['East', 9500],
    ['North', 42000],
    ['South', 12000],
    ['Central', 31000],
    ['Coastal', 7500],
].map(([name, amount], index) => ({
    id: `result-${index}`,
    sourceIndex: index,
    name: String(name),
    amount: Number(amount),
    details: prepareDetails(
        [
            `Region: ${name}`,
            'Status: complete',
            'Source: application worker',
            'Display: shortened locally',
            'Copy: complete text',
            'Literal text: <record> & <value>',
        ].join('\n'),
    ),
}));

const columns: QueryResultColumn<Row>[] = [
    {name: 'name', type: ['DataType', 'Utf8'], sortable: true},
    {name: 'amount', type: ['DataType', 'Int64'], sortable: true, align: 'right'},
    {name: 'details', type: ['DataType', 'Utf8'], width: 360},
];
const headerTypes: Record<string, ParameterType> = {
    name: {name: 'Utf8'},
    amount: {name: 'Int64'},
    details: {name: 'Utf8'},
};
const footerRows: NonNullable<QueryResultsProps<Row>['footerRows']> = [
    {
        id: 'all-regions',
        label: 'Totals',
        row: {
            id: 'all-regions',
            sourceIndex: -1,
            name: 'All regions',
            amount: sourceRows.reduce((sum, row) => sum + row.amount, 0),
            details: prepareDetails('Aggregate across all pages'),
        },
    },
];
const getFormattedValue: QueryResultsProps<Row>['getFormattedValue'] = ({row, column}) => {
    if (column.name === 'details') return row.details;
    if (column.name === 'amount') {
        return {html: row.amount.toLocaleString('en-US'), text: String(row.amount)};
    }
    return undefined;
};
const renderColumnHeader: QueryResultsProps<Row>['renderColumnHeader'] = (column) => (
    <DataTypePopup type={headerTypes[column.name]}>{column.header ?? column.name}</DataTypePopup>
);
const renderCellContent: QueryResultsProps<Row>['renderCellContent'] = ({
    column,
    defaultContent,
}) =>
    column.name === 'amount' ? (
        <Flex gap={1} alignItems="center">
            {defaultContent}
            <Text color="secondary">USD</Text>
        </Flex>
    ) : undefined;

function IntegrationExample({toolbar = 'standard'}: {toolbar?: 'standard' | 'custom' | 'hidden'}) {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(3);
    const [sortOrder, setSortOrder] = useState<QueryResultSortOrder[]>([]);
    const [transposed, setTransposed] = useState(false);
    const [visibleColumns, setVisibleColumns] = useState<string[]>();
    const sortedRows = useMemo(
        () =>
            [...sourceRows].sort((a, b) => {
                for (const {columnId, order} of sortOrder) {
                    const comparison =
                        columnId === 'amount' ? a.amount - b.amount : a.name.localeCompare(b.name);
                    if (comparison) return comparison * order;
                }
                return a.sourceIndex - b.sourceIndex;
            }),
        [sortOrder],
    );
    const toggleTranspose = (
        <Button selected={transposed} onClick={() => setTransposed(!transposed)}>
            Transpose
        </Button>
    );

    return (
        <Flex direction="column" gap={3}>
            <Text color="secondary">
                Application-owned sorting and pagination; totals cover all six source rows. Copying
                amounts returns their unformatted value. Details expand locally without a request.
            </Text>
            {toolbar === 'hidden' && (
                <Flex gap={2} alignItems="center">
                    <Text variant="subheader-1">Application result panel</Text>
                    {toggleTranspose}
                </Flex>
            )}
            <QueryResults
                columns={columns}
                rows={sortedRows.slice((page - 1) * pageSize, page * pageSize)}
                totalRows={sourceRows.length}
                rowKey={(row) => row.id}
                visibleRowIndex={(row) => row.sourceIndex + 1}
                sortOrder={sortOrder}
                onSort={(next) => {
                    setSortOrder(next);
                    setPage(1);
                }}
                transposed={transposed}
                onTransposedChange={setTransposed}
                columnVisibility={{value: visibleColumns, onChange: setVisibleColumns}}
                footerRows={footerRows}
                getFormattedValue={getFormattedValue}
                renderCellContent={renderCellContent}
                renderColumnHeader={renderColumnHeader}
                maxVisibleLines={3}
                collapseAfterLines={5}
                hideViewSwitcher
                hideRowCount={toolbar !== 'standard'}
                renderToolbar={({defaultToolbar}) => {
                    if (toolbar === 'hidden') return null;
                    if (toolbar === 'custom') {
                        return (
                            <Flex gap={2} alignItems="center">
                                <Text variant="subheader-1">Custom result controls</Text>
                                {toggleTranspose}
                            </Flex>
                        );
                    }
                    return defaultToolbar;
                }}
                footerContent={
                    <Pagination
                        page={page}
                        pageSize={pageSize}
                        total={sourceRows.length}
                        pageSizeOptions={[2, 3, 6]}
                        onUpdate={(nextPage, nextPageSize) => {
                            setPage(nextPageSize === pageSize ? nextPage : 1);
                            setPageSize(nextPageSize);
                        }}
                    />
                }
            />
        </Flex>
    );
}

const meta = {
    title: 'Modules/QueryResults/Integration',
    component: IntegrationExample,
    parameters: {layout: 'padded'},
    args: {toolbar: 'standard'},
} satisfies Meta<typeof IntegrationExample>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PreparedCellsAndTotals: Story = {};
export const CustomToolbar: Story = {args: {toolbar: 'custom'}};
export const ExternalToolbar: Story = {args: {toolbar: 'hidden'}};
