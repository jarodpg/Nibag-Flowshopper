"use client";

import { useCustom } from "@refinedev/core";
import { useLiveRefresh } from "@/lib/useLiveRefresh";
import { Card, Col, Row, Statistic, Table, Tag } from "antd";
import { BellOutlined } from "@ant-design/icons";

type Stats = {
  orders: number;
  revenue: number;
  customers: number;
  byMonth: { month: string; orders: number; revenue: number }[];
  topProducts: { id: string; name: string; sold: number }[];
  worstProducts: { id: string; name: string; sold: number }[];
  lowStock: { id: string; name: string; category: string; stock: number }[];
  lowStockThreshold: number;
};

// Tableau de bord : tous les KPI viennent de GET /api/bo/stats
export default function DashboardPage() {
  const { query, result } = useCustom<Stats>({ url: "/api/bo/stats", method: "get" });
  const stats = result.data;
  const live = useLiveRefresh(query.refetch);

  if (query.isLoading || !stats) return <Card loading />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div role="status" aria-live="polite">{live}</div>
      <Row gutter={16}>
        <Col span={8}>
          <Card><Statistic title="Commandes" value={stats.orders} /></Card>
        </Col>
        <Col span={8}>
          <Card><Statistic title="Chiffre d'affaires" value={stats.revenue} suffix={<BellOutlined />} /></Card>
        </Col>
        <Col span={8}>
          <Card><Statistic title="Clients" value={stats.customers} /></Card>
        </Col>
      </Row>

      <Card title={`Alertes : stock inférieur à ${stats.lowStockThreshold} (${stats.lowStock.length} produits)`}>
        <Table dataSource={stats.lowStock} rowKey="id" size="small" pagination={{ pageSize: 5 }}>
          <Table.Column dataIndex="id" title="Id" />
          <Table.Column dataIndex="name" title="Produit" />
          <Table.Column dataIndex="category" title="Catégorie" />
          <Table.Column
            dataIndex="stock"
            title="Stock"
            render={(stock: number) => <Tag color={stock === 0 ? "red" : "orange"}>{stock}</Tag>}
          />
        </Table>
      </Card>

      <Row gutter={16}>
        <Col span={12}>
          <Card title="Ventes par mois">
            <Table dataSource={stats.byMonth} rowKey="month" size="small" pagination={false}>
              <Table.Column dataIndex="month" title="Mois" />
              <Table.Column dataIndex="orders" title="Commandes" />
              <Table.Column dataIndex="revenue" title="Chiffre d'affaires" render={(v: number) => v.toLocaleString("fr-FR")} />
            </Table>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="Top 10 des produits vendus">
            <Table dataSource={stats.topProducts} rowKey="id" size="small" pagination={false}>
              <Table.Column dataIndex="name" title="Produit" />
              <Table.Column dataIndex="sold" title="Quantité vendue" />
            </Table>
          </Card>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Card title="10 produits les moins vendus">
            <Table dataSource={stats.worstProducts} rowKey="id" size="small" pagination={false}>
              <Table.Column dataIndex="name" title="Produit" />
              <Table.Column dataIndex="sold" title="Quantité vendue" />
            </Table>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="Signalés en rupture au système de recommandation">
            <Table dataSource={stats.lowStock.filter((p) => p.stock === 0)} rowKey="id" size="small" pagination={{ pageSize: 5 }}>
              <Table.Column dataIndex="id" title="Id" />
              <Table.Column dataIndex="name" title="Produit" />
            </Table>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
