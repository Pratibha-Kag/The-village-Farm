
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import authRoutes from "./routes/authRoutes.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";

const app = express();

// Security middleware
app.use(helmet());

// Frontend communication
app.use(
    cors({
        origin: "http://localhost:5173",
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
        credentials: true,
    })
);

// Request parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use(morgan("dev"));

// API health check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "The Village Farm API is running successfully!",
        timestamp: new Date().toISOString(),
    });
});

// Auth routes
app.use("/api/auth", authRoutes);

// 404 & global error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
