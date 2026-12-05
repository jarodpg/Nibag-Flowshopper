"use client";

import { List, useTable } from "@refinedev/antd";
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
    <List title="Clients">
      <Form {...searchFormProps} layout="inline" style={{ marginBottom: 16 }}>
        <Form.Item name="q">
          <Input.Search placeholder="Id, email, prénom ou nom" allowClear onSearch={searchFormProps.form?.submit} />
        </Form.Item>
      </Form>

      <Table {...tableProps} rowKey="id">
        <Table.Column dataIndex="id" title="Id" />
        <Table.Column dataIndex="email" title="Email" sorter />
        <Table.Column dataIndex="first_name" title="Prénom" sorter />
        <Table.Column dataIndex="last_name" title="Nom" sorter />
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
      </Table>
    </List>
  );
}
