/** Embed bounded image data so logo failures never prevent a job preview. */
export async function ogLogoData(url: string | undefined): Promise<string | undefined> {
  if (!url || !/^https?:\/\//i.test(url)) return;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
    const type = response.headers.get("content-type")?.split(";")[0];
    if (!response.ok || !type || !["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(type)) return;
    if (Number(response.headers.get("content-length")) > 512000) return;
    const reader = response.body?.getReader();
    if (!reader) return;
    const chunks: Uint8Array[] = [];
    let length = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > 512000) { await reader.cancel(); return; }
      chunks.push(value);
    }
    return `data:${type};base64,${Buffer.concat(chunks).toString("base64")}`;
  } catch { return; }
}
