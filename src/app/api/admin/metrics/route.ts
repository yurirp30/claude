import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [totalTenants, activeTenants, totalTests, totalLeads] =
      await Promise.all([
        prisma.tenant.count(),
        prisma.tenant.count({ where: { status: "ativa" } }),
        prisma.testSession.count(),
        prisma.lead.count(),
      ]);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const testsByDay = await prisma.$queryRaw`
      SELECT strftime('%Y-%m-%d', createdAt) as date, COUNT(*) as count
      FROM TestSession
      WHERE createdAt >= ${thirtyDaysAgo.toISOString()}
      GROUP BY strftime('%Y-%m-%d', createdAt)
      ORDER BY date ASC
    `;

    const tenantsByMonth = await prisma.$queryRaw`
      SELECT strftime('%Y-%m', createdAt) as month, COUNT(*) as count
      FROM Tenant
      GROUP BY strftime('%Y-%m', createdAt)
      ORDER BY month ASC
    `;

    const leadsByUf = await prisma.$queryRaw`
      SELECT t.uf as uf, COUNT(*) as count
      FROM Lead l
      JOIN Tenant t ON l.tenantId = t.id
      WHERE t.uf IS NOT NULL
      GROUP BY t.uf
      ORDER BY count DESC
    `;

    const tenantsByUf = await prisma.$queryRaw`
      SELECT uf, COUNT(*) as count
      FROM Tenant
      WHERE uf IS NOT NULL
      GROUP BY uf
      ORDER BY count DESC
    `;

    return NextResponse.json({
      totalTenants,
      activeTenants,
      totalTests,
      totalLeads,
      testsByDay,
      tenantsByMonth,
      leadsByUf,
      tenantsByUf,
    });
  } catch (error) {
    console.error("Error fetching metrics:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
