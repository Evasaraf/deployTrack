import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import AuthPage from "./pages/AuthPage";

const Placeholder = ({ name }) => <div className="card"><h2>{name}</h2></div>;

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/" element={<ProtectedRoute><Placeholder name="Dashboard" /></ProtectedRoute>} />
          <Route path="/deployments" element={<ProtectedRoute><Placeholder name="Deployments" /></ProtectedRoute>} />
          <Route path="/incidents" element={<ProtectedRoute><Placeholder name="Incidents" /></ProtectedRoute>} />
        </Routes>
      </main>
    </>
  );
}