import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth/guards";
import { parseClauseDocument } from "@/lib/legal/clause-ast";
import { assessRiskAndLeverage } from "@/lib/legal/risk-leverage";

export const runtime = "nodejs";

const MAX_DOCUMENT_CHARACTERS = 200_000;

export async function POST(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile?.is_approved) {
    return NextResponse.json({ error: "APPROVAL_REQUIRED" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "INVALID_REQUEST_BODY" }, { status: 400 });
  }

  const documentText = typeof body.document_text === "string" ? body.document_text : "";
  if (!documentText.trim()) {
    return NextResponse.json({ error: "DOCUMENT_TEXT_REQUIRED" }, { status: 422 });
  }
  if (documentText.length > MAX_DOCUMENT_CHARACTERS) {
    return NextResponse.json(
      { error: "DOCUMENT_TOO_LARGE", maxCharacters: MAX_DOCUMENT_CHARACTERS },
      { status: 413 },
    );
  }

  const ast = parseClauseDocument(documentText);
  const assessment = assessRiskAndLeverage(ast);
  return NextResponse.json({
    status: "completed",
    engine: assessment.methodology,
    assessment,
  });
}
