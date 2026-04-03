
import bcrypt from "bcrypt";
import {prismaClient} from "../utils/generatedClient"

async function main() {
  const hashedPassword = await bcrypt.hash("Admin@123", 10);

  await prismaClient.user.upsert({
    where: { email: "admin@head.com" },
    update: {},
    create: {
      name: "Admin",
      email: "admin@head.com",
      password: hashedPassword,
      role: "ADMIN",
      status: "ACTIVE",
    },
  });

  console.log("Admin user created");
}

main();