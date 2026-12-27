import express from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { GoogleGenAI } from "@google/genai";
import auth from "../middleware/auth.js";
import Subject from "../models/Subject.js";
import Document from "../models/Document.js";

const router = express.Router({ mergeParams: true });
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });
const DIR = path.resolve("uploads");
fs.mkdirSync(DIR, { recursive: true });

const PROMPT = `Read this PDF.
handwritten is true if any study content is handwritten (then leave text and diagrams empty).
text is all typed content. Where a diagram appears, write [DIAGRAM n] (n starts at 1) instead of describing it.
diagrams are in the same order, page starts at 1, box is [ymin, xmin, ymax, xmax] with values 0-1000.`;

const SCHEMA = {
    type: "OBJECT",
    properties: {
        handwritten: { type: "BOOLEAN" },
        text: { type: "STRING" },
        diagrams: {
            type: "ARRAY",
            items: {
                type: "OBJECT",
                properties: {
                    page: { type: "INTEGER" },
                    box: { type: "ARRAY", items: { type: "NUMBER" } },
                },
            },
        },
    },
    required: ["handwritten", "text", "diagrams"],
};

router.use(auth);

// check that the subject belongs to this student
router.use(async (req, res, next) => {
    const ok = await Subject.exists({ _id: req.params.subjectId, userId: req.userId }).catch(() => null);
    if (!ok) return res.status(404).json({ error: "Subject not found" });
    next();
});

router.get("/", async (req, res) => {
    const docs = await Document.find({ subjectId: req.params.subjectId }).select("-extractedText");
    res.json(docs);
});

router.get("/:docId/file", async (req, res) => {
    const doc = await Document.findOne({ _id: req.params.docId, subjectId: req.params.subjectId }).catch(() => null);
    if (!doc) return res.status(404).json({ error: "File not found" });
    res.sendFile(path.join(DIR, doc.fileUrl));
});

router.post("/", upload.single("pdf"), async (req, res) => {
    if (req.file?.mimetype !== "application/pdf") return res.status(400).json({ error: "Please upload a PDF" });

    let doc;
    try {
        const fileUrl = `${randomUUID()}.pdf`;
        doc = await Document.create({
            userId: req.userId,
            subjectId: req.params.subjectId,
            title: req.file.originalname,
            type: req.body.type,
            unit: req.body.unit || undefined,
            fileUrl,
        });
        fs.writeFileSync(path.join(DIR, fileUrl), req.file.buffer);

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: [
                { inlineData: { mimeType: "application/pdf", data: req.file.buffer.toString("base64") } },
                { text: PROMPT },
            ],
            config: { responseMimeType: "application/json", responseSchema: SCHEMA },
        });
        console.log("Gemini:", response.text?.slice(0, 500));
        const data = JSON.parse(response.text);

        if (data.handwritten) {
            fs.rmSync(path.join(DIR, fileUrl));
            await doc.deleteOne();
            return res.status(400).json({ error: "Handwritten files are not allowed" });
        }

        doc.set({ extractedText: data.text, diagrams: data.diagrams, status: data.text ? "ready" : "failed" });
        await doc.save();
        res.status(201).json({ _id: doc._id, title: doc.title, status: doc.status });
    } catch (err) {
        console.error(err);
        if (doc) await doc.updateOne({ status: "failed" }).catch(() => { });
        res.status(500).json({ error: "Could not process the file" });
    }
});
router.delete("/:docId", async (req, res) => {
    try {
        const doc = await Document.findOneAndDelete({ _id: req.params.docId, subjectId: req.params.subjectId });
        if (!doc) return res.status(404).json({ error: "File not found" });
        fs.rmSync(path.join(DIR, doc.fileUrl), { force: true });
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Could not delete the file" });
    }
});
export default router;