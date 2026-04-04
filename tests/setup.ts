import { beforeAll, afterAll } from "vitest";
import { prismaClient } from "../src/utils/generatedClient";
import bcrypt from "bcrypt";

// All test data uses this prefix — easy to identify and clean up
export const TEST_PREFIX = "TEST__";

export const TEST_USERS = {
  admin:   { id: `${TEST_PREFIX}admin-id`,   email: `${TEST_PREFIX}admin@test.com`   },
  analyst: { id: `${TEST_PREFIX}analyst-id`, email: `${TEST_PREFIX}analyst@test.com` },
  viewer:  { id: `${TEST_PREFIX}viewer-id`,  email: `${TEST_PREFIX}viewer@test.com`  },
};

beforeAll(async () => {
  // Clean any leftover test data from previous failed runs
  await prismaClient.record.deleteMany({
    where: { userId: { in: Object.values(TEST_USERS).map(u => u.id) } },
  });
  await prismaClient.user.deleteMany({
    where: { email: { startsWith: TEST_PREFIX } },
  });

  // Create test users
  const hashedPassword = await bcrypt.hash("Admin1234", 10);

  await prismaClient.user.createMany({
    data: [
      {
        id: TEST_USERS.admin.id,
        name: "Test Admin",
        email: TEST_USERS.admin.email,
        password: hashedPassword,
        role: "ADMIN",
        status: "ACTIVE",
      },
      {
        id: TEST_USERS.analyst.id,
        name: "Test Analyst",
        email: TEST_USERS.analyst.email,
        password: hashedPassword,
        role: "ANALYST",
        status: "ACTIVE",
      },
      {
        id: TEST_USERS.viewer.id,
        name: "Test Viewer",
        email: TEST_USERS.viewer.email,
        password: hashedPassword,
        role: "VIEWER",
        status: "ACTIVE",
      },
    ],
  });

  console.log("✓ Test users seeded with prefix:", TEST_PREFIX);
});

afterAll(async () => {
  // Clean up all test data after entire suite finishes
  await prismaClient.record.deleteMany({
    where: { userId: { in: Object.values(TEST_USERS).map(u => u.id) } },
  });
  await prismaClient.user.deleteMany({
    where: { email: { startsWith: TEST_PREFIX } },
  });

  await prismaClient.$disconnect();
  console.log("✓ Test data cleaned up");
});