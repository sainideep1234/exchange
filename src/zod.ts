import z from "zod"

export const orderInputSchema = z.object({
    baseAsset:z.string(),
    quoteAsset:z.string(),
    quantity:z.number(),
    price:z.number(),
    side:z.enum(["sell" , "buy"]),
    type:z.enum(["limit" , "market"]).optional(),
    kind:z.enum(["ioc"]).optional()
})