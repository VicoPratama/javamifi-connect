import { signUp } from "@/lib/auth";
import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { rateLimit } from "@/lib/utils/rate-limit";
import { signUpSchema } from "@/lib/validation";

/** Customer accounts only. The role is fixed by a database trigger and cannot be requested here. */
export const POST = route("POST /auth/signup", async (request) => {
  assertSameOrigin(request);
  await rateLimit(request, "signup", 5, 60);
  const { name, email, password } = await body(request, signUpSchema);
  return ok(await signUp(name, email, password), 201);
});
