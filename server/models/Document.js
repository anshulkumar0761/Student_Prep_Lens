import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        subjectId: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true, index: true },
        title: { type: String, required: true },
        type: { type: String, enum: ["syllabus", "notes", "pyq"], required: true },
        unit: { type: Number, min: 1, max: 5 },
        fileUrl: String,
        extractedText: String,
        diagrams: [{ page: Number, box: [Number] }],
        status: { type: String, enum: ["processing", "ready", "failed"], default: "processing" },
    },
    { timestamps: true }
);

export default mongoose.model("Document", documentSchema);