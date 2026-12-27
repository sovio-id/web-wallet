import { Label } from '@heroui/react/label';
import { SearchField } from '@heroui/react/search-field';
import { Table } from '@heroui/react/table';
import { Tabs } from '@heroui/react/tabs';
import { useMediaQuery, type SortDescriptor } from '@heroui/react';
import { useMemo, useState } from 'react';
import { gateway } from '../api/gateway';
import { LoadState, Panel, ScreenTop, useLoad } from '../components/ui';
import { LOCALES, useI18n, type StringKey } from '../i18n';

interface Row {
  id: string;
  name: string;
  status: StringKey;
  at: string;
}

async function load(): Promise<Record<'connections' | 'history', Row[]>> {
  const [connections, proofs] = await Promise.all([gateway.listConnections(), gateway.listProofs()]);
  const names = new Map(connections.map(({ id, theirLabel }) => [id, theirLabel]));
  return {
    connections: connections.map(({ id, theirLabel, state, createdAt }) => ({
      id,
      name: theirLabel,
      status: state === 'completed' ? 's_completed' : 's_pending',
      at: createdAt
    })),
    history: proofs.map(({ id, connectionId, state, updatedAt }) => ({
      id,
      name: names.get(connectionId) ?? connectionId,
      status: state === 'declined' ? 's_declined' : state === 'request-received' ? 's_pending' : 's_done',
      at: updatedAt
    }))
  };
}

function ActivityTable({ rows, label }: { rows: Row[]; label: string }) {
  const { t, date, language } = useI18n();
  // Three columns do not fit a phone in Tamil, so the status moves under the name.
  const wide = useMediaQuery('(min-width: 640px)');
  const columns = wide ? (['name', 'status', 'date'] as const) : (['name', 'date'] as const);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortDescriptor>({ column: 'date', direction: 'descending' });

  const visible = useMemo(() => {
    const collator = new Intl.Collator(LOCALES[language], { sensitivity: 'base' });
    const needle = query.trim().normalize('NFC').toLocaleLowerCase();
    const value = (row: Row) => (sort.column === 'name' ? row.name : sort.column === 'status' ? t(row.status) : row.at);
    const direction = sort.direction === 'descending' ? -1 : 1;
    return rows
      .filter(({ name }) => name.normalize('NFC').toLocaleLowerCase().includes(needle))
      .sort((a, b) => direction * collator.compare(value(a), value(b)));
  }, [rows, query, sort, language, t]);

  return (
    <div className="space-y-5 pt-6">
      <SearchField className="max-w-sm" onChange={setQuery} value={query}>
        <Label>{t('search')}</Label>
        <SearchField.Group>
          <SearchField.SearchIcon />
          <SearchField.Input />
          <SearchField.ClearButton />
        </SearchField.Group>
      </SearchField>
      <Table variant="secondary">
        <Table.ScrollContainer>
          <Table.Content aria-label={label} key={String(wide)} onSortChange={setSort} sortDescriptor={sort}>
            <Table.Header>
              {columns.map((column) => (
                <Table.Column allowsSorting id={column} isRowHeader={column === 'name'} key={column}>
                  {({ sortDirection }) => (
                    <Table.SortableColumnHeader sortDirection={sortDirection}>{t(column)}</Table.SortableColumnHeader>
                  )}
                </Table.Column>
              ))}
            </Table.Header>
            <Table.Body renderEmptyState={() => <p className="py-8 text-soft">{t('noMatch')}</p>}>
              {visible.map((row) => (
                <Table.Row id={row.id} key={row.id}>
                  <Table.Cell className="font-medium">
                    {row.name}
                    {!wide && <span className="block font-normal text-soft">{t(row.status)}</span>}
                  </Table.Cell>
                  {wide && <Table.Cell>{t(row.status)}</Table.Cell>}
                  <Table.Cell className="whitespace-nowrap">{date(row.at)}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
    </div>
  );
}

export function Component() {
  const { t } = useI18n();
  const { data, failed, retry } = useLoad(load);
  if (!data) return <LoadState failed={failed} retry={retry} />;
  return (
    <>
      <ScreenTop title={t('activityTitle')} />
      <Panel>
        <Tabs>
          <Tabs.ListContainer className="w-full sm:w-80">
            <Tabs.List aria-label={t('activityTitle')}>
              {(['connections', 'history'] as const).map((id) => (
                <Tabs.Tab id={id} key={id}>
                  {t(id)}
                  <Tabs.Indicator />
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs.ListContainer>
          {(['connections', 'history'] as const).map((id) => (
            <Tabs.Panel id={id} key={id}>
              <ActivityTable label={t(id)} rows={data[id]} />
            </Tabs.Panel>
          ))}
        </Tabs>
      </Panel>
    </>
  );
}
