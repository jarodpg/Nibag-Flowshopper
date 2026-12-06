import { Suspense } from "react";
import OrderStatus from "./OrderStatus";

type Props = { params: Promise<{ id: string }> };

async function OrderContent({ params }: Props) {
  const { id } = await params;
  return <OrderStatus id={id} />;
}

export default function CommandePage({ params }: Props) {
  return (
    <Suspense>
      <OrderContent params={params} />
    </Suspense>
  );
}
