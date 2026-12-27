import mongoose from "mongoose";

const subjectSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        name: { type: String, required: true, trim: true },
        code: { type: String, trim: true },
        semester: Number,
    },
    { timestamps: true }
);

export default mongoose.model("Subject", subjectSchema);
