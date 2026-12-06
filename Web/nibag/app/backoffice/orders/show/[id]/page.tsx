"use client";

import { useParams } from "next/navigation";
import { Show } from "@refinedev/antd";
import { useShow } from "@refinedev/core";
import { Descriptions, Table } from "antd";

type Order = {
  order_id: string;
  user_id: string;
  order_number: number;
  order_date: string;
  total: number;
  items: { product_id: string; name: string; quantity: number; price_bells: number }[];
};

// Détail d'une commande : GET /api/bo/orders/<id>
export default function OrderShowPage() {
  const { id } = useParams<{ id: string }>();
  const { query, result: order } = useShow<Order>({ resource: "orders", id });

  return (
    <Show goBack={false} isLoading={query.isLoading} title={`Commande ${id}`}>
      {order && (
        <>
          <Descriptions bordered column={2} size="small">
            <Descriptions.Item label="N° Commande">{order.order_number}</Descriptions.Item>
            <Descriptions.Item label="Date">{new Date(order.order_date).toLocaleDateString("fr-FR")}</Descriptions.Item>
            <Descriptions.Item label="Client">{order.user_id}</Descriptions.Item>
            <Descriptions.Item label="Total">{order.total} clochettes</Descriptions.Item>
          </Descriptions>

          <Table dataSource={order.items} rowKey="product_id" size="small" pagination={false} style={{ marginTop: 16 }}>
            <Table.Column dataIndex="product_id" title="Id" />
            <Table.Column dataIndex="name" title="Produit" />
            <Table.Column dataIndex="quantity" title="Quantité" />
            <Table.Column dataIndex="price_bells" title="Prix unitaire" />
          </Table>
        </>
      )}
    </Show>
  );
}
