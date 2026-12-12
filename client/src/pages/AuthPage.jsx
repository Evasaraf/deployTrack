import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../services/api";

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 8) return setError("Password must be at least 8 characters");
    setBusy(true);
    try {
      if (isRegister) await register(form.name, form.email, form.password);
      else await login(form.email, form.password);
      navigate("/");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card auth">
      <h2>{isRegister ? "Create account" : "Log in"}</h2>
      {error && <p className="error">{error}</p>}
      <form onSubmit={onSubmit}>
        {isRegister && (
          <input name="name" placeholder="Name" value={form.name} onChange={onChange} required />
        )}
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={onChange} required />
        <input name="password" type="password" placeholder="Password (8+ chars)" value={form.password} onChange={onChange} required />
        <button disabled={busy}>{busy ? "Please wait..." : isRegister ? "Register" : "Log in"}</button>
      </form>
      <p>
        {isRegister ? <>Have an account? <Link to="/login">Log in</Link></>
                    : <>New here? <Link to="/register">Register</Link></>}
      </p>
    </div>
  );
}