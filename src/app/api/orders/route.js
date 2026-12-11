import { listOrders } from "../../orders/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const orders = await listOrders();
  return Response.json({
    count: orders.length,
    orders: orders.map(({ id, item, quantity, replica }) => ({ id, item, quantity, replica })),
  });
}
