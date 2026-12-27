import express from "express";
import auth from "../middleware/auth.js";
import Subject from "../models/Subject.js";
import Document from "../models/Document.js";
import Quiz from "../models/Quiz.js";

const router = express.Router();
router.use(auth);

router.get("/", async (req, res) => {
    try {
        const subjects = await Subject.find({ userId: req.userId }).sort({ createdAt: -1 });
        res.json(subjects);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Could not load subjects" });
    }
});

router.post("/", async (req, res) => {
    const { name, code, semester } = req.body ?? {};
    if (!name?.trim()) return res.status(400).json({ error: "Subject name is required" });
    try {
        const subject = await Subject.create({ userId: req.userId, name, code, semester: semester || undefined });
        res.status(201).json(subject);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Could not add subject" });
    }
});

router.get("/stats", async (req, res) => {
    try {
        const [subjects, pdfs, last] = await Promise.all([
            Subject.countDocuments({ userId: req.userId }),
            Document.countDocuments({ userId: req.userId }),
            Quiz.findOne({ userId: req.userId, attemptedAt: { $ne: null } }).sort({ attemptedAt: -1 }),
        ]);
        res.json({ subjects, pdfs, lastScore: last ? `${last.score} / ${last.total}` : "-" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Could not load stats" });
    }
});

export default router;
