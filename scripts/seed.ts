import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
const db = new PrismaClient();

async function main() {
  const adminRole = await db.role.upsert({
    where: { name: "Admin" }, update: {}, create: { name: "Admin" }
  });
  const salesRole = await db.role.upsert({
    where: { name: "Sales" }, update: {}, create: { name: "Sales" }
  });

  await db.user.upsert({
    where: { username: "admin" }, update: {}, create: {
      fullName: "Sistem Yöneticisi",
      username: "admin",
      passwordHash: await bcrypt.hash("admin", 10),
      roleId: adminRole.id
    }
  });

  await db.user.upsert({
    where: { username: "satis" }, update: {}, create: {
      fullName: "Satış Personeli",
      username: "satis",
      passwordHash: await bcrypt.hash("Satis123!", 10),
      roleId: salesRole.id
    }
  });

  console.log("✅ Seed: admin/admin ve satis/Satis123! eklendi.");
}
main().then(()=>db.$disconnect()).catch(e=>{console.error(e);db.$disconnect();process.exit(1);});
