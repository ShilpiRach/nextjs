import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

// Test fixture store: a JSON file survives reloads on one replica, not restarts or other replicas.
const storePath =
  process.env.ORDER_STORE_PATH ?? path.join(os.tmpdir(), "builder-orders.json");
let queue = Promise.resolve();

async function load() {
  try {
    return JSON.parse(await readFile(/* turbopackIgnore: true */ storePath, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") {
      return { orders: [] };
    }
    throw error;
  }
}

export async function listOrders() {
  await queue;
  return (await load()).orders;
}

export function createOrder({ item, quantity, key }) {
  const run = queue.then(async () => {
    const data = await load();
    const existing = data.orders.find((order) => order.key === key);
    if (existing) {
      return { order: existing, replayed: true };
    }

    const order = {
      id: `ord_${data.orders.length + 1}`,
      key,
      item,
      quantity,
      createdAt: new Date().toISOString(),
      replica: os.hostname(),
    };
    data.orders.push(order);
    await mkdir(/* turbopackIgnore: true */ path.dirname(storePath), { recursive: true });
    await writeFile(/* turbopackIgnore: true */ storePath, JSON.stringify(data));
    return { order, replayed: false };
  });
  queue = run.catch(() => {});
  return run;
}
