import { notificationSchema } from "@/lib/payments/midtrans";
import { body, ok, route } from "@/lib/utils/api";
import { handleMidtransNotification } from "@/services/payments";

/** Midtrans HTTP notification. Authenticity comes from the SHA-512 signature, not from the caller. */
export const POST = route("POST /payments/webhook", async (request) => {
  const { outcome } = await handleMidtransNotification(await body(request, notificationSchema));
  return ok({ outcome });
});
