import mongoose from "mongoose";

const quizSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        subjectId: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true, index: true },
        docId: { type: mongoose.Schema.Types.ObjectId, ref: "Document" },
        unit: Number,
        questions: [{ q: String, options: [String], answerIndex: Number, explanation: String }],
        score: Number,
        total: Number,
        attemptedAt: Date,
    },
    { timestamps: true }
);

export default mongoose.model("Quiz", quizSchema);