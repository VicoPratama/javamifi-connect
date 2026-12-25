import { requireAdmin } from "@/lib/auth";
import { ApiError, assertSameOrigin, ok, route } from "@/lib/utils/api";
import { storeImage } from "@/lib/utils/uploads";

export const POST = route("POST /admin/uploads", async (request) => {
  assertSameOrigin(request);
  await requireAdmin();
  const file = (await request.formData()).get("file");
  if (!(file instanceof File)) throw new ApiError(400, "FILE_REQUIRED", "Choose an image to upload.");
  return ok({ url: await storeImage(file) }, 201);
});
