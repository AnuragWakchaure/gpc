import { PrismaClient, AdminRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.ADMIN_SEED_EMAIL || "admin@grampanchayat.gov.in")
    .trim()
    .toLowerCase();
  const name = (process.env.ADMIN_SEED_NAME || "Portal Administrator").trim();
  const password = process.env.ADMIN_SEED_PASSWORD || "ChangeMe@12345";

  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await prisma.admin.upsert({
    where: { email },
    update: {
      name,
      role: AdminRole.SUPER_ADMIN,
    },
    create: {
      name,
      email,
      password_hash: passwordHash,
      role: AdminRole.SUPER_ADMIN,
    },
  });

  console.log(`Seeded admin account: ${admin.email} (${admin.role})`);
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
