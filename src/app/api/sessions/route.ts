import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { tenantId, leadId } = body;

    if (!tenantId || !leadId) {
      return NextResponse.json(
        { error: "tenantId and leadId are required" },
        { status: 400 }
      );
    }

    const session = await prisma.testSession.create({
      data: {
        tenantId,
        leadId,
      },
    });

    return NextResponse.json(session, { status: 201 });
  } catch (error) {
    console.error("Error creating session:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
