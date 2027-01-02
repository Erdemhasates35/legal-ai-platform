import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth/guards";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const ALLOWED_TEMPLATES = new Set(["petition", "response", "appeal", "contract"]);

export async function POST(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "AUTH_REQUIRED" }, { status: 401 });
  if (!profile.is_approved) return NextResponse.json({ error: "APPROVAL_REQUIRED" }, { status: 403 });

  let body: { title?: unknown; content?: unknown; templateKey?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
  const content = typeof body.content === "string" ? body.content.trim() : "";
  const templateKey = typeof body.templateKey === "string" ? body.templateKey : "";
  const bytes = new TextEncoder().encode(content);

  if (!title || !content || !ALLOWED_TEMPLATES.has(templateKey)) {
    return NextResponse.json({ error: "INVALID_DRAFT_INPUT" }, { status: 400 });
  }
  if (bytes.byteLength > 100_000) {
    return NextResponse.json({ error: "DRAFT_TOO_LARGE" }, { status: 413 });
  }

  const supabase = await createServerClient();
  const fileId = crypto.randomUUID();
  const storagePath = profile.id + "/drafts/" + fileId + ".md";
  const originalName = "legal-draft-" + templateKey + "-" + fileId + ".md";

  const { error: uploadError } = await supabase.storage.from("legal-files").upload(storagePath, bytes, {
    contentType: "text/markdown",
    upsert: false,
  });
  if (uploadError) return NextResponse.json({ error: "DRAFT_STORAGE_FAILED" }, { status: 502 });

  const { data: file, error: recordError } = await supabase.from("user_files").insert({
    user_id: profile.id,
    original_name: originalName,
    storage_path: storagePath,
    mime_type: "text/markdown",
    size_bytes: bytes.byteLength,
    category: "general",
    is_private: true,
  }).select("id,original_name,created_at").single();

  if (recordError || !file) {
    await supabase.storage.from("legal-files").remove([storagePath]);
    return NextResponse.json({ error: "DRAFT_RECORD_FAILED" }, { status: 500 });
  }

  return NextResponse.json({ success: true, file, title, templateKey }, { status: 201 });
}
