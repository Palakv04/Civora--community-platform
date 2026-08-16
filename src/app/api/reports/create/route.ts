import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/rbac";
import { ReportCreateSchema } from "@/lib/validation/report.schema";
import { createReport } from "@/utils/db/actions";

export async function POST(req: NextRequest) {
  // 1. Enforce Authentication
  const auth = requireAuth(req);
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await req.json();

    // 2. Validate input schema with Zod
    const parsed = ReportCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { location, category, amount, imageUrl } = parsed.data;
    const report = await createReport(
      auth.user.id,
      location,
      category,
      amount,
      imageUrl
    );

    return NextResponse.json({
      success: true,
      report,
    });
  } catch (error) {
    console.error("[/api/reports/create] Error:", error);
    return NextResponse.json({ error: "Failed to create report" }, { status: 500 });
  }
}
