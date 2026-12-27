import { useState } from "react";

const API = "http://localhost:5000/api/ai/chat";

export default function Chat({ docId, title, token }) {
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [question, setQuestion] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

    async function call(url, options) {
        setError("");
        try {
            const res = await fetch(url, { ...options, headers });
            const data = await res.json();
            if (!res.ok) return setError(data.error);
            return data;
        } catch {
            setError("Could not connect to the server");
        }
    }

    async function toggle() {
        setOpen(!open);
        if (open) return;
        const data = await call(`${API}/${docId}`);
        if (data) setMessages(data);
    }

    async function send(e) {
        e.preventDefault();
        const q = question.trim();
        if (!q) return;
        setBusy(true);
        const answer = await call(API, { method: "POST", body: JSON.stringify({ docId, question: q }) });
        if (answer) {
            setMessages((old) => [...old, { _id: `q-${answer._id}`, role: "user", content: q }, answer]);
            setQuestion("");
        }
        setBusy(false);
    }

    async function clear() {
        if (await call(`${API}/${docId}`, { method: "DELETE" })) setMessages([]);
    }

    return (
        <div className="w-full space-y-3">
            <button onClick={toggle} className="underline">{open ? "Close Chat" : "Ask from Notes"}</button>

            {open && (
                <div className="border rounded-lg p-3 space-y-3">
                    <p className="text-sm">Source: {title}</p>
                    <div className="max-h-96 overflow-y-auto space-y-2">
                        {messages.map((m) => (
                            <p key={m._id} className={`whitespace-pre-wrap rounded-lg border p-2 ${m.role === "user" ? "ml-10" : "mr-10"}`}>
                                <b>{m.role === "user" ? "You" : "PrepLens"}: </b>
                                {m.content}
                            </p>
                        ))}
                    </div>
                    {busy && <p>Thinking...</p>}
                    {error && <p className="text-red-600">{error}</p>}
                    <form onSubmit={send} className="flex gap-2">
                        <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask a question" className="flex-1 border rounded-lg p-2" />
                        <button disabled={busy} className="bg-blue-600 text-white rounded-lg px-4 disabled:opacity-50">Send</button>
                    </form>
                    <button onClick={clear} className="text-sm underline">Clear Chat</button>
                </div>
            )}
        </div>
    );
}