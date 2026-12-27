import { useState } from "react";

export default function QuizHistory({ subjectId, token }) {
    const [rows, setRows] = useState(null);
    const [msg, setMsg] = useState("");

    async function load() {
        setMsg("Loading...");
        try {
            const res = await fetch(`http://localhost:5000/api/ai/quiz-history?subjectId=${subjectId}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();
            if (!res.ok) return setMsg(data.error);
            setRows(data);
            setMsg("");
        } catch {
            setMsg("Could not connect to the server");
        }
    }

    return (
        <div className="border rounded-xl p-4 space-y-3">
            <button onClick={load} className="underline">Show / Refresh Quiz History</button>
            <p>{msg}</p>
            {rows?.length === 0 && <p>No attempts yet.</p>}

            {rows?.length > 0 && (
                <table className="w-full text-left">
                    <thead>
                        <tr className="border-b">
                            <th>Date</th>
                            <th>File</th>
                            <th>Unit</th>
                            <th>Score</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((r) => (
                            <tr key={r._id} className="border-b">
                                <td>{new Date(r.attemptedAt).toLocaleDateString("en-IN")}</td>
                                <td>{r.docId?.title ?? "Deleted file"}</td>
                                <td>{r.unit ?? "All"}</td>
                                <td>{r.score} / {r.total}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}