import { useState } from "react";

export default function Flashcards({ docId, token }) {
    const [cards, setCards] = useState([]);
    const [index, setIndex] = useState(0);
    const [flipped, setFlipped] = useState(false);
    const [msg, setMsg] = useState("");

    async function generate() {
        setMsg("Creating flashcards...");
        setCards([]);
        try {
            const res = await fetch("http://localhost:5000/api/ai/flashcards", {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ docId }),
            });
            const data = await res.json();
            if (!res.ok) return setMsg(data.error);
            setCards(data);
            setIndex(0);
            setFlipped(false);
            setMsg("");
        } catch {
            setMsg("Could not connect to the server");
        }
    }

    function move(step) {
        setIndex(index + step);
        setFlipped(false);
    }

    return (
        <div className="w-full space-y-3">
            <button onClick={generate} className="underline">Flashcards</button>
            <p>{msg}</p>

            {cards.length > 0 && (
                <div className="space-y-2">
                    <button onClick={() => setFlipped(!flipped)} className="w-full min-h-40 border rounded-xl p-6 text-lg">
                        {flipped ? cards[index].back : cards[index].front}
                    </button>
                    <div className="flex justify-between">
                        <button onClick={() => move(-1)} disabled={index === 0} className="underline disabled:opacity-40">← Prev</button>
                        <span>{index + 1} / {cards.length} · click card to flip</span>
                        <button onClick={() => move(1)} disabled={index === cards.length - 1} className="underline disabled:opacity-40">Next →</button>
                    </div>
                </div>
            )}
        </div>
    );
}