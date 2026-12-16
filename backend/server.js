
import "dotenv/config";
import app from "./src/app.js";
import { prisma } from "./src/config/database.js";

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, async () => {
    console.log("--------------------------------------");
    console.log(" THE VILLAGE FARM BACKEND");
    console.log("--------------------------------------");
    console.log(` Server running: http://localhost:${PORT}`);
    console.log(` API Health: http://localhost:${PORT}/api/health`);
    try {
        await prisma.$queryRaw`SELECT 1`;
        console.log(" Database: MariaDB Connected (Prisma)");
    } catch (error) {
        console.error(" Database: Connection Failed -", error.message);
    }
    console.log("--------------------------------------");
});

server.on("error", (error) => {
    console.error("Server startup error:", error.message);
    process.exit(1);
});
