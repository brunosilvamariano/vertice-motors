import "server-only";
import { put, del } from "@vercel/blob";
import { mkdir, writeFile, readFile, unlink } from "node:fs/promises";
import { join } from "node:path";
const directory = join(process.cwd(), ".data", "photos");
export async function storePhoto(id: string, bytes: Buffer) {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`vehicles/${id}.webp`, bytes, {
      access: "public",
      contentType: "image/webp",
      addRandomSuffix: false,
    });
    return { key: blob.pathname, url: blob.url };
  }
  if (process.env.NODE_ENV === "production")
    throw new Error(
      "Configure BLOB_READ_WRITE_TOKEN para armazenar fotos em produção.",
    );
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, `${id}.webp`), bytes, { flag: "wx" });
  return { key: `${id}.webp`, url: "local" };
}
export async function readPhoto(key: string, url: string) {
  if (!/^(vehicles\/)?[a-f0-9-]+\.webp$/.test(key))
    throw new Error("Identificador de foto inválido.");
  if (url === "local") {
    if (process.env.NODE_ENV === "production")
      throw new Error("Foto local indisponível.");
    return readFile(join(directory, key));
  }
  const location = new URL(url);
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
    if (process.env.NODE_ENV !== "production" && /^[a-f0-9-]+\.webp$/.test(key))
      await unlink(join(directory, key));
  } else await del(url);
}
