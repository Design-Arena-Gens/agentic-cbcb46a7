export type KcsChunk = {
  id: string;
  doc_id: string;
  chunk_index: number;
  total_chunks: number;
  text: string;
  source: string;
  created_at: string;
  char_start: number;
  char_end: number;
  overlap: number;
  chunk_size: number;
  tokens_estimate: number;
  tags?: string[];
};

function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    // @ts-ignore
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function estimateTokens(text: string): number {
  // Rough heuristic ~1.3x words
  const words = (text.trim().match(/\S+/g) || []).length;
  return Math.max(1, Math.round(words * 1.3));
}

export function chunkText(
  input: string,
  opts?: { chunkSize?: number; overlap?: number }
): { text: string; start: number; end: number }[] {
  const chunkSize = opts?.chunkSize ?? 1200; // chars
  const overlap = opts?.overlap ?? 150; // chars
  const text = input || "";
  const chunks: { text: string; start: number; end: number }[] = [];
  let i = 0;
  while (i < text.length) {
    const end = Math.min(i + chunkSize, text.length);
    let chunk = text.slice(i, end);
    // Try to end on a sentence boundary if within 120 chars at the end
    if (end < text.length) {
      const window = text.slice(i, Math.min(end + 120, text.length));
      const lastStop = Math.max(window.lastIndexOf(". "), window.lastIndexOf("\n"));
      if (lastStop > chunk.length * 0.6) {
        chunk = window.slice(0, lastStop + 1);
      }
    }
    const actualEnd = i + chunk.length;
    chunks.push({ text: chunk, start: i, end: actualEnd });
    i = Math.max(actualEnd - overlap, i + chunk.length);
    if (i === actualEnd) i++; // safety
  }
  return chunks;
}

export function buildKcs(
  input: string,
  options: { source?: string; tags?: string[]; chunkSize?: number; overlap?: number }
): KcsChunk[] {
  const docId = uuid();
  const parts = chunkText(input, { chunkSize: options.chunkSize, overlap: options.overlap });
  const total = parts.length || 1;
  const createdAt = new Date().toISOString();
  return parts.map((part, idx) => ({
    id: uuid(),
    doc_id: docId,
    chunk_index: idx,
    total_chunks: total,
    text: part.text,
    source: options.source ?? "user",
    created_at: createdAt,
    char_start: part.start,
    char_end: part.end,
    overlap: options.overlap ?? 150,
    chunk_size: options.chunkSize ?? 1200,
    tokens_estimate: estimateTokens(part.text),
    tags: options.tags,
  }));
}

export function serializeKcsJson(chunks: KcsChunk[]): string {
  return JSON.stringify(chunks, null, 2);
}

export function serializeKcsJsonl(chunks: KcsChunk[]): string {
  return chunks.map(c => JSON.stringify(c)).join("\n");
}
