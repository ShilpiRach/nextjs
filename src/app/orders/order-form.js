"use client";

import { useActionState, useState } from "react";
import { placeOrder } from "./actions";

export function OrderForm({ initialKey }) {
  const [key, setKey] = useState(initialKey);
  const [state, formAction, pending] = useActionState(placeOrder, {
    ok: false,
    message: "",
  });

  return (
    <>
      <form action={formAction}>
        <input type="hidden" name="idempotencyKey" value={key} />
        <label htmlFor="item">Item</label>
        <input id="item" name="item" maxLength={60} />
        <label htmlFor="quantity">Quantity</label>
        <input id="quantity" name="quantity" type="number" defaultValue={1} />
        <button type="submit" disabled={pending}>
          {pending ? "Submitting..." : "Place order"}
        </button>
      </form>
      <button type="button" onClick={() => setKey(crypto.randomUUID())}>
        Use new idempotency key
      </button>
      {state.message ? (
        <p className="result" role="status" data-ok={state.ok}>
          {state.message}
        </p>
      ) : null}
    </>
  );
}
