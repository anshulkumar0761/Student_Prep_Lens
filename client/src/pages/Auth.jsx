import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Auth() {
    const [mode, setMode] = useState("login");
    const [error, setError] = useState("");
    const navigate = useNavigate();

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");
        const body = Object.fromEntries(new FormData(e.target));
        try {
            const res = await fetch(`http://localhost:5000/api/auth/${mode}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            const data = await res.json();
            if (!res.ok) return setError(data.error);
            localStorage.setItem("token", data.token);
            localStorage.setItem("name", data.user.name);
            navigate("/dashboard");
        } catch {
            setError("Could not connect to the server");
        }
    }

    const input = "w-full border rounded-lg p-2";

    return (
        <div className="min-h-screen flex items-center justify-center">
            <form onSubmit={handleSubmit} className="w-80 space-y-3 border rounded-xl p-6">
                <h1 className="text-2xl font-bold text-center">RGPV PrepLens</h1>
                {mode === "signup" && <input name="name" placeholder="Name" required className={input} />}
                <input name="email" type="email" placeholder="Email" required className={input} />
                <input name="password" type="password" placeholder="Password" minLength={6} required className={input} />
                {error && <p className="text-red-500 text-sm">{error}</p>}
                <button className="w-full bg-blue-600 text-white rounded-lg p-2">
                    {mode === "login" ? "Login" : "Sign up"}
                </button>
                <button type="button" onClick={() => setMode(mode === "login" ? "signup" : "login")} className="w-full text-sm underline">
                    {mode === "login" ? "Create a new account" : "Already have an account? Login"}
                </button>
            </form>
        </div>
    );
}