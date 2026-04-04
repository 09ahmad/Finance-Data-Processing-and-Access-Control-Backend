import { describe, it, expect, beforeAll } from "vitest";
import { api, getToken, authHeader } from "./helpers";
import { prismaClient } from "../src/utils/generatedClient";
import { TEST_USERS } from "./setup"; 

beforeAll(async () => {
  // Seed records for dashboard calculations
  await prismaClient.record.createMany({
    data: [
      {
        userId: TEST_USERS.admin.id,
        amount: 10000,
        type: "INCOME",
        category: "Salary",
        currency: "INR",
        date: new Date("2025-01-15"),
      },
      {
        userId: TEST_USERS.admin.id,
        amount: 3000,
        type: "EXPENSE",
        category: "Rent",
        currency: "INR",
        date: new Date("2025-01-20"),
      },
      {
        userId: TEST_USERS.admin.id,
        amount: 5000,
        type: "INCOME",
        category: "Freelance",
        currency: "INR",
        date: new Date("2025-02-10"),
      },
      {
        userId: TEST_USERS.analyst.id,
        amount: 8000,
        type: "INCOME",
        category: "Salary",
        currency: "INR",
        date: new Date("2025-01-15"),
      },
    ],
  });
});

describe("Dashboard — GET /api/v1/dashboard/summary", () => {
  it("should return correct totals for ADMIN (all records)", async () => {
    const token = await getToken("ADMIN");
    const res = await api
      .get("/api/v1/dashboard/summary")
      .set(authHeader(token));

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.totalIncome).toBeGreaterThanOrEqual(15000);
    expect(res.body.data.totalExpense).toBeGreaterThanOrEqual(3000);
    expect(res.body.data.netBalance).toBe(
      res.body.data.totalIncome - res.body.data.totalExpense
    );
  });

  it("should return only own data for ANALYST", async () => {
    const token = await getToken("ANALYST");
    const res = await api
      .get("/api/v1/dashboard/summary")
      .set(authHeader(token));

    expect(res.status).toBe(200);
    // Analyst only has 8000 income seeded
    expect(res.body.data.totalIncome).toBe(8000);
    expect(res.body.data.totalExpense).toBe(0);
    expect(res.body.data.netBalance).toBe(8000);
  });

  it("should return 401 with no token", async () => {
    const res = await api.get("/api/v1/dashboard/summary");
    expect(res.status).toBe(401);
  });
});

describe("Dashboard — GET /api/v1/dashboard/by-category", () => {
  it("should return category breakdown for ADMIN", async () => {
    const token = await getToken("ADMIN");
    const res = await api
      .get("/api/v1/dashboard/by-category")
      .set(authHeader(token));

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);

    // Verify shape of each item
    res.body.data.forEach((item: any) => {
      expect(item.category).toBeDefined();
      expect(item.type).toBeDefined();
      expect(item._sum.amount).toBeDefined();
    });
  });

  it("should return only own categories for VIEWER", async () => {
    const token = await getToken("VIEWER");
    const res = await api
      .get("/api/v1/dashboard/by-category")
      .set(authHeader(token));

    expect(res.status).toBe(200);
    // Viewer has no records seeded — should be empty array
    expect(res.body.data).toEqual([]);
  });
});

describe("Dashboard — GET /api/v1/dashboard/trends", () => {
  it("should return monthly trends for ADMIN", async () => {
    const token = await getToken("ADMIN");
    const res = await api
      .get("/api/v1/dashboard/trends")
      .set(authHeader(token));

    expect(res.status).toBe(200);
    expect(typeof res.body.data).toBe("object");

    // Should have 2025-01 and 2025-02 keys from seeded data
    expect(res.body.data["2025-01"]).toBeDefined();
    expect(res.body.data["2025-02"]).toBeDefined();

    expect(res.body.data["2025-01"].income).toBeGreaterThan(0);
    expect(res.body.data["2025-01"].expense).toBeGreaterThan(0);
    expect(res.body.data["2025-02"].income).toBeGreaterThan(0);
  });

  it("should return own trends only for ANALYST", async () => {
    const token = await getToken("ANALYST");
    const res = await api
      .get("/api/v1/dashboard/trends")
      .set(authHeader(token));

    expect(res.status).toBe(200);
    expect(res.body.data["2025-01"].income).toBe(8000);
    expect(res.body.data["2025-01"].expense).toBe(0);
  });

  // NEW
  it("should return weekly trends when period=weekly is passed", async () => { // NEW
    const token = await getToken("ADMIN"); 
    const res = await api 
      .get("/api/v1/dashboard/trends?period=weekly")
      .set(authHeader(token));

    expect(res.status).toBe(200); 
    expect(typeof res.body.data).toBe("object"); 

    // Keys should follow YYYY-Www format e.g. "2025-W03"
    const keys = Object.keys(res.body.data); 
    expect(keys.length).toBeGreaterThan(0); 
    keys.forEach((key) => { 
      expect(key).toMatch(/^\d{4}-W\d{2}$/);
    }); 
  }); 


  it("should default to monthly when period param is absent", async () => { 
    const token = await getToken("ADMIN"); 
    const res = await api 
      .get("/api/v1/dashboard/trends") 
      .set(authHeader(token)); 

    expect(res.status).toBe(200);
    const keys = Object.keys(res.body.data);
    expect(keys.length).toBeGreaterThan(0);
    // Monthly keys follow YYYY-MM format 
    keys.forEach((key) => {
      expect(key).toMatch(/^\d{4}-\d{2}$/);
    }); 
  }); 


  it("should return weekly trends scoped to own data for ANALYST", async () => { 
    const token = await getToken("ANALYST"); 
    const res = await api 
      .get("/api/v1/dashboard/trends?period=weekly")
      .set(authHeader(token)); 

    expect(res.status).toBe(200);
    const keys = Object.keys(res.body.data); 
    // 2025-01-15 falls in W03 
    expect(keys).toContain("2025-W03"); 
    expect(res.body.data["2025-W03"].income).toBe(8000); 
    expect(res.body.data["2025-W03"].expense).toBe(0); 
  });
});

describe("Dashboard — GET /api/v1/dashboard/recent", () => {
  it("should return recent records with default limit 5", async () => {
    const token = await getToken("ADMIN");
    const res = await api
      .get("/api/v1/dashboard/recent")
      .set(authHeader(token));

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeLessThanOrEqual(5);
  });

  it("should respect custom limit", async () => {
    const token = await getToken("ADMIN");
    const res = await api
      .get("/api/v1/dashboard/recent?limit=2")
      .set(authHeader(token));

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(2);
  });

  it("should return records ordered by date descending", async () => {
    const token = await getToken("ADMIN");
    const res = await api
      .get("/api/v1/dashboard/recent?limit=10")
      .set(authHeader(token));

    expect(res.status).toBe(200);

    const dates = res.body.data.map((r: any) => new Date(r.date).getTime());
    for (let i = 0; i < dates.length - 1; i++) {
      expect(dates[i]).toBeGreaterThanOrEqual(dates[i + 1]);
    }
  });

  it("should return 401 with no token", async () => {
    const res = await api.get("/api/v1/dashboard/recent");
    expect(res.status).toBe(401);
  });
});