import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import authRouter from "./routes/auth.js";// connecting from auth
import subjectRouter from "./routes/subjects.js";// connecting from subjects 
import documentRouter from "./routes/documents.js"; // connected to documents 
import aiRouter from "./routes/ai.js";

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api/auth", authRouter);
app.use("/api/subjects", subjectRouter);
app.use("/api/subjects/:subjectId/documents", documentRouter);
app.use("/api/ai", aiRouter);

try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");
    app.listen(process.env.PORT || 5000, () => console.log("Server Started"));
} catch (err) {
    console.error("MongoDB error:", err.message);
}