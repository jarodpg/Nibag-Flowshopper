"use client";

import { List, ShowButton, useTable } from "@refinedev/antd";
import { Table } from "antd";
import { useLiveRefresh } from "@/lib/useLiveRefresh";

export default function OrdersListPage() {
  const { tableProps, tableQuery } = useTable({
    resource: "orders",
  });

  const live = useLiveRefresh(tableQuery.refetch);

  return (
    <List title="Commandes">
      <div role="status" aria-live="polite">{live}</div>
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
