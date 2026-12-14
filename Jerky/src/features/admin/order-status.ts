export const orderStatuses = ["NEW", "IN_PROCESS", "READY", "PACKING", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

export type OrderStatusName = (typeof orderStatuses)[number];

export function isOrderStatus(value: string): value is OrderStatusName {
  return (orderStatuses as readonly string[]).includes(value);
}

export const orderStatusTone: Record<OrderStatusName, string> = {
  // Two colours only: new work is solid, work in hand is tinted, finished work is outlined.
  NEW: "bg-linen text-graphite",
  IN_PROCESS: "bg-linen/20 text-linen",
  READY: "bg-linen/20 text-linen",
  PACKING: "bg-linen/20 text-linen",
  SHIPPED: "bg-linen/10 text-linen",
  DELIVERED: "text-linen/70 ring-1 ring-inset ring-linen/25",
  CANCELLED: "text-linen/50 line-through ring-1 ring-inset ring-linen/15",
};
