"use client";

import { useParams } from "next/navigation";
import { Show } from "@refinedev/antd";
import { useShow } from "@refinedev/core";
import { Descriptions, Table } from "antd";

type Villager = {
  id: string;
  declared_diets: string | null;
  declared_allergens: string | null;
  favorite_categories: string | null;
  purchases: { order_id: string; order_number: number; order_date: string; items: number; total: number }[];
};

export default function VillagerShowPage() {
  const { id } = useParams<{ id: string }>();
  const { query, result: villager } = useShow<Villager>({ resource: "users", id });

  return (
    <Show isLoading={query.isLoading} title={`Villageois ${id}`}>
      {villager && (
        <>
          <Descriptions bordered column={1} size="small" title="Préférences déclarées">
            <Descriptions.Item label="Régimes">{villager.declared_diets ?? "Aucun"}</Descriptions.Item>
            <Descriptions.Item label="Allergènes">{villager.declared_allergens ?? "Aucun"}</Descriptions.Item>
            <Descriptions.Item label="Rayons préférés">{villager.favorite_categories ?? "Aucun"}</Descriptions.Item>
          </Descriptions>

          <Table
            dataSource={villager.purchases}
            rowKey="order_id"
            size="small"
            pagination={{ pageSize: 10 }}
            title={() => `Achats (${villager.purchases.length} commandes)`}
            style={{ marginTop: 16 }}
          >
            <Table.Column dataIndex="order_number" title="N°" />
            <Table.Column dataIndex="order_date" title="Date" render={(d: string) => new Date(d).toLocaleDateString("fr-FR")} />
            <Table.Column dataIndex="items" title="Articles" />
            <Table.Column dataIndex="total" title="Total (clochettes)" render={(v: number) => v.toLocaleString("fr-FR")} />
          </Table>
        </>
      )}
    </Show>
  );
}
