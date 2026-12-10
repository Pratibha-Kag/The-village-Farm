
import "dotenv/config";
import { prisma } from "./src/config/database.js";

try {
    await prisma.$connect();

    console.log("SUCCESS: MariaDB connected through Prisma!");

    const result = await prisma.$queryRaw`SELECT VERSION() AS version`;

    console.log("Database version:", result);
} catch (error) {
    console.error("DATABASE CONNECTION FAILED:");
    console.error(error.message);
} finally {
    await prisma.$disconnect();
}
