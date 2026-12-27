import express from "express";
import { GoogleGenAI } from "@google/genai";
import auth from "../middleware/auth.js";
import Document from "../models/Document.js";
import Quiz from "../models/Quiz.js";
import PyqAnalysis from "../models/PyqAnalysis.js";
import ChatMessage from "../models/ChatMessage.js";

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

router.post("/pyq-analyze", async (req, res) => {
    try {
        const mine = { subjectId: req.body?.subjectId, userId: req.userId, status: "ready" };
        const papers = await Document.find({ ...mine, type: "pyq" });
        if (!papers.length) return res.status(404).json({ error: "Upload PYQ papers first" });
        const syllabus = await Document.findOne({ ...mine, type: "syllabus" });

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: `Group the questions from these exam papers by topic. Differently worded repeats belong to the same topic.
List every question once under its topic. Take year from the paper text or file name ("unknown" if missing).
marks is 0 if not written. unit is 1-5 based on the syllabus, or 0 if you cannot tell.

SYLLABUS:
${syllabus?.extractedText ?? "not provided"}

${papers.map((p) => `PAPER: ${p.title}\n${p.extractedText}`).join("\n\n")}`,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: "ARRAY",
                    items: {
                        type: "OBJECT",
                        properties: {
                            unit: { type: "INTEGER" },
                            topic: { type: "STRING" },
                            asked: {
                                type: "ARRAY",
                                items: {
                                    type: "OBJECT",
                                    properties: {
                                        question: { type: "STRING" },
                                        year: { type: "STRING" },
                                        marks: { type: "NUMBER" },
                                    },
                                    required: ["question", "year", "marks"],
                                },
                            },
                        },
                        required: ["unit", "topic", "asked"],
                    },
                },
            },
        });

        const topicStats = JSON.parse(response.text)
            .map((t) => ({
                unit: t.unit,
                topic: t.topic,
                count: t.asked.length,
                years: [...new Set(t.asked.map((a) => a.year))],
                marksWeight: t.asked.reduce((sum, a) => sum + a.marks, 0),
                questions: t.asked.map((a) => a.question),
            }))
            .sort((a, b) => b.count - a.count || b.marksWeight - a.marksWeight);

        const analysis = await PyqAnalysis.create({
            userId: req.userId,
            subjectId: req.body.subjectId,
            docIds: papers.map((p) => p._id),
            topicStats,
        });
        res.status(201).json(analysis);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Could not analyze the papers" });
    }
});

router.get("/chat/:docId", async (req, res) => {
    try {
        const messages = await ChatMessage.find({ docId: req.params.docId, userId: req.userId }).sort({ createdAt: 1 });
        res.json(messages);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Could not load the chat" });
    }
});

router.delete("/chat/:docId", async (req, res) => {
    try {
        await ChatMessage.deleteMany({ docId: req.params.docId, userId: req.userId });
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Could not clear the chat" });
    }
});

router.post("/chat", async (req, res) => {
    const question = req.body?.question?.trim();
    if (!question) return res.status(400).json({ error: "Type a question" });
    try {
        const doc = await Document.findOne({ _id: req.body.docId, userId: req.userId });
        if (!doc?.extractedText) return res.status(404).json({ error: "No text found for this file" });

        const history = await ChatMessage.find({ docId: doc._id, userId: req.userId }).sort({ createdAt: -1 }).limit(6);

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: `Answer the student's question in simple English using ONLY the notes below.
If the answer is not in the notes, reply exactly: "Not found in your uploaded notes."

NOTES:
${doc.extractedText}

PREVIOUS CHAT:
${history.reverse().map((m) => `${m.role}: ${m.content}`).join("\n")}

QUESTION: ${question}`,
        });

        const base = { userId: req.userId, subjectId: doc.subjectId, docId: doc._id };
        await ChatMessage.create({ ...base, role: "user", content: question });
        const answer = await ChatMessage.create({ ...base, role: "assistant", content: response.text });
        res.json(answer);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Could not get an answer" });
    }
});

router.post("/flashcards", async (req, res) => {
    try {
        const doc = await Document.findOne({ _id: req.body?.docId, userId: req.userId });
        if (!doc?.extractedText) return res.status(404).json({ error: "No text found for this file" });

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: `Make 10 exam revision flashcards in simple English from these notes.
front is a short question, back is a short answer. Do not ask about [DIAGRAM n] markers.

${doc.extractedText}`,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: "ARRAY",
                    items: {
                        type: "OBJECT",
                        properties: { front: { type: "STRING" }, back: { type: "STRING" } },
                        required: ["front", "back"],
                    },
                },
            },
        });
        res.json(JSON.parse(response.text));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Could not create flashcards" });
    }
});

router.get("/quiz-history", async (req, res) => {
    try {
        const history = await Quiz.find({
            userId: req.userId,
            subjectId: req.query.subjectId,
            attemptedAt: { $ne: null },
        })
            .select("unit score total attemptedAt docId")
            .populate("docId", "title")
            .sort({ attemptedAt: -1 })
            .limit(20);
        res.json(history);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Could not load quiz history" });
    }
});

export default router;