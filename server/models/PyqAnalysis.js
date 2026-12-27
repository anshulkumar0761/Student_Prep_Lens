import mongoose from "mongoose";

const pyqSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        subjectId: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true, index: true },
        docIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Document" }],
        topicStats: [
            {
                unit: Number,
                topic: String,
                count: Number,
                years: [String],
                marksWeight: Number,
                questions: [String],
            },
        ],
    },
    { timestamps: true }
);

export default mongoose.model("PyqAnalysis", pyqSchema);