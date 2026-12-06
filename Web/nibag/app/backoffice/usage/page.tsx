"use client";

import { useState } from "react";
import { useCustom } from "@refinedev/core";
import { Card, Switch, Table, Tag } from "antd";
import { useLiveRefresh } from "@/lib/useLiveRefresh";

type Usage = {
  flow: { status: string; count: number }[];
  reco: { feature: string; shown: number; clicked: number; added: number; dismissed: number }[];
  store: { feature: string; uses: number; villagers: number }[];
};

export default function UsagePage() {
  const [real, setReal] = useState(false);
  const { query, result } = useCustom<Usage>({ url: "/api/bo/usage", method: "get", config: { query: { real } } });
  const live = useLiveRefresh(query.refetch);
  const usage = result.data;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div role="status" aria-live="polite">{live}</div>
      <label>
        <Switch checked={real} onChange={setReal} /> Exclure les sessions simulées
      </label>

      <Card title="Recommandations : utilisation par fonctionnalité" loading={query.isLoading}>
        <Table dataSource={usage?.reco} rowKey="feature" size="small" pagination={false}>
          <Table.Column dataIndex="feature" title="Fonctionnalité" />
          <Table.Column dataIndex="shown" title="Affichées" />
          <Table.Column dataIndex="clicked" title="Cliquées" />
          <Table.Column dataIndex="added" title="Ajoutées au panier" />
          <Table.Column dataIndex="dismissed" title="Écartées" />
        </Table>
      </Card>

      <Card title="Fonctionnalités du site" loading={query.isLoading}>
        <Table dataSource={usage?.store} rowKey="feature" size="small" pagination={false}>
          <Table.Column dataIndex="feature" title="Fonctionnalité" />
          <Table.Column dataIndex="uses" title="Utilisations" />
          <Table.Column dataIndex="villagers" title="Villageois l'ayant découverte" />
          <Table.Column
            dataIndex="uses"
            key="state"
            title="État"
            render={(uses: number) => (uses === 0 ? <Tag color="red">jamais utilisée</Tag> : <Tag color="green">utilisée</Tag>)}
          />
        </Table>
      </Card>
    </div>
  );
}
