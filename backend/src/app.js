
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import authRoutes from "./routes/authRoutes.js";
import storeRoutes from "./routes/storeRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import dispatchRoutes from "./routes/dispatchRoutes.js";
import driverRoutes from "./routes/driverRoutes.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";

const app = express();

// Security middleware
app.use(helmet());

// Frontend communication
app.use(
    cors({
        origin: process.env.CORS_ORIGIN || "http://localhost:5173",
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

// Customer Store & Order routes
app.use("/api/store", storeRoutes);
app.use("/api/orders", orderRoutes);

// Admin ERP routes
app.use("/api/admin", adminRoutes);

// Dispatch Hub routes
app.use("/api/dispatch", dispatchRoutes);

// Driver Mobile Portal routes
app.use("/api/driver", driverRoutes);

// 404 & global error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
