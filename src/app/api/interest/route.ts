import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { nome, whatsapp, email, nomeOtica, uf } = body;

    if (!nome || !whatsapp || !email || !nomeOtica || !uf) {
      return NextResponse.json(
        { error: "All fields are required: nome, whatsapp, email, nomeOtica, uf" },
        { status: 400 }
      );
    }

    const entry = await prisma.interestForm.create({
      data: {
        nome,
        whatsapp,
        email,
        nomeOtica,
        uf,
      },
    });

    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    console.error("Error creating interest form:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
