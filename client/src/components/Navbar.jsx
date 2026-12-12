import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;

  return (
    <nav className="nav">
      <strong>DeployTrack</strong>
      <Link to="/">Dashboard</Link>
      <Link to="/deployments">Deployments</Link>
      <Link to="/incidents">Incidents</Link>
      <span className="spacer" />
      <span>{user.name}</span>
      <button onClick={() => { logout(); navigate("/login"); }}>Logout</button>
    </nav>
  );
}