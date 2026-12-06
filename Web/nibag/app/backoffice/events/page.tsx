"use client";

import { List, useTable } from "@refinedev/antd";
import { Select, Space, Switch, Table, Tag } from "antd";
import { useLiveRefresh } from "@/lib/useLiveRefresh";

const STATUS = {
  pending: { label: "en attente", color: "default" },
  sent: { label: "envoyé", color: "green" },
  rejected: { label: "rejeté (contrat)", color: "orange" },
  failed: { label: "échoué", color: "red" },
} as const;

type Event = { id: number; status: keyof typeof STATUS; simulated: boolean };

export default function DataFlowPage() {
  const { tableProps, tableQuery, filters, setFilters } = useTable<Event>({ resource: "events", syncWithLocation: false });
  const live = useLiveRefresh(tableQuery.refetch);
  const value = (field: string) => filters.find((f) => "field" in f && f.field === field)?.value;
  const setFilter = (field: string, v: unknown) => setFilters([{ field, operator: "eq", value: v }]);

  return (
    <List title="Flux de données vers le système de recommandation">
      <div role="status" aria-live="polite">{live}</div>
      <Space style={{ marginBottom: 16 }} wrap>
        <Select
          aria-label="Filtrer par statut"
          style={{ width: 200 }}
          value={value("status") ?? ""}
          onChange={(v) => setFilter("status", v)}
          options={[{ value: "", label: "Tous les statuts" }, ...Object.entries(STATUS).map(([k, s]) => ({ value: k, label: s.label }))]}
        />
        <label>
          <Switch checked={value("real") === true} onChange={(v) => setFilter("real", v)} /> Sessions réelles seulement
        </label>
      </Space>

      <Table {...tableProps} rowKey="id" size="small">
        <Table.Column dataIndex="created_at" title="Date" render={(d: string) => new Date(d).toLocaleString("fr-FR")} />
        <Table.Column dataIndex="user_id" title="Villageois" />
        <Table.Column dataIndex="type" title="Événement" />
        <Table.Column dataIndex="feature" title="Fonctionnalité" />
        <Table.Column dataIndex="product_id" title="Produit" />
        <Table.Column dataIndex="simulated" title="Simulé" render={(s: boolean) => (s ? "oui" : "non")} />
        <Table.Column
          dataIndex="status"
          title="Statut"
          render={(s: Event["status"]) => <Tag color={STATUS[s].color}>{STATUS[s].label}</Tag>}
        />
        <Table.Column dataIndex="error" title="Raison" />
      </Table>
    </List>
  );
}
