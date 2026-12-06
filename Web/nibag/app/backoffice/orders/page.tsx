"use client";

import { List, ShowButton, useTable } from "@refinedev/antd";
import { Table } from "antd";

export default function OrdersListPage() {
  const { tableProps } = useTable({
    resource: "orders",
  });

  return (
    <List title="Commandes">
      {/* une ligne = un produit d'une commande : order_id seul n'est pas unique */}
      <Table {...tableProps} rowKey={(r) => `${r.order_id}-${r.product_id}`}>
        <Table.Column dataIndex="order_number" title="N° Commande" sorter />
        <Table.Column dataIndex="order_date" title="Date" sorter />
        <Table.Column dataIndex="user_id" title="Client" />
        <Table.Column dataIndex="product_id" title="Produit" />
        <Table.Column dataIndex="quantity" title="Quantité" sorter />
        <Table.Column
          title="Détail"
          render={(_, r: { order_id: string }) => <ShowButton hideText size="small" recordItemId={r.order_id} />}
        />
      </Table>
    </List>
  );
}
