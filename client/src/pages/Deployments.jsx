import { useEffect, useState, useCallback } from "react";
import api, { errorMessage } from "../services/api";
import Pager from "../components/Pager";
import { useAuth } from "../context/AuthContext";

const ENVS = ["dev", "staging", "prod"];
const STATUSES = ["success", "failed", "rolled-back"];
const empty = { service: "", version: "", environment: "dev", status: "success", notes: "" };

export default function Deployments() {
  const { user } = useAuth();
  const myId = user?._id || user?.id;
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({ environment: "", status: "", search: "" });
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: 8 };
      Object.entries(filters).forEach(([k, v]) => v && (params[k] = v));
      const { data } = await api.get("/deployments", { params });
      setItems(data.data || []);
      setPagination(data.pagination || {});
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => { load(); }, [load]);

  const setFilter = (e) => {
    setPage(1);
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };
  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const create = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/deployments", form);
      setForm(empty);
      setPage(1);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const changeStatus = async (id, status) => {
    try {
      await api.put(`/deployments/${id}`, { status });
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this deployment?")) return;
    try {
      await api.delete(`/deployments/${id}`);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const canEdit = (d) => {
    const owner = d.deployedBy?._id || d.deployedBy;
    return user?.role === "admin" || String(owner) === String(myId);
  };

  return (
    <>
      <div className="card">
        <h2>Log a deployment</h2>
        <form onSubmit={create}>
          <div className="row">
            <input name="service" placeholder="Service (e.g. payments-api)" value={form.service} onChange={onChange} required />
            <input name="version" placeholder="Version (e.g. v1.2.0)" value={form.version} onChange={onChange} required />
            <select name="environment" value={form.environment} onChange={onChange}>
              {ENVS.map((x) => <option key={x}>{x}</option>)}
            </select>
            <select name="status" value={form.status} onChange={onChange}>
              {STATUSES.map((x) => <option key={x}>{x}</option>)}
            </select>
          </div>
          <input name="notes" placeholder="Notes (optional)" value={form.notes} onChange={onChange} />
          <button>Add deployment</button>
        </form>
      </div>

      <div className="card">
        <h2>Deployments</h2>
        <div className="row">
          <input name="search" placeholder="Search service, version, notes" value={filters.search} onChange={setFilter} />
          <select name="environment" value={filters.environment} onChange={setFilter}>
            <option value="">All environments</option>
            {ENVS.map((x) => <option key={x}>{x}</option>)}
          </select>
          <select name="status" value={filters.status} onChange={setFilter}>
            <option value="">All statuses</option>
            {STATUSES.map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>
        {error && <p className="error">{error}</p>}
        {loading ? <p>Loading...</p> : items.length === 0 ? <p>No deployments found.</p> : (
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr><th>Service</th><th>Version</th><th>Env</th><th>Status</th><th>By</th><th>When</th><th></th></tr>
              </thead>
              <tbody>
                {items.map((d) => (
                  <tr key={d._id}>
                    <td>{d.service}</td>
                    <td>{d.version}</td>
                    <td>{d.environment}</td>
                    <td>
                      {canEdit(d) ? (
                        <select value={d.status} onChange={(e) => changeStatus(d._id, e.target.value)}>
                          {STATUSES.map((x) => <option key={x}>{x}</option>)}
                        </select>
                      ) : d.status}
                    </td>
                    <td>{d.deployedBy?.name || "-"}</td>
                    <td>{new Date(d.createdAt).toLocaleString()}</td>
                    <td>{canEdit(d) && <button className="danger" onClick={() => remove(d._id)}>Delete</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={page} totalPages={pagination.totalPages} onChange={setPage} />
      </div>
    </>
  );
}