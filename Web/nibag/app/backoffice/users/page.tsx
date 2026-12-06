"use client";

import { List, ShowButton, useTable } from "@refinedev/antd";
import { useUpdate } from "@refinedev/core";
import { Form, Input, Select, Table } from "antd";

type User = { id: string; role: string };

const ROLES = ["villageois", "analyste", "admin"].map((role) => ({ value: role, label: role }));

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
          dataIndex="role"
          title="Rôle"
          sorter
          render={(role: string, r: User) => (
            <Select
              value={role}
              options={ROLES}
              aria-label={`Rôle de ${r.id}`}
              style={{ width: 130 }}
              onChange={(value) => mutate({ resource: "users", id: r.id, values: { role: value } })}
            />
          )}
        />
        <Table.Column title="Données" render={(_, r: User) => <ShowButton hideText size="small" recordItemId={r.id} />} />
      </Table>
    </List>
  );
}
