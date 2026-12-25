import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { rateLimit } from "@/lib/utils/rate-limit";
import { assistantSchema } from "@/lib/validation";
import { advise } from "@/services/assistant";

export const maxDuration = 60;

export const POST = route("POST /travel-assistant/recommend", async (request) => {
  assertSameOrigin(request);
  await rateLimit(request, "assistant", 20, 60);
  const { message, context } = await body(request, assistantSchema);
  return ok(await advise(message, context));
});
