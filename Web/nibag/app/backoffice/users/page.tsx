"use client";

import { List, ShowButton, useTable } from "@refinedev/antd";
import { useUpdate } from "@refinedev/core";
import { Form, Input, Switch, Table } from "antd";

type User = { id: string; is_admin: boolean };

// Liste des clients : GET /api/bo/users
export default function UsersListPage() {
  const { tableProps, searchFormProps } = useTable<User, never, { q: string }>({
    resource: "users",
    onSearch: ({ q }) => [{ field: "q", operator: "eq", value: q }],
  });
  const { mutate } = useUpdate();

  return (
    <List title="Villageois">
      <Form {...searchFormProps} layout="inline" style={{ marginBottom: 16 }}>
        <Form.Item name="q">
          <Input.Search placeholder="Id du villageois" allowClear onSearch={searchFormProps.form?.submit} />
        </Form.Item>
      </Form>

      <Table {...tableProps} rowKey="id">
        <Table.Column dataIndex="id" title="Id" sorter />
        <Table.Column dataIndex="declared_diets" title="Régimes" />
        <Table.Column dataIndex="declared_allergens" title="Allergènes" />
        <Table.Column dataIndex="favorite_categories" title="Rayons préférés" />
        <Table.Column
          dataIndex="is_admin"
          title="Admin"
          sorter
          render={(isAdmin: boolean, r: User) => (
            <Switch
              checked={isAdmin}
              onChange={(checked) => mutate({ resource: "users", id: r.id, values: { is_admin: checked } })}
            />
          )}
        />
        <Table.Column title="Données" render={(_, r: User) => <ShowButton hideText size="small" recordItemId={r.id} />} />
      </Table>
    </List>
  );
}
