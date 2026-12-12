import { useEffect, useState } from "react";
import api, { errorMessage } from "../services/api";

const pretty = (k) => k.replace(/([A-Z])/g, " $1").replace(/[_-]/g, " ");

function Block({ title, value }) {
  let body;
  if (Array.isArray(value)) {
    const cols = value.length ? Object.keys(value[0]) : [];
    body = value.length === 0 ? <p>No data yet.</p> : (
      <table>
        <thead><tr>{cols.map((c) => <th key={c}>{pretty(c)}</th>)}</tr></thead>
        <tbody>
          {value.map((row, i) => (
            <tr key={i}>{cols.map((c) => <td key={c}>{String(row[c])}</td>)}</tr>
          ))}
        </tbody>
      </table>
    );
  } else if (value && typeof value === "object") {
    body = (
      <table><tbody>
        {Object.entries(value).map(([k, v]) => (
          <tr key={k}><td>{pretty(k)}</td><td>{typeof v === "object" ? JSON.stringify(v) : String(v)}</td></tr>
        ))}
      </tbody></table>
    );
  } else {
    body = <p style={{ fontSize: 32, margin: 0 }}>{String(value)}</p>;
  }
  return <div className="card"><h3 style={{ marginTop: 0 }}>{pretty(title)}</h3>{body}</div>;
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/stats/overview")
      .then((r) => setStats(r.data.data || r.data))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!stats) return <p>Loading...</p>;

  const { success, ...rest } = stats;
  return (
    <>
      <h2>Dashboard</h2>
      {Object.entries(rest).map(([k, v]) => <Block key={k} title={k} value={v} />)}
    </>
  );
}