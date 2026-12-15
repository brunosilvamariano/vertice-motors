import "server-only";
import { put, del, get } from "@vercel/blob";
import { mkdir, writeFile, readFile, unlink } from "node:fs/promises";
import { join } from "node:path";
const directory = join(process.cwd(), ".data", "photos");
export async function storePhoto(id: string, bytes: Buffer, companyId: string) {
  const key = `companies/${companyId}/vehicles/${id}.webp`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(key, bytes, {
      access: "private",
      contentType: "image/webp",
      addRandomSuffix: false,
    });
    return { key: blob.pathname, url: blob.url };
  }
  if (process.env.NODE_ENV === "production")
    throw new Error(
      "Configure BLOB_READ_WRITE_TOKEN para armazenar fotos em produção.",
    );
  await mkdir(join(directory, "companies", companyId, "vehicles"), {
    recursive: true,
  });
  await writeFile(join(directory, key), bytes, { flag: "wx" });
  return { key, url: "local" };
}
export async function readPhoto(key: string, url: string) {
  if (
    !/^(companies\/[a-f0-9-]+\/vehicles\/|vehicles\/)?[a-f0-9-]+\.webp$/.test(
      key,
    )
  )
    throw new Error("Identificador de foto inválido.");
  if (url === "local") {
    if (process.env.NODE_ENV === "production")
      throw new Error("Foto local indisponível.");
    return readFile(join(directory, key));
  }
  const location = new URL(url);
  if (
    location.protocol === "https:" &&
    location.hostname.endsWith(".private.blob.vercel-storage.com")
  ) {
    const result = await get(url, { access: "private", useCache: false });
    if (!result || result.statusCode !== 200)
      throw new Error("Foto indisponível.");
    return Buffer.from(await new Response(result.stream).arrayBuffer());
  }
  if (
    location.protocol !== "https:" ||
    !location.hostname.endsWith(".public.blob.vercel-storage.com")
  )
    throw new Error("Armazenamento de foto inválido.");
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error("Foto temporariamente indisponível.");
  return Buffer.from(await response.arrayBuffer());
}
export async function removeStoredPhoto(key: string, url: string) {
  if (url === "local") {
    if (
      process.env.NODE_ENV !== "production" &&
      /^(companies\/[a-f0-9-]+\/vehicles\/)?[a-f0-9-]+\.webp$/.test(key)
    )
      await unlink(join(directory, key));
  } else await del(url);
}
