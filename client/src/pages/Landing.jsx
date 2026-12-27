import { Link } from "react-router-dom";

const features = [
    ["Summaries", "Short revision notes from your PDFs."],
    ["PYQ Chart", "See which topics repeat the most."],
    ["Quiz", "Practice MCQs from your notes."],
    ["Notes Q&A", "Ask questions from your own material."],
];

const faqs = [
    ["What can I upload?", "Syllabus, notes and previous year papers as PDF."],
    ["Are AI answers always correct?", "No. Verify important answers with your notes."],
];

export default function Landing() {
    const start = localStorage.getItem("token") ? "/dashboard" : "/auth";

    return (
        <div className="max-w-4xl mx-auto p-6 text-center space-y-12">
            <section className="pt-16 space-y-4">
                <h1 className="text-4xl font-bold">RGPV PrepLens</h1>
                <p className="text-lg">Your AI study companion for RGPV exams.</p>
                <Link to={start} className="inline-block bg-blue-600 text-white rounded-lg px-6 py-3">
                    Get Started
                </Link>
            </section>

            <section className="grid sm:grid-cols-2 gap-4">
                {features.map(([title, desc]) => (
                    <div key={title} className="border rounded-xl p-4">
                        <h3 className="font-bold">{title}</h3>
                        <p>{desc}</p>
                    </div>
                ))}
            </section>

            <section>
                <h2 className="text-2xl font-bold">How it works</h2>
                <p className="mt-2">Upload → Analyze → Revise</p>
            </section>

            <section className="space-y-3">
                <h2 className="text-2xl font-bold">FAQ</h2>
                {faqs.map(([q, a]) => (
                    <details key={q} className="border rounded-lg p-3">
                        <summary>{q}</summary>
                        <p className="mt-2">{a}</p>
                    </details>
                ))}
            </section>

            <footer className="text-sm">RGPV PrepLens · Minor Project</footer>
        </div>
    );
}