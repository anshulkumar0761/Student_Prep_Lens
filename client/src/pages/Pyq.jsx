import { useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function Pyq({ subjectId, token }) {
    const [stats, setStats] = useState([]);
    const [msg, setMsg] = useState("");
    const [busy, setBusy] = useState(false);

    async function analyze() {
        setBusy(true);
        setStats([]);
        setMsg("Analyzing papers...");
        try {
            const res = await fetch("http://localhost:5000/api/ai/pyq-analyze", {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ subjectId }),
            });
            const data = await res.json();
            if (res.ok) {
                setStats(data.topicStats);
                setMsg("AI grouping can be wrong. Check important topics in the papers.");
            } else setMsg(data.error);
        } catch {
            setMsg("Could not connect to the server");
        }
        setBusy(false);
    }

    return (
        <div className="border rounded-xl p-4 space-y-4">
            <button onClick={analyze} disabled={busy} className="bg-blue-600 text-white rounded-lg px-4 py-2 disabled:opacity-50">
                Analyze PYQs
            </button>
            <p>{msg}</p>

            {stats.length > 0 && (
                <ResponsiveContainer width="100%" height={Math.max(stats.slice(0, 10).length * 45, 200)}>
                    <BarChart data={stats.slice(0, 10)} layout="vertical">
                        <XAxis type="number" allowDecimals={false} />
                        <YAxis type="category" dataKey="topic" width={180} />
                        <Tooltip />
                        <Bar dataKey="count" name="Times asked" fill="#2563eb" />
                    </BarChart>
                </ResponsiveContainer>
            )}

            {stats.map((t) => (
                <details key={t.topic} className="border rounded-lg p-3">
                    <summary>
                        {t.topic} · asked {t.count}× · {t.marksWeight} marks {t.unit > 0 && `· Unit ${t.unit}`} · {t.years.join(", ")}
                    </summary>
                    <ul className="list-disc pl-6 mt-2">
                        {t.questions.map((q, i) => (
                            <li key={i}>{q}</li>
                        ))}
                    </ul>
                </details>
            ))}
        </div>
    );
}