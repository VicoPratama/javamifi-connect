import type { FulfillmentStatus, PaymentStatus } from "@/types";
import { Badge, type Tone } from "./badge";

const PAYMENT: Record<PaymentStatus, [string, Tone]> = {
  pending: ["Awaiting payment", "warning"], challenge: ["Under review", "warning"], paid: ["Paid", "success"], failed: ["Declined", "danger"],
  expired: ["Expired", "neutral"], cancelled: ["Cancelled", "neutral"], refunded: ["Refunded", "neutral"],
};
const FULFILLMENT: Record<FulfillmentStatus, [string, Tone]> = {
  unfulfilled: ["Not started", "neutral"], processing: ["Preparing", "soft"], ready: ["Ready", "success"], shipped: ["Shipped", "soft"],
  completed: ["Completed", "success"], cancelled: ["Cancelled", "neutral"],
};
export const paymentLabel = (s: PaymentStatus) => PAYMENT[s][0];
export const fulfillmentLabel = (s: FulfillmentStatus) => FULFILLMENT[s][0];
export const PaymentBadge = ({ status }: { status: PaymentStatus }) => <Badge tone={PAYMENT[status][1]}>{PAYMENT[status][0]}</Badge>;
export const FulfillmentBadge = ({ status }: { status: FulfillmentStatus }) => <Badge tone={FULFILLMENT[status][1]}>{FULFILLMENT[status][0]}</Badge>;
