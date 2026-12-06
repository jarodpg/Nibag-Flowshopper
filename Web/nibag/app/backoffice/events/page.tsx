"use client";

import { useCallback } from "react";
import { List, useTable } from "@refinedev/antd";
import { useCustom } from "@refinedev/core";
import { Card, Col, Row, Select, Space, Statistic, Switch, Table, Tag } from "antd";
import { useLiveRefresh } from "@/lib/useLiveRefresh";

const STATUS = {
  pending: { label: "en attente", color: "default" },
  sent: { label: "envoyé", color: "green" },
  rejected: { label: "rejeté (contrat)", color: "orange" },
  failed: { label: "échoué", color: "red" },
} as const;

type Event = { id: number; status: keyof typeof STATUS; simulated: boolean };
type Summary = { service: string; flow: { status: keyof typeof STATUS; count: number }[] };

export default function DataFlowPage() {
  const { tableProps, tableQuery, filters, setFilters } = useTable<Event>({ resource: "events", syncWithLocation: false });
  const real = filters.some((f) => "field" in f && f.field === "real" && f.value === true);
  const { query: summaryQuery, result: summary } = useCustom<Summary>({
    url: "/api/bo/usage",
    method: "get",
    config: { query: { real } },
  });
  const { refetch: refetchTable } = tableQuery;
  const { refetch: refetchSummary } = summaryQuery;
  const refresh = useCallback(() => {
    refetchTable();
    refetchSummary();
  }, [refetchTable, refetchSummary]);
  const live = useLiveRefresh(refresh);
  const count = (status: keyof typeof STATUS) => summary.data?.flow?.find((f) => f.status === status)?.count ?? 0;
  const value = (field: string) => filters.find((f) => "field" in f && f.field === field)?.value;
  const setFilter = (field: string, v: unknown) => setFilters([{ field, operator: "eq", value: v }]);

  return (
    <List title="Flux de données vers le système de recommandation">
      <div role="status" aria-live="polite">{live}</div>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col xs={24} md={8}>
          <Card>
            <Statistic
              title="Service de recommandation"
              value={summary.data?.service ?? "…"}
              valueStyle={{ color: summary.data?.service === "disponible" ? "#2B571C" : "#861B28" }}
            />
          </Card>
        </Col>
        {(Object.keys(STATUS) as (keyof typeof STATUS)[]).map((status) => (
          <Col xs={12} md={4} key={status}>
            <Card><Statistic title={STATUS[status].label} value={count(status)} /></Card>
          </Col>
        ))}
      </Row>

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
