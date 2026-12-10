
import "dotenv/config";
import app from "./src/app.js";

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
    console.log("--------------------------------------");
    console.log(" THE VILLAGE FARM BACKEND");
    console.log("--------------------------------------");
    console.log(` Server running: http://localhost:${PORT}`);
    console.log(` API Health: http://localhost:${PORT}/api/health`);
    console.log("--------------------------------------");
});

server.on("error", (error) => {
    console.error("Server startup error:", error.message);
    process.exit(1);
});
