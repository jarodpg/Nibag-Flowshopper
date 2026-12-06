"use client";

import { EditButton, List, useTable } from "@refinedev/antd";
import { Form, Input, Table, Tag } from "antd";
import { useLiveRefresh } from "@/lib/useLiveRefresh";

// Liste des produits : GET /api/bo/products (recherche ?q=, pagination, tri)
export default function ProductsListPage() {
  const { tableProps, tableQuery, searchFormProps } = useTable<{ id: string; stock: number }, never, { q: string }>({
    resource: "products",
    onSearch: ({ q }) => [{ field: "q", operator: "eq", value: q }],
  });

  const live = useLiveRefresh(tableQuery.refetch);

  return (
    <List title="Produits">
      <div role="status" aria-live="polite">{live}</div>
      <Form {...searchFormProps} layout="inline" style={{ marginBottom: 16 }}>
        <Form.Item name="q">
          <Input.Search placeholder="Nom, marque ou id" allowClear onSearch={searchFormProps.form?.submit} />
        </Form.Item>
      </Form>

      <Table {...tableProps} rowKey="id">
        <Table.Column dataIndex="id" title="Id" />
        <Table.Column dataIndex="name" title="Nom" sorter />
        <Table.Column dataIndex="brand" title="Marque" />
        <Table.Column dataIndex="category" title="Catégorie" sorter />
        <Table.Column dataIndex="price_bells" title="Prix" sorter />
        <Table.Column
          dataIndex="stock"
          title="Stock"
          sorter
          render={(stock: number) => (stock < 10 ? <Tag color={stock === 0 ? "red" : "orange"}>{stock}</Tag> : stock)}
        />
        <Table.Column
          title="Modifier"
          render={(_, r: { id: string }) => <EditButton hideText size="small" recordItemId={r.id} />}
        />
      </Table>
    </List>
  );
}
