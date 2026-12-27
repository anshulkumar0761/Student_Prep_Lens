import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import authRouter from "./routes/auth.js";// connecting from auth

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api/auth", authRouter);

try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");
    app.listen(process.env.PORT || 5000, () => console.log("Server Started"));
} catch (err) {
    console.error("MongoDB error:", err.message);
}