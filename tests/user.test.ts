import { describe, it, expect } from "vitest";
import { api, getToken, authHeader } from "./helpers";
import { prismaClient } from "../src/utils/generatedClient";
import { TEST_USERS } from "./setup";

describe("Users — GET /api/v1/users", () => {
  it("should return all users for ADMIN", async () => {
    const token = await getToken("ADMIN");
    const res = await api.get("/api/v1/users").set(authHeader(token));

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it("should return 403 for ANALYST", async () => {
    const token = await getToken("ANALYST");
    const res = await api.get("/api/v1/users").set(authHeader(token));
    expect(res.status).toBe(403);
  });

  it("should return 403 for VIEWER", async () => {
    const token = await getToken("VIEWER");
    const res = await api.get("/api/v1/users").set(authHeader(token));
    expect(res.status).toBe(403);
  });

  it("should return 401 with no token", async () => {
    const res = await api.get("/api/v1/users");
    expect(res.status).toBe(401);
  });
});

describe("Users — GET /api/v1/users/:id", () => {
  it("should return a specific user for ADMIN", async () => {
    const token = await getToken("ADMIN");

    const res = await api
      .get(`/api/v1/users/${TEST_USERS.admin.id}`)
      .set(authHeader(token));

    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe(TEST_USERS.admin.email);
  });

  it("should return 404 for non-existent user", async () => {
    const token = await getToken("ADMIN");
    const res = await api
      .get("/api/v1/users/non-existent-id-999")
      .set(authHeader(token));

    expect(res.status).toBe(404);
  });
});

describe("Users — PATCH /api/v1/users/:id/role", () => {
  it("should update user role as ADMIN", async () => {
    const token = await getToken("ADMIN");

    const res = await api
      .patch(`/api/v1/users/${TEST_USERS.viewer.id}/role`)
      .set(authHeader(token))
      .send({ role: "ANALYST" });

    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe("ANALYST");

    // Restore original role
    await prismaClient.user.update({
      where: { id: TEST_USERS.viewer.id },
      data: { role: "VIEWER" },
    });
  });

  it("should return 400 for invalid role", async () => {
    const token = await getToken("ADMIN");

    const res = await api
      .patch(`/api/v1/users/${TEST_USERS.viewer.id}/role`)
      .set(authHeader(token))
      .send({ role: "SUPERUSER" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid role");
  });

  it("should return 403 for ANALYST trying to update role", async () => {
    const token = await getToken("ANALYST");

    const res = await api
      .patch(`/api/v1/users/${TEST_USERS.viewer.id}/role`)
      .set(authHeader(token))
      .send({ role: "ADMIN" });

    expect(res.status).toBe(403);
  });
});

describe("Users — PATCH /api/v1/users/:id/status", () => {
  it("should deactivate a user as ADMIN", async () => {
    const token = await getToken("ADMIN");

    const res = await api
      .patch(`/api/v1/users/${TEST_USERS.viewer.id}/status`)
      .set(authHeader(token))
      .send({ status: "INACTIVE" });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("INACTIVE");

    // Restore
    await prismaClient.user.update({
      where: { id: TEST_USERS.viewer.id },
      data: { status: "ACTIVE" },
    });
  });

  it("should return 400 for invalid status", async () => {
    const token = await getToken("ADMIN");

    const res = await api
      .patch(`/api/v1/users/${TEST_USERS.viewer.id}/status`)
      .set(authHeader(token))
      .send({ status: "BANNED" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid status");
  });
});