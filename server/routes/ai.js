import express from "express";
import { GoogleGenAI } from "@google/genai";
import auth from "../middleware/auth.js";
import Document from "../models/Document.js";
import Quiz from "../models/Quiz.js";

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

router.post("/quiz", async (req, res) => {
    try {
        const doc = await Document.findOne({ _id: req.body?.docId, userId: req.userId });
        if (!doc?.extractedText) return res.status(404).json({ error: "No text found for this file" });
        const count = Math.min(Math.max(Number(req.body.count) || 5, 1), 15);

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: `Make ${count} exam MCQs in simple English from these notes. Each needs 4 options,
answerIndex (0-3) and a short explanation. Do not ask about [DIAGRAM n] markers.

${doc.extractedText}`,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: "ARRAY",
                    items: {
                        type: "OBJECT",
                        properties: {
                            q: { type: "STRING" },
                            options: { type: "ARRAY", items: { type: "STRING" } },
                            answerIndex: { type: "INTEGER" },
                            explanation: { type: "STRING" },
                        },
                        required: ["q", "options", "answerIndex", "explanation"],
                    },
                },
            },
        });

        const questions = JSON.parse(response.text).filter(
            (x) => x.options.length === 4 && x.answerIndex >= 0 && x.answerIndex < 4
        );
        if (!questions.length) return res.status(500).json({ error: "Could not create the quiz" });

        const quiz = await Quiz.create({
            userId: req.userId,
            subjectId: doc.subjectId,
            docId: doc._id,
            unit: doc.unit,
            questions,
            total: questions.length,
        });
        res.status(201).json(quiz);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Could not create the quiz" });
    }
});

router.post("/quiz/:id/submit", async (req, res) => {
    try {
        const quiz = await Quiz.findOne({ _id: req.params.id, userId: req.userId });
        if (!quiz) return res.status(404).json({ error: "Quiz not found" });
        quiz.score = quiz.questions.filter((x, i) => req.body?.answers?.[i] === x.answerIndex).length;
        quiz.attemptedAt = new Date();
        await quiz.save();
        res.json({ score: quiz.score, total: quiz.total });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Could not save the score" });
    }
});

export default router;