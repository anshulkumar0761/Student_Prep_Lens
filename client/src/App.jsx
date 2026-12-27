import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Auth from "./pages/Auth.jsx";

function Dashboard() {
  if (!localStorage.getItem("token")) return <Navigate to="/auth" />;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Welcome, {localStorage.getItem("name")}</h1>
      <button
        className="mt-4 border rounded-lg px-4 py-2"
        onClick={() => {
          localStorage.clear();
          window.location.href = "/auth";
        }}
      >
        Logout
      </button>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/auth" element={<Auth />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="*" element={<Navigate to="/auth" />} />
      </Routes>
    </BrowserRouter>
  );
}
