import { prismaClient } from "../utils/generatedClient";

function getISOWeek(date: Date): string { 
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())); 
  const dayNum = d.getUTCDay() || 7; 
  d.setUTCDate(d.getUTCDate() + 4 - dayNum); 
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return String(weekNo).padStart(2, "0"); 
}

export const dashboardService = {
  async getSummary(role: string, userId: string) {
    const baseWhere: any = { isDeleted: false };
    if (role !== "ADMIN") {
      baseWhere.userId = userId;
    }
    const [income, expense] = await Promise.all([
      prismaClient.record.aggregate({
        _sum: { amount: true },
        where: { ...baseWhere, type: "INCOME" },
      }),
      prismaClient.record.aggregate({
        _sum: { amount: true },
        where: { ...baseWhere, type: "EXPENSE" },
      }),
    ]);
    const totalIncome = income._sum.amount || 0;
    const totalExpense = expense._sum.amount || 0;
    return {
      totalIncome,
      totalExpense,
      netBalance: totalIncome - totalExpense,
    };
  },
  async getByCategory(role: string, userId: string) {
    const where: any = { isDeleted: false };
    if (role !== "ADMIN") {
      where.userId = userId;
    }
    return prismaClient.record.groupBy({
      by: ["category", "type"],
      _sum: { amount: true },
      where,
    });
  },
  async getTrends(role: string, userId: string, period: "monthly" | "weekly" = "monthly") { 
    const where: any = { isDeleted: false };
    if (role !== "ADMIN") {
      where.userId = userId;
    }
    const records = await prismaClient.record.findMany({
      where,
      select: {
        amount: true,
        type: true,
        date: true,
      },
    });
    const trends: Record<string, { income: number; expense: number }> = {};
    for (const r of records) {
      let key: string; 
      if (period === "weekly") { 
        const d = new Date(r.date);
        key = `${d.getUTCFullYear()}-W${getISOWeek(d)}`;
      } else {
        key = new Date(r.date).toISOString().slice(0, 7); 
      }
      if (!trends[key]) { 
        trends[key] = { income: 0, expense: 0 }; 
      }
      if (r.type === "INCOME") {
        trends[key]!.income += r.amount; 
      } else {
        trends[key]!.expense += r.amount;
      }
    }
    return trends;
  },
  async getRecent(role: string, userId: string, limit: number) {
    const where: any = { isDeleted: false };
    if (role !== "ADMIN") {
      where.userId = userId;
    }
    return prismaClient.record.findMany({
      where,
      orderBy: { date: "desc" },
      take: limit,
      select: {
        id: true,
        amount: true,
        type: true,
        category: true,
        date: true,
      },
    });
  },
};