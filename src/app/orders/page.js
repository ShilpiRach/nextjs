import { listOrders } from "./store";
import { OrderForm } from "./order-form";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const orders = await listOrders();

  return (
    <main className="shell">
      <h1>Durable server action</h1>
      <OrderForm initialKey={crypto.randomUUID()} />
      <h2>Stored orders ({orders.length})</h2>
      <ul>
        {orders.map((order) => (
          <li key={order.id}>
            {order.id}: {order.quantity} x {order.item}
          </li>
        ))}
      </ul>
      <a href="/">Return home</a>
    </main>
  );
}
