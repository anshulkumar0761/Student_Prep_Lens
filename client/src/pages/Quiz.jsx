import { useState } from "react";

const API = "http://localhost:5000/api/ai/quiz";

export default function Quiz({ docId, token }) {
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [count, setCount] = useState(5);
  const [msg, setMsg] = useState("");

  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

  async function post(url, body) {
    try {
      const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) return setMsg(data.error);
      setMsg("");
      return data;
    } catch {
      setMsg("Could not connect to the server");
    }
  }

  async function generate() {
    setMsg("Creating quiz...");
    setQuiz(null);
    setAnswers({});
    setResult(null);
    const data = await post(API, { docId, count });
    if (data) setQuiz(data);
  }

  async function submit() {
    const data = await post(`${API}/${quiz._id}/submit`, {
      answers: quiz.questions.map((_, i) => answers[i] ?? null),
    });
    if (data) setResult(data);
  }

  return (
    <div className="w-full space-y-3">
      <div className="flex gap-3">
        <select value={count} onChange={(e) => setCount(Number(e.target.value))} className="border rounded-lg px-2 bg-white text-black">
          {[5, 10, 15].map((n) => (
            <option key={n} value={n}>{n} questions</option>
          ))}
        </select>
        <button onClick={generate} className="underline">Generate Quiz</button>
      </div>
      <p>{msg}</p>

      {quiz?.questions.map((x, i) => (
        <div key={i} className="space-y-1">
          <p className="font-bold">{i + 1}. {x.q}</p>
          {x.options.map((opt, j) => (
            <label key={j} className={`block ${result && j === x.answerIndex ? "text-green-600" : ""} ${result && answers[i] === j && j !== x.answerIndex ? "text-red-600" : ""}`}>
              <input
                type="radio"
                name={`${quiz._id}-${i}`}
                checked={answers[i] === j}
                disabled={!!result}
                onChange={() => setAnswers({ ...answers, [i]: j })}
              />{" "}
              {opt}
            </label>
          ))}
          {result && <p className="text-sm">{x.explanation}</p>}
        </div>
      ))}

      {quiz && !result && (
        <button onClick={submit} className="bg-blue-600 text-white rounded-lg px-4 py-2">Submit</button>
      )}
      {result && <p className="text-xl font-bold">Score: {result.score} / {result.total}</p>}
    </div>
  );
}