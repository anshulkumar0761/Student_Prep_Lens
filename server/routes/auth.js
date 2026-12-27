import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const router = express.Router();

const sendToken = (res, user) => {
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: { name: user.name, email: user.email } });
};

router.post("/signup", async (req, res) => {
    const { name, email, password } = req.body ?? {};
    if (!name || !email || typeof password !== "string" || password.length < 6) {
        return res.status(400).json({ error: "Enter name, email and a password of 6+ characters" });
    }
    try {
        const passwordHash = await bcrypt.hash(password, 10);
        const user = await User.create({ name, email, passwordHash });
        sendToken(res, user);
    } catch (err) {
        if (err.code === 11000) return res.status(409).json({ error: "Email is already registered" });
        console.error(err);
        res.status(500).json({ error: "Signup failed" });
    }
});

router.post("/login", async (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== "string" || typeof password !== "string") {
        return res.status(400).json({ error: "Enter email and password" });
    }
    try {
        const user = await User.findOne({ email: email.toLowerCase().trim() });
        if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
            return res.status(401).json({ error: "Incorrect email or password" });
        }
        sendToken(res, user);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Login failed" });
    }
});

export default router;