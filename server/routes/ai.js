import express from "express";
import { GoogleGenAI } from "@google/genai";
import auth from "../middleware/auth.js";
import Document from "../models/Document.js";

const router = express.Router();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
router.use(auth);

router.post("/summary", async (req, res) => {
    try {
        const doc = await Document.findOne({ _id: req.body?.docId, userId: req.userId });
        if (!doc?.extractedText) return res.status(404).json({ error: "No text found for this file" });

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: `Write short exam revision notes in simple English as plain text bullet points.
Keep every [DIAGRAM n] marker exactly as it is, on its own line, next to the related point.

${doc.extractedText}`,
        });
        res.json({ summary: response.text, diagrams: doc.diagrams });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Could not create the summary" });
    }
});

export default router;