"use server";

import { revalidatePath } from "next/cache";
import { createOrder } from "./store";

const keyPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function placeOrder(_previousState, formData) {
  const item = String(formData.get("item") ?? "").trim();
  const quantity = Number(formData.get("quantity"));
  const key = String(formData.get("idempotencyKey") ?? "");

  if (
    !item ||
    item.length > 40 ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 10 ||
    !keyPattern.test(key)
  ) {
    return {
      ok: false,
      message: "Invalid order: item must be 1-40 characters and quantity 1-10.",
    };
  }

  const { order, replayed } = await createOrder({ item, quantity, key });
  revalidatePath("/orders");
  return {
    ok: true,
    message: `${replayed ? "Replayed" : "Created"} order ${order.id}`,
  };
}
