interface order {
  quantity: number;
  price: number;
  orderId: string;
}
interface Bids extends order {
  side: "bid";
}

interface Asks extends order {
  side: "ask";
}

interface Orderbook {
  asks: Asks[];
  bids: Bids[];
}

export const orderbook: Orderbook = {
  asks: [],
  bids: [],
};

export const bookWithQty: {
  asks: { [price: number]: number };
  bids: { [price: number]: number };
} = {
  asks: {},
  bids: {},
};
