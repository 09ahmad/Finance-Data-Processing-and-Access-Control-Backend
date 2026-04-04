import { describe, it, expect, beforeAll } from "vitest";
import { api, getToken, authHeader } from "./helpers";
import { prismaClient } from "../src/utils/generatedClient";
import { TEST_USERS } from "./setup";

let createdRecordId: string;

beforeAll(async () => {
  // Seed one record for get/update/delete tests
  const record = await prismaClient.record.create({
    data: {
      userId: TEST_USERS.admin.id,
      amount: 5000,
      type: "INCOME",
      category: "Salary",
      description: "Test salary record",
      currency: "INR",
    },
  });
  createdRecordId = record.id;
});

describe("Records — POST /api/v1/records", () => {
  it("should create a record as ADMIN", async () => {
    const token = await getToken("ADMIN");

    const res = await api
      .post("/api/v1/records")
      .set(authHeader(token))
      .send({
        amount: 3000,
        type: "EXPENSE",
        category: "Rent",
        description: "Monthly rent",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.amount).toBe(3000);
    expect(res.body.data.type).toBe("EXPENSE");
  });

  it("should create a record as ANALYST", async () => {
    const token = await getToken("ANALYST");

    const res = await api
      .post("/api/v1/records")
      .set(authHeader(token))
      .send({
        amount: 1500,
        type: "INCOME",
        category: "Freelance",
      });

    expect(res.status).toBe(201);
    expect(res.body.data.userId).toBe(TEST_USERS.analyst.id);
  });

  it("should return 403 for VIEWER", async () => {
    const token = await getToken("VIEWER");

    const res = await api
      .post("/api/v1/records")
      .set(authHeader(token))
      .send({
        amount: 1000,
        type: "INCOME",
        category: "Salary",
      });

    expect(res.status).toBe(403);
  });

  it("should return 400 for negative amount", async () => {
    const token = await getToken("ADMIN");

    const res = await api
      .post("/api/v1/records")
      .set(authHeader(token))
      .send({
        amount: -500,
        type: "INCOME",
        category: "Salary",
      });

    expect(res.status).toBe(400);
    expect(res.body.errors.amount).toBeDefined();
  });

  it("should return 400 for invalid type", async () => {
    const token = await getToken("ADMIN");

    const res = await api
      .post("/api/v1/records")
      .set(authHeader(token))
      .send({
        amount: 500,
        type: "TRANSFER",
        category: "Salary",
      });

    expect(res.status).toBe(400);
  });

  it("should return 401 with no token", async () => {
    const res = await api.post("/api/v1/records").send({
      amount: 1000,
      type: "INCOME",
      category: "Salary",
    });

    expect(res.status).toBe(401);
  });
});

describe("Records — GET /api/v1/records", () => {
  it("should return records for VIEWER (own only)", async () => {
    const token = await getToken("VIEWER");
    const res = await api.get("/api/v1/records").set(authHeader(token));

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    // Viewer should only see their own — they have none seeded
    res.body.data.forEach((r: any) => {
      expect(r.userId).toBe("viewer-user-id-001");
    });
  });

  it("should return all records for ADMIN", async () => {
    const token = await getToken("ADMIN");
    const res = await api.get("/api/v1/records").set(authHeader(token));

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it("should filter by type", async () => {
    const token = await getToken("ADMIN");
    const res = await api
      .get("/api/v1/records?type=INCOME")
      .set(authHeader(token));

    expect(res.status).toBe(200);
    res.body.data.forEach((r: any) => {
      expect(r.type).toBe("INCOME");
    });
  });

  it("should filter by category", async () => {
    const token = await getToken("ADMIN");
    const res = await api
      .get("/api/v1/records?category=Salary")
      .set(authHeader(token));

    expect(res.status).toBe(200);
    res.body.data.forEach((r: any) => {
      expect(r.category).toBe("Salary");
    });
  });

  it("should search across description and category", async () => {
    const token = await getToken("ADMIN");
    const res = await api
      .get("/api/v1/records?search=salary")
      .set(authHeader(token));

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it("should paginate correctly", async () => {
    const token = await getToken("ADMIN");
    const res = await api
      .get("/api/v1/records?page=1&limit=2")
      .set(authHeader(token));

    expect(res.status).toBe(200);
    expect(res.body.page).toBe(1);
    expect(res.body.limit).toBe(2);
    expect(res.body.data.length).toBeLessThanOrEqual(2);
  });
});

describe("Records — GET /api/v1/records/:id", () => {
  it("should return a record by ID for ADMIN", async () => {
    const token = await getToken("ADMIN");
    const res = await api
      .get(`/api/v1/records/${createdRecordId}`)
      .set(authHeader(token));

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(createdRecordId);
  });

  it("should return 403 if VIEWER tries to access another user record", async () => {
    const token = await getToken("VIEWER");
    const res = await api
      .get(`/api/v1/records/${createdRecordId}`)
      .set(authHeader(token));

    // Record belongs to admin, viewer should be denied
    expect(res.status).toBe(403);
  });

  it("should return 404 for non-existent record", async () => {
    const token = await getToken("ADMIN");
    const res = await api
      .get("/api/v1/records/non-existent-record-id")
      .set(authHeader(token));

    expect(res.status).toBe(404);
  });
});

describe("Records — PATCH /api/v1/records/:id", () => {
  it("should update a record as ADMIN", async () => {
    const token = await getToken("ADMIN");

    const res = await api
      .patch(`/api/v1/records/${createdRecordId}`)
      .set(authHeader(token))
      .send({ amount: 9000, description: "Updated amount" });

    expect(res.status).toBe(200);
    expect(res.body.data.amount).toBe(9000);
  });

  it("should return 403 if VIEWER tries to update", async () => {
    const token = await getToken("VIEWER");

    const res = await api
      .patch(`/api/v1/records/${createdRecordId}`)
      .set(authHeader(token))
      .send({ amount: 100 });

    expect(res.status).toBe(403);
  });

  it("should return 403 if ANALYST tries to update another user's record", async () => {
    const token = await getToken("ANALYST");

    // createdRecordId belongs to admin, not analyst
    const res = await api
      .patch(`/api/v1/records/${createdRecordId}`)
      .set(authHeader(token))
      .send({ amount: 100 });

    expect(res.status).toBe(403);
  });
});

describe("Records — DELETE /api/v1/records/:id", () => {
  it("should soft delete a record as ADMIN", async () => {
    const token = await getToken("ADMIN");

    const res = await api
      .delete(`/api/v1/records/${createdRecordId}`)
      .set(authHeader(token));

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Record deleted");

    // Verify it no longer appears in listing
    const listRes = await api
      .get("/api/v1/records")
      .set(authHeader(token));

    const found = listRes.body.data.find((r: any) => r.id === createdRecordId);
    expect(found).toBeUndefined();
  });

  it("should return 403 for ANALYST trying to delete", async () => {
    const token = await getToken("ANALYST");

    const res = await api
      .delete(`/api/v1/records/${createdRecordId}`)
      .set(authHeader(token));

    expect(res.status).toBe(403);
  });

  it("should return 404 for already deleted record", async () => {
    const token = await getToken("ADMIN");

    // Already soft deleted above
    const res = await api
      .delete(`/api/v1/records/${createdRecordId}`)
      .set(authHeader(token));

    expect(res.status).toBe(404);
  });
});