import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import Summary from "./Summary.jsx";
import Quiz from "./Quiz.jsx";
import Pyq from "./Pyq.jsx";
import Chat from "./Chat.jsx";
import Flashcards from "./Flashcards.jsx";
import QuizHistory from "./QuizHistory.jsx";

const TABS = ["PYQ Analyzer", "Study Chat", "Summary & Cards", "Quiz"];
const card = "bg-white border border-slate-200 rounded-2xl p-5 shadow-sm";
const field = "border border-slate-300 rounded-lg p-2 bg-white";

export default function Workspace() {
    const { id } = useParams();
    const token = localStorage.getItem("token");
    const api = `http://localhost:5000/api/subjects/${id}/documents`;
    const headers = { Authorization: `Bearer ${token}` };

    const [docs, setDocs] = useState([]);
    const [msg, setMsg] = useState("");
    const [busy, setBusy] = useState(false);
    const [preview, setPreview] = useState("");
    const [tab, setTab] = useState(TABS[0]);
    const [selected, setSelected] = useState("");

    const ready = docs.filter((d) => d.status === "ready");
    const doc = ready.find((d) => d._id === selected) ?? ready[0];

    async function load() {
        try {
            const res = await fetch(api, { headers });
            const data = await res.json();
            if (!res.ok) return setMsg(data.error);
            setDocs(data);
        } catch {
            setMsg("Could not connect to the server");
        }
    }

    useEffect(() => {
        if (token) load();
    }, [id]);

    async function handleUpload(e) {
        e.preventDefault();
        const form = e.target;
        const body = new FormData(form);
        setBusy(true);
        setMsg("Reading your PDF...");
        try {
            const res = await fetch(api, { method: "POST", headers, body });
            const data = await res.json();
            setMsg(res.ok ? "Uploaded" : data.error);
            if (res.ok) form.reset();
            await load();
        } catch {
            setMsg("Upload failed");
        }
        setBusy(false);
    }

    async function remove(docId) {
        if (!window.confirm("Delete this file?")) return;
        try {
            const res = await fetch(`${api}/${docId}`, { method: "DELETE", headers });
            if (!res.ok) return setMsg("Could not delete the file");
            setPreview("");
            setMsg("Deleted");
            await load();
        } catch {
            setMsg("Could not connect to the server");
        }
    }

    async function view(docId) {
        const res = await fetch(`${api}/${docId}/file`, { headers });
        if (!res.ok) return setMsg("Could not open the file");
        setPreview(URL.createObjectURL(await res.blob()));
    }

    if (!token) return <Navigate to="/auth" />;

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <div className="max-w-4xl mx-auto p-6 space-y-6">
                <Link to="/dashboard" className="text-blue-600">← Dashboard</Link>

                <section className={`${card} space-y-3`}>
                    <h2 className="text-lg font-bold">Your files</h2>
                    <form onSubmit={handleUpload} className="flex flex-wrap gap-3">
                        <input name="pdf" type="file" accept=".pdf" required className={field} />
                        <select name="type" className={field}>
                            <option value="notes">Notes</option>
                            <option value="syllabus">Syllabus</option>
                            <option value="pyq">PYQ</option>
                        </select>
                        <select name="unit" className={field}>
                            <option value="">All units</option>
                            {[1, 2, 3, 4, 5].map((u) => (
                                <option key={u} value={u}>Unit {u}</option>
                            ))}
                        </select>
                        <button disabled={busy} className="bg-blue-600 text-white rounded-lg px-4 py-2 disabled:opacity-50">
                            Upload
                        </button>
                    </form>
                    {msg && <p className="text-sm">{msg}</p>}

                    {docs.map((d) => (
                        <div key={d._id} className="flex justify-between gap-3 border-t pt-3">
                            <span>
                                {d.title} · {d.type} {d.unit && `· Unit ${d.unit}`} · {d.status}
                            </span>
                            <div className="flex gap-3">
                                <button onClick={() => view(d._id)} className="text-blue-600">View</button>
                                <button onClick={() => remove(d._id)} className="text-red-600">Delete</button>
                            </div>
                        </div>
                    ))}
                </section>

                {preview && (
                    <div className="space-y-2">
                        <button onClick={() => setPreview("")} className={field}>✕ Close</button>
                        <iframe src={preview} title="preview" className="w-full h-[600px] border" />
                    </div>
                )}

                <div className="flex flex-wrap gap-2">
                    {TABS.map((t) => (
                        <button
                            key={t}
                            onClick={() => setTab(t)}
                            className={`rounded-full px-4 py-2 border ${tab === t ? "bg-blue-600 text-white border-blue-600" : "bg-white border-slate-300"}`}
                        >
                            {t}
                        </button>
                    ))}
                </div>

                <section className={card}>
                    <div className={tab === "PYQ Analyzer" ? "" : "hidden"}>
                        <Pyq subjectId={id} token={token} />
                    </div>

                    <div className={tab === "PYQ Analyzer" ? "hidden" : "space-y-4"}>
                        {!doc ? (
                            <p>Upload a PDF to use this tool.</p>
                        ) : (
                            <>
                                <select value={doc._id} onChange={(e) => setSelected(e.target.value)} className={`${field} w-full`}>
                                    {ready.map((d) => (
                                        <option key={d._id} value={d._id}>{d.title}</option>
                                    ))}
                                </select>

                                <div key={doc._id}>
                                    <div className={tab === "Study Chat" ? "" : "hidden"}>
                                        <Chat docId={doc._id} title={doc.title} token={token} />
                                    </div>
                                    <div className={tab === "Summary & Cards" ? "space-y-4" : "hidden"}>
                                        <Summary docId={doc._id} api={api} token={token} />
                                        <Flashcards docId={doc._id} token={token} />
                                    </div>
                                    <div className={tab === "Quiz" ? "space-y-4" : "hidden"}>
                                        <Quiz docId={doc._id} token={token} />
                                        <QuizHistory subjectId={id} token={token} />
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
}