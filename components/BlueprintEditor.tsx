"use client";

import React from "react";
import { buildKcs, serializeKcsJson, serializeKcsJsonl } from "../lib/chunking";
import { downloadFile, safeLocalStorageGet, safeLocalStorageSet } from "../lib/storage";

function toMarkdown(ir: string): string {
  const lines = (ir || "").replace(/\r\n/g, "\n").split("\n");
  const out: string[] = ["# Instructional Ruleset", ""];
  for (const line of lines) {
    const l = line.trimEnd();
    if (l === "") { out.push(""); continue; }
    if (/^\d+\./.test(l) || /^[-*]\s+/.test(l)) { out.push(l); continue; }
    const kv = l.match(/^([A-Za-z][A-Za-z0-9 _-]{1,40}):\s*(.+)$/);
    if (kv) { out.push(`**${kv[1]}**: ${kv[2]}`); continue; }
    if (/^[A-Z0-9 _-]{5,}$/.test(l)) { out.push("## " + l.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())); continue; }
    out.push(l);
  }
  return out.join("\n");
}

export default function BlueprintEditor() {
  const [irRaw, setIrRaw] = React.useState<string>(() => safeLocalStorageGet("irRaw", ""));
  const [kcsRaw, setKcsRaw] = React.useState<string>(() => safeLocalStorageGet("kcsRaw", ""));
  const [format, setFormat] = React.useState<"json" | "jsonl">(() => safeLocalStorageGet("kcsFormat", "json"));
  const [chunkSize, setChunkSize] = React.useState<number>(() => safeLocalStorageGet("kcsChunkSize", 1200));
  const [overlap, setOverlap] = React.useState<number>(() => safeLocalStorageGet("kcsOverlap", 150));

  React.useEffect(() => {
    safeLocalStorageSet("irRaw", irRaw);
  }, [irRaw]);
  React.useEffect(() => {
    safeLocalStorageSet("kcsRaw", kcsRaw);
  }, [kcsRaw]);
  React.useEffect(() => {
    safeLocalStorageSet("kcsFormat", format);
  }, [format]);
  React.useEffect(() => {
    safeLocalStorageSet("kcsChunkSize", chunkSize);
  }, [chunkSize]);
  React.useEffect(() => {
    safeLocalStorageSet("kcsOverlap", overlap);
  }, [overlap]);

  function saveIrMarkdown() {
    const md = toMarkdown(irRaw);
    safeLocalStorageSet("irMarkdown", md);
    downloadFile("instructional-ruleset.md", "text/markdown;charset=utf-8", md);
  }

  function exportKcs() {
    const chunks = buildKcs(kcsRaw, { chunkSize, overlap, source: "user", tags: ["kcs"] });
    safeLocalStorageSet("kcsChunks", chunks);
    if (format === "json") {
      downloadFile("kcs.json", "application/json;charset=utf-8", serializeKcsJson(chunks));
    } else {
      downloadFile("kcs.jsonl", "application/json;charset=utf-8", serializeKcsJsonl(chunks));
    }
  }

  function onUploadIr(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then(text => {
      // Accept either markdown or plain text; keep as raw
      setIrRaw(text);
    });
    e.currentTarget.value = "";
  }

  function onUploadKcs(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then(text => {
      try {
        // Try JSON first
        const parsed = JSON.parse(text);
        // If it's an array of chunks, reconstruct raw by concatenating
        if (Array.isArray(parsed)) {
          const combined = parsed.map((c: any) => c.text ?? "").join("\n\n");
          setKcsRaw(combined);
        } else {
          setKcsRaw(text);
        }
      } catch {
        // Try JSONL lines
        const lines = text.split(/\n+/).filter(Boolean);
        try {
          const items = lines.map(l => JSON.parse(l));
          const combined = items.map((c: any) => c.text ?? "").join("\n\n");
          setKcsRaw(combined);
        } catch {
          // Fallback: treat as plain text
          setKcsRaw(text);
        }
      }
    });
    e.currentTarget.value = "";
  }

  return (
    <div className="stack">
      <div className="card" style={{ background: "#f8fafc" }}>
        <div className="section-title">Instructional Rulesets (IR)</div>
        <div className="stack">
          <textarea
            placeholder="Paste your model persona/behavior and rulesets here..."
            value={irRaw}
            onChange={e => setIrRaw(e.target.value)}
          />
          <div className="row">
            <button className="button" onClick={saveIrMarkdown}>Save IR as Markdown</button>
            <label className="button ghost" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              Upload IR
              <input type="file" accept=".txt,.md" onChange={onUploadIr} style={{ display: "none" }} />
            </label>
          </div>
        </div>
      </div>

      <div className="card" style={{ background: "#f8fafc" }}>
        <div className="section-title">Knowledge Compendium Synthesis (KCS)</div>
        <div className="stack">
          <textarea
            placeholder="Paste your knowledge compendium text here..."
            value={kcsRaw}
            onChange={e => setKcsRaw(e.target.value)}
          />
          <div className="flex" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
            <div className="row" style={{ flexWrap: "wrap" }}>
              <label className="helper">Chunk size (chars)
                <input type="number" min={200} max={8000} value={chunkSize} onChange={e => setChunkSize(Number(e.target.value || 0))} />
              </label>
              <label className="helper">Overlap (chars)
                <input type="number" min={0} max={2000} value={overlap} onChange={e => setOverlap(Number(e.target.value || 0))} />
              </label>
              <div className="row" style={{ alignItems: "center" }}>
                <label className="helper">Format</label>
                <label className="helper" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <input type="radio" name="fmt" checked={format === "json"} onChange={() => setFormat("json")} /> JSON
                </label>
                <label className="helper" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <input type="radio" name="fmt" checked={format === "jsonl"} onChange={() => setFormat("jsonl")} /> JSONL
                </label>
              </div>
            </div>
            <div className="row">
              <button className="button" onClick={exportKcs}>Chunk & Export</button>
              <label className="button ghost" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                Upload KCS
                <input type="file" accept=".txt,.json,.jsonl,.md" onChange={onUploadKcs} style={{ display: "none" }} />
              </label>
            </div>
          </div>
          <div className="helper">KCS export adds chunk metadata for mapping; IR export is just Markdown conversion.</div>
        </div>
      </div>
    </div>
  );
}
