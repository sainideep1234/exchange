import express, { type Request, type Response } from "express";
import { orderInputSchema } from "./zod";
import { Msg } from "./msg";
import { randomUUIDv5, randomUUIDv7 } from "bun";
import { bookWithQty, orderbook } from "./orderbook";

const app = express();
const BASE_ASSET = "BTC";
const QUOTE_ASSET = "USD";
let GLOBAL_TRADE_ID = 0;
app.use(express.json());

app.post("/api/v1/order", (req: Request, res: Response) => {
  const { success, data } = orderInputSchema.safeParse(req.body);
  if (!success) {
    return res.json(Msg.error(false, "enter all fields"));
  }

  const { baseAsset, quoteAsset, quantity, price, kind, type, side } = data;
  if (baseAsset !== BASE_ASSET && quoteAsset !== QUOTE_ASSET) {
    return res.json(Msg.error(false, "you are on diffrent market"));
  }
  const orderId = randomUUIDv7();
  const { status, executedQty, fills } = fillOrder(
    orderId,
    quantity,
    price,
    side,
    kind,
    type,
  );
  if (status === "rejected") {
    return res.json(
      Msg.error(false, "order is rejeected", { orderId, fills, executedQty }),
    );
  }

  res.json(
    Msg.msg(true, "order if fullfilled", { orderId, fills, executedQty }),
  );
});

interface FillOrderReturn {
  status: "rejected" | "accepted";
  fills: Fills[];
  executedQty: number;
}

interface Fills {
  quantity: number;
  price: number;
  tradeId: number;
}
function fillOrder(
  orderId: string,
  quantity: number,
  price: number,
  side: "sell" | "buy",
  kind?: "ioc",
  type?: "limit" | "market",
): FillOrderReturn {
  console.log("took your order");

  let fills: Fills[] = [];
  let executedQty = 0;
  let maxExecutedQty = getFillAmount(quantity, price, side);

  if (kind === "ioc" && maxExecutedQty < quantity) {
    return { status: "rejected", fills, executedQty: maxExecutedQty };
  }

  if (side === "sell") {
    console.log(" buy order");
    orderbook.bids.forEach((o) => {
      if (o.price >= price && quantity > 0) {
        console.log("started matching sell order");
        let maxQty = Math.min(quantity, o.quantity);
        quantity -= maxQty;
        maxExecutedQty += maxQty;
        o.quantity -= maxQty;
        bookWithQty.bids[o.price] = (bookWithQty.bids[o.price] || 0) - maxQty;
        fills.push({
          tradeId: GLOBAL_TRADE_ID++,
          quantity: executedQty,
          price: o.price,
        });
        if (o.quantity === 0) {
          orderbook.bids.splice(orderbook.bids.indexOf(o), 1);
        }
        if (bookWithQty.bids[o.price] === 0) {
          delete bookWithQty.bids[o.price];
        }
      }
    });

    if (quantity !== 0) {
      orderbook.asks.push({ orderId, quantity: quantity, price, side: "ask" });
      console.log("orderbook: ", orderbook);

      bookWithQty.asks[price] = (bookWithQty.asks[price] || 0) + quantity;
      console.log("bookwithQty: ", bookWithQty);
    }
  } else {
    console.log("started buy order");
    orderbook.asks.forEach((o) => {
      console.log("started matching buy order");
      if (o.price <= price && quantity > 0) {
        console.log("started matching buy order");
        let maxQty = Math.min(quantity, o.quantity);
        quantity -= maxQty;
        executedQty += maxQty;
        o.quantity -= maxQty;
        console.log("step 1");

        bookWithQty.bids[o.price] = (bookWithQty.bids[o.price] || 0) - maxQty;
        fills.push({
          quantity: executedQty,
          price: o.price,
          tradeId: GLOBAL_TRADE_ID++,
        });
        if (o.quantity === 0) {
          orderbook.asks.splice(orderbook.asks.indexOf(o), 1);
        }
        if (bookWithQty.asks[o.price] === 0) {
          delete bookWithQty.asks[o.price];
        }
      }
    });
    if (quantity !== 0) {
      console.log("enter into if loop ");

      orderbook.bids.push({ orderId, quantity: quantity, price, side: "bid" });
      console.log("orderbook: ", orderbook);

      bookWithQty.bids[price] = (bookWithQty.bids[price] || 0) + quantity;
      console.log("bookqothqty: ", bookWithQty);
    }
  }

  return {
    executedQty,
    status: "accepted",
    fills,
  };
}

function getFillAmount(
  quantity: number,
  price: number,
  side: "buy" | "sell",
): number {
  let filled = 0;
  if (side === "buy") {
    orderbook.asks.forEach((o) => {
      if (o.price <= price) {
        let qty = Math.min(quantity, o.quantity);
        filled += qty;
      }
    });
  } else {
    orderbook.bids.forEach((o) => {
      if (o.price >= price) {
        let qty = Math.min(quantity, o.quantity);
        filled += qty;
      }
    });
  }
  return filled;
}

app.listen(3000, () => {
  console.log("server si started at port 3000");
});
