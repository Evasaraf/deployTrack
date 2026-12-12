import { useEffect, useState, useCallback } from "react";
import api, { errorMessage } from "../services/api";
import Pager from "../components/Pager";
import { useAuth } from "../context/AuthContext";

const SEVERITIES = ["P1", "P2", "P3", "P4"];
const STATUSES = ["open", "investigating", "resolved"];
const empty = { title: "", description: "", severity: "P3", service: "", relatedDeployment: "" };

export default function Incidents() {
  const { user } = useAuth();
  const myId = user?._id || user?.id;
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({});
  const [deployments, setDeployments] = useState([]);
  const [filters, setFilters] = useState({ severity: "", status: "" });
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(empty);
  const [openId, setOpenId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: 8 };
      Object.entries(filters).forEach(([k, v]) => v && (params[k] = v));
      const { data } = await api.get("/incidents", { params });
      setItems(data.data || []);
      setPagination(data.pagination || {});
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    api.get("/deployments", { params: { limit: 50 } })
      .then((r) => setDeployments(r.data.data || []))
      .catch(() => {});
  }, []);

  const setFilter = (e) => {
    setPage(1);
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };
  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const create = async (e) => {
    e.preventDefault();
    setError("");
    const body = { ...form, status: "open" };
    if (!body.relatedDeployment) delete body.relatedDeployment;
    try {
      await api.post("/incidents", body);
      setForm(empty);
      setPage(1);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const openDetail = async (id) => {
    if (openId === id) { setOpenId(null); setDetail(null); return; }
    setOpenId(id);
    setDetail(null);
    try {
      const { data } = await api.get(`/incidents/${id}`);
      setDetail(data.data);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const addUpdate = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    try {
      await api.post(`/incidents/${openId}/updates`, { message });
      setMessage("");
      const { data } = await api.get(`/incidents/${openId}`);
      setDetail(data.data);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const changeStatus = async (id, status) => {
    try {
      await api.put(`/incidents/${id}`, { status });
      load();
      if (openId === id) {
        const { data } = await api.get(`/incidents/${id}`);
        setDetail(data.data);
      }
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this incident?")) return;
    try {
      await api.delete(`/incidents/${id}`);
      setOpenId(null);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const canEdit = (i) => {
    const owner = i.createdBy?._id || i.createdBy;
    return user?.role === "admin" || String(owner) === String(myId);
  };

  return (
    <>
      <div className="card">
        <h2>Report an incident</h2>
        <form onSubmit={create}>
          <div className="row">
            <input name="title" placeholder="Title" value={form.title} onChange={onChange} required />
            <input name="service" placeholder="Service" value={form.service} onChange={onChange} required />
            <select name="severity" value={form.severity} onChange={onChange}>
              {SEVERITIES.map((x) => <option key={x}>{x}</option>)}
            </select>
          </div>
          <textarea name="description" placeholder="What is happening?" value={form.description} onChange={onChange} required />
          <select name="relatedDeployment" value={form.relatedDeployment} onChange={onChange}>
            <option value="">Caused by deployment (optional)</option>
            {deployments.map((d) => (
              <option key={d._id} value={d._id}>{d.service} {d.version} ({d.environment})</option>
            ))}
          </select>
          <button>Create incident</button>
        </form>
      </div>

      <div className="card">
        <h2>Incidents</h2>
        <div className="row">
          <select name="severity" value={filters.severity} onChange={setFilter}>
            <option value="">All severities</option>
            {SEVERITIES.map((x) => <option key={x}>{x}</option>)}
          </select>
          <select name="status" value={filters.status} onChange={setFilter}>
            <option value="">All statuses</option>
            {STATUSES.map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>
        {error && <p className="error">{error}</p>}
        {loading ? <p>Loading...</p> : items.length === 0 ? <p>No incidents found.</p> : items.map((i) => (
          <div key={i._id} className="card">
            <div className="row" style={{ alignItems: "center" }}>
              <strong>[{i.severity}] {i.title}</strong>
              <span>{i.service}</span>
              {canEdit(i) ? (
                <select value={i.status} onChange={(e) => changeStatus(i._id, e.target.value)}>
                  {STATUSES.map((x) => <option key={x}>{x}</option>)}
                </select>
              ) : <span>{i.status}</span>}
              <button onClick={() => openDetail(i._id)}>{openId === i._id ? "Hide" : "Details"}</button>
              {canEdit(i) && <button className="danger" onClick={() => remove(i._id)}>Delete</button>}
            </div>
            {openId === i._id && (
              <div>
                {!detail ? <p>Loading...</p> : (
                  <>
                    <p>{detail.description}</p>
                    {detail.relatedDeployment && (
                      <p>Linked deployment: {detail.relatedDeployment.service} {detail.relatedDeployment.version} ({detail.relatedDeployment.environment})</p>
                    )}
                    <h4>Timeline</h4>
                    {(detail.updates || []).length === 0 ? <p>No updates yet.</p> : (
                      <ul>
                        {detail.updates.map((u, idx) => (
                          <li key={idx}>{u.message} <small>({new Date(u.at).toLocaleString()})</small></li>
                        ))}
                      </ul>
                    )}
                    <form onSubmit={addUpdate} className="row">
                      <input placeholder="Add an update" value={message} onChange={(e) => setMessage(e.target.value)} />
                      <button>Post</button>
                    </form>
                  </>
                )}
              </div>
            )}
          </div>
        ))}
        <Pager page={page} totalPages={pagination.totalPages} onChange={setPage} />
      </div>
    </>
  );
}