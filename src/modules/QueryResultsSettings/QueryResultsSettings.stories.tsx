import React, {useState} from 'react';
import type {Meta, StoryObj} from '@storybook/react';
import {Flex, Text, TextArea} from '@gravity-ui/uikit';
import type {QueryResultColumn, QueryResultFormatterSettings} from '../../types/queryResults';
import {QueryResultsTable} from '../../components/QueryResultsTable';
import {QueryResultsSettings} from './QueryResultsSettings';

const rows = [
    {
        account: '18446744073709551615',
        balance: '123456789.987654321',
        metadata: '{"region":"EU","active":true}',
        tags: ['mobile', 'trial', 'new'],
    },
    {
        account: '9007199254740993',
        balance: '0.000000045',
        metadata: '{"ref":9007199254740993}',
        tags: ['web', 'returning'],
    },
    {account: '9007199254740992', balance: '-4201.755', metadata: 'Invalid JSON', tags: []},
];
const columns: QueryResultColumn<(typeof rows)[number]>[] = [
    {name: 'account', header: 'Account · Uint64', type: ['DataType', 'Uint64']},
    {name: 'balance', header: 'Balance · Decimal', type: ['DataType', 'Decimal', '22', '9']},
    {name: 'metadata', header: 'Metadata · Utf8', type: ['DataType', 'Utf8']},
    {name: 'tags', header: 'Tags', type: ['ListType', ['DataType', 'Utf8']]},
];
const Formatting = () => {
    const [value, onChange] = useState<QueryResultFormatterSettings>({
        numberFormat: {locale: 'en-US', precision: 2, useGrouping: true},
        formatJsonStrings: true,
        numberAlign: 'right',
    });
    return (
        <Flex direction="column" gap={3}>
            <Flex alignItems="center" justifyContent="space-between" gap={2}>
                <Text variant="header-1">Account balances</Text>
                <QueryResultsSettings value={value} onChange={onChange} />
            </Flex>
            <Text color="secondary">
                Copy a rounded balance and paste it below. Select “Copy formatted values” and
                compare the two results. Try “Copy original values” on the invalid JSON string to
                copy it without quotes. Select “Default” to restore the initial behavior.
            </Text>
            <QueryResultsTable rows={rows} columns={columns} formatterSettings={value} />
            <TextArea rows={3} placeholder="Paste values here to compare precision" />
        </Flex>
    );
};
export default {
    title: 'Modules/QueryResultsSettings',
    component: Formatting,
    parameters: {layout: 'padded'},
} satisfies Meta<typeof Formatting>;
export const PrecisionAndCopy: StoryObj<typeof Formatting> = {};
