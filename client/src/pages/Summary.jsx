import { useState } from "react";
import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

async function cropDiagrams(buffer, diagrams) {
    const pdf = await pdfjs.getDocument({ data: buffer }).promise;
    const images = [];
    for (const { page, box } of diagrams) {
        try {
            const p = await pdf.getPage(page);
            const viewport = p.getViewport({ scale: 2 });
            const full = document.createElement("canvas");
            full.width = viewport.width;
            full.height = viewport.height;
            await p.render({ canvas: full, viewport }).promise;

            const pad = 15;
            const [y1, x1, y2, x2] = box;
            const x = (Math.max(x1 - pad, 0) / 1000) * full.width;
            const y = (Math.max(y1 - pad, 0) / 1000) * full.height;
            const w = (Math.min(x2 + pad, 1000) / 1000) * full.width - x;
            const h = (Math.min(y2 + pad, 1000) / 1000) * full.height - y;

            const cut = document.createElement("canvas");
            cut.width = w;
            cut.height = h;
            cut.getContext("2d").drawImage(full, x, y, w, h, 0, 0, w, h);
            images.push(cut.toDataURL());
        } catch {
            images.push(null);
        }
    }
    return images;
}

export default function Summary({ docId, api, token }) {
    const [parts, setParts] = useState([]);
    const [images, setImages] = useState([]);
    const [msg, setMsg] = useState("");

    async function make() {
        setMsg("Creating summary...");
        setParts([]);
        try {
            const headers = { Authorization: `Bearer ${token}` };
            const res = await fetch("http://localhost:5000/api/ai/summary", {
                method: "POST",
                headers: { ...headers, "Content-Type": "application/json" },
                body: JSON.stringify({ docId }),
            });
            const data = await res.json();
            if (!res.ok) return setMsg(data.error);

            const file = await fetch(`${api}/${docId}/file`, { headers });
            setImages(await cropDiagrams(await file.arrayBuffer(), data.diagrams));
            setParts(data.summary.split(/(\[DIAGRAM \d+\])/));
            setMsg("");
        } catch (err) {
            console.error(err);
            setMsg("Could not create the summary");
        }
    }

    return (
        <div className="w-full">
            <button onClick={make} className="underline">Summarize</button>
            <p>{msg}</p>
            {parts.map((part, i) => {
                const match = part.match(/\[DIAGRAM (\d+)\]/);
                if (!match) return <p key={i} className="whitespace-pre-wrap">{part}</p>;
                const src = images[match[1] - 1];
                return src ? <img key={i} src={src} alt={`Diagram ${match[1]}`} className="my-2 max-w-full border" /> : null;
            })}
        </div>
    );
}