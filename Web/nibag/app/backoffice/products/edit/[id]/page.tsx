"use client";

import { useParams } from "next/navigation";
import { Edit, useForm } from "@refinedev/antd";
import { Form, Input, InputNumber } from "antd";

// Modifier un produit : PATCH /api/bo/products/<id> (seuls le prix, le stock et la description)
export default function ProductEditPage() {
  const { id } = useParams<{ id: string }>();
  const { formProps, saveButtonProps, query } = useForm<{ name: string }>({ resource: "products", action: "edit", id });

  return (
    <Edit saveButtonProps={saveButtonProps} title={query?.data?.data.name ?? id}>
      <Form {...formProps} layout="vertical">
        <Form.Item label="Prix (clochettes)" name="price_bells" rules={[{ required: true }]}>
          <InputNumber min={0} precision={0} />
        </Form.Item>
        <Form.Item label="Stock" name="stock" rules={[{ required: true }]}>
          <InputNumber min={0} precision={0} />
        </Form.Item>
        <Form.Item label="Description" name="description">
          <Input.TextArea rows={5} maxLength={5000} />
        </Form.Item>
      </Form>
    </Edit>
  );
}
