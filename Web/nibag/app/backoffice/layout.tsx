"use client";
import "@ant-design/v5-patch-for-react-19"; // antd 5 n'est pas encore compatible React 19 sans ce correctif

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Refine } from "@refinedev/core";
import routerProvider from "@refinedev/nextjs-router";
import dataProvider from "@refinedev/simple-rest";
import {
  ThemedLayout,
  ThemedTitle,
  useNotificationProvider,
  RefineThemes,
} from "@refinedev/antd";
import { ConfigProvider, App as AntdApp } from "antd";
import { DashboardOutlined, ShoppingCartOutlined, ShopOutlined, UserOutlined } from "@ant-design/icons";
import "@refinedev/antd/dist/reset.css";

export default function BackofficeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user?.isAdmin) setRole(data.user.role);
        else router.replace("/");
      })
      .catch(() => router.replace("/"));
  }, [router]);

  if (!role) return <div>Vérification admin...</div>;

  return (
    <ConfigProvider theme={RefineThemes.Green}>
      <AntdApp>
        <Refine
          routerProvider={routerProvider}
          dataProvider={dataProvider("/api/bo")}
          notificationProvider={useNotificationProvider}
          resources={[
            {
              name: "dashboard",
              list: "/backoffice",
              meta: { label: "Statistiques", icon: <DashboardOutlined /> },
            },
            {
              name: "orders",
              list: "/backoffice/orders",
              show: "/backoffice/orders/show/:id",
              meta: { label: "Commandes", icon: <ShoppingCartOutlined /> },
            },
            {
              name: "products",
              list: "/backoffice/products",
              edit: role === "admin" ? "/backoffice/products/edit/:id" : undefined,
              meta: { label: "Produits", icon: <ShopOutlined /> },
            },
          ].concat(role === "admin" ? [
            {
              name: "users",
              list: "/backoffice/users",
              show: "/backoffice/users/show/:id",
              meta: { label: "Villageois", icon: <UserOutlined /> },
            }
          ] : [])}
        >
          {/*theme par defaut*/}
          <ThemedLayout Title={({ collapsed }) => <ThemedTitle collapsed={collapsed} text="NIBAG Admin" />}>
            {children}
          </ThemedLayout>
        </Refine>
      </AntdApp>
    </ConfigProvider>
  );
}
