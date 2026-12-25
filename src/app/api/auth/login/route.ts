import { signIn } from "@/lib/auth";
import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { rateLimit } from "@/lib/utils/rate-limit";
import { loginSchema } from "@/lib/validation";

export const POST = route("POST /auth/login", async (request) => {
  assertSameOrigin(request);
  await rateLimit(request, "login", 8, 60);
  const { email, password } = await body(request, loginSchema);
  await signIn(email, password);
  return ok({ status: "signed_in" });
});
