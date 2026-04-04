import supertest from "supertest";
import {app} from "../src/app"
import { TEST_USERS } from "./setup";

export const api = supertest(app);

// Cache tokens — login once per test run
const tokenCache: Record<string, string> = {};

export async function getToken(role: "ADMIN" | "ANALYST" | "VIEWER"): Promise<string> {
  if (tokenCache[role]) return tokenCache[role];

  const emailMap = {
    ADMIN:   TEST_USERS.admin.email,
    ANALYST: TEST_USERS.analyst.email,
    VIEWER:  TEST_USERS.viewer.email,
  };

  const res = await api
    .post("/api/v1/login")
    .send({ email: emailMap[role], password: "Admin1234" });

  tokenCache[role] = res.body.data.token;
  return tokenCache[role] as string ;
}

export function authHeader(token: string) {
  return { Authorization: `Bearer ${token}` };
}