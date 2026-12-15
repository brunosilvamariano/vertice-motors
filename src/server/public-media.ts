import "server-only";
import { readPhoto } from "./photo-storage";
export async function photoResponse(
  photo: { storage_key: string; storage_url: string } | undefined,
) {
  if (!photo) return new Response(null, { status: 404 });
  const bytes = await readPhoto(photo.storage_key, photo.storage_url);
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
