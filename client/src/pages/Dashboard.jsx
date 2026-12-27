import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";

const API = "http://localhost:5000/api/subjects";

function logout() {
    localStorage.clear();
    window.location.href = "/auth";
}

export default function Dashboard() {
    const token = localStorage.getItem("token");
    const [subjects, setSubjects] = useState([]);
    const [open, setOpen] = useState(false);
    const [error, setError] = useState("");
    const [stats, setStats] = useState(null);

    useEffect(() => {
        if (!token) return;
        fetch(API, { headers: { Authorization: `Bearer ${token}` } })
            .then(async (res) => {
                if (res.status === 401) return logout();
                const data = await res.json();
                if (!res.ok) return setError(data.error);
                setSubjects(data);
            })
            .catch(() => setError("Could not connect to the server"));
    }, [token]);

    useEffect(() => {
        if (!token) return;
        fetch(`${API}/stats`, { headers: { Authorization: `Bearer ${token}` } })
            .then((res) => (res.ok ? res.json() : null))
            .then(setStats)
            .catch(() => { });
    }, [token, subjects.length]);

    async function addSubject(e) {
        e.preventDefault();
        setError("");
        try {
            const res = await fetch(API, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify(Object.fromEntries(new FormData(e.target))),
            });
            if (res.status === 401) return logout();
            const data = await res.json();
            if (!res.ok) return setError(data.error);
            setSubjects([data, ...subjects]);
            setOpen(false);
        } catch {
            setError("Could not connect to the server");
        }
    }

    if (!token) return <Navigate to="/auth" />;

    const input = "w-full border rounded-lg p-2";

    return (
        <div className="max-w-4xl mx-auto p-6 space-y-6">
            <nav className="flex justify-between items-center border-b pb-3">
                <h1 className="text-xl font-bold">RGPV PrepLens</h1>
                <div className="space-x-3">
                    <span>{localStorage.getItem("name")}</span>
                    <button onClick={logout} className="border rounded-lg px-3 py-1">Logout</button>
                </div>
            </nav>
            {stats && (
                <div className="grid grid-cols-3 gap-4 text-center">
                    {[["Subjects", stats.subjects], ["PDFs", stats.pdfs], ["Last Quiz", stats.lastScore]].map(([label, value]) => (
                        <div key={label} className="border rounded-xl p-4">
                            <p className="text-2xl font-bold">{value}</p>
                            <p className="text-sm">{label}</p>
                        </div>
                    ))}
                </div>
            )}

            <button onClick={() => setOpen(true)} className="bg-blue-600 text-white rounded-lg px-4 py-2">
                + Add Subject
            </button>
            {error && <p className="text-red-500">{error}</p>}
            {subjects.length === 0 && <p>No subjects yet.</p>}

            <div className="grid sm:grid-cols-3 gap-4">
                {subjects.map((s) => (
                    <Link key={s._id} to={`/subjects/${s._id}`} className="border rounded-xl p-4">
                        <h3 className="font-bold">{s.name}</h3>
                        <p>{s.code}{s.semester && ` · Sem ${s.semester}`}</p>
                    </Link>
                ))}
            </div>

            {open && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center">
                    <form onSubmit={addSubject} className="w-80 space-y-3 bg-white text-black rounded-xl p-6">
                        <input name="name" placeholder="Subject name (e.g. DBMS)" required className={input} />
                        <input name="code" placeholder="Code (e.g. CS-501)" className={input} />
                        <input name="semester" type="number" min="1" max="8" placeholder="Semester" className={input} />
                        <button className="w-full bg-blue-600 text-white rounded-lg p-2">Add</button>
                        <button type="button" onClick={() => setOpen(false)} className="w-full underline">Cancel</button>
                    </form>
                </div>
            )}
        </div>
    );
}