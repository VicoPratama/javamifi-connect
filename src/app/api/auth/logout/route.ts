import { signOut } from "@/lib/auth";
import { assertSameOrigin, ok, route } from "@/lib/utils/api";

export const POST = route("POST /auth/logout", async (request) => {
  assertSameOrigin(request);
  await signOut();
  return ok({ status: "signed_out" });
});
