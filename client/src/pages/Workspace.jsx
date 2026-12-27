import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import Summary from "./Summary.jsx";
import Quiz from "./Quiz.jsx";
import Pyq from "./Pyq.jsx";
import Chat from "./Chat.jsx";

export default function Workspace() {
    const { id } = useParams();
    const token = localStorage.getItem("token");
    const api = `http://localhost:5000/api/subjects/${id}/documents`;
    const headers = { Authorization: `Bearer ${token}` };

    const [docs, setDocs] = useState([]);
    const [msg, setMsg] = useState("");
    const [busy, setBusy] = useState(false);
    const [preview, setPreview] = useState("");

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
        <div className="max-w-4xl mx-auto p-6 space-y-6">
            <Link to="/dashboard" className="underline">← Dashboard</Link>

            <form onSubmit={handleUpload} className="border rounded-xl p-4 flex flex-wrap gap-3">
                <input name="pdf" type="file" accept=".pdf" required className="border rounded-lg p-2" />
                <select name="type" className="border rounded-lg p-2 bg-white text-black">
                    <option value="notes">Notes</option>
                    <option value="syllabus">Syllabus</option>
                    <option value="pyq">PYQ</option>
                </select>
                <select name="unit" className="border rounded-lg p-2 bg-white text-black">
                    <option value="">All units</option>
                    {[1, 2, 3, 4, 5].map((u) => (
                        <option key={u} value={u}>Unit {u}</option>
                    ))}
                </select>
                <button disabled={busy} className="bg-blue-600 text-white rounded-lg px-4 py-2 disabled:opacity-50">
                    Upload
                </button>
            </form>

            <p>{msg}</p>
            <Pyq subjectId={id} token={token} />

            {docs.map((d) => (
                <div key={d._id} className="border rounded-lg p-3 flex flex-wrap justify-between gap-3">
                    <span>
                        {d.title} · {d.type} {d.unit && `· Unit ${d.unit}`} · {d.status}
                    </span>
                    <div className="flex gap-3">
                        <button onClick={() => view(d._id)} className="underline">View</button>
                        <button onClick={() => remove(d._id)} className="underline text-red-600">Delete</button>
                    </div>
                    {d.status === "ready" && <Summary docId={d._id} api={api} token={token} />}
                    {d.status === "ready" && <Quiz docId={d._id} token={token} />}
                    {d.status === "ready" && <Chat docId={d._id} title={d.title} token={token} />}
                </div>
            ))}

            {preview && (
                <div className="space-y-2">
                    <button onClick={() => setPreview("")} className="border rounded-lg px-4 py-1">
                        ✕ Close
                    </button>
                    <iframe src={preview} title="preview" className="w-full h-[600px] border" />
                </div>
            )}
        </div>
    );
}