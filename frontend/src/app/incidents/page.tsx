"use client";
import { useEffect, useState } from "react";
import { AlertTriangle, Plus, X } from "lucide-react";
import { supabase } from "@/utils/supabase/client";

interface Incident {
  id: string;
  type: string;
  description: string;
  severity: string;
  created_at: string;
  locations?: { code: string };
}

const SEV_BADGE: Record<string, string> = {
  low: "badge-muted",
  medium: "badge-warning",
  high: "badge-danger",
  critical: "badge-danger",
};

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [locations, setLocations] = useState<{ id: string; code: string; name: string }[]>([]);
  const [form, setForm] = useState({ type: "", description: "", severity: "low", location_id: "" });
  const [saving, setSaving] = useState(false);

  async function load() {
    const { data } = await supabase
      .from("incidents")
      .select("*, locations:location_id(code)")
      .order("created_at", { ascending: false });
    setIncidents((data ?? []) as Incident[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
    supabase.from("locations").select("id, code, name").order("code").then(({ data }) => setLocations(data ?? []));
  }, []);

  async function createIncident() {
    if (!form.type) return;
    setSaving(true);
    await supabase.from("incidents").insert({
      type: form.type,
      description: form.description,
      severity: form.severity,
      location_id: form.location_id || null,
    });
    setSaving(false);
    setShowModal(false);
    setForm({ type: "", description: "", severity: "low", location_id: "" });
    load();
  }

  return (
    <div>
      <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 className="page-title">Incidents</h1>
          <p className="page-subtitle">Operational issues, delays, and machine failures</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> Log Incident
        </button>
      </div>

      <div className="card" style={{ overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: "2rem" }}>
            {[...Array(5)].map((_, i) => (
              <div key={i} className="skeleton" style={{ height: "52px", marginBottom: "0.5rem" }} />
            ))}
          </div>
        ) : incidents.length === 0 ? (
          <div style={{ padding: "4rem", textAlign: "center", color: "var(--text-muted)" }}>
            No incidents logged. System is running smoothly.
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Description</th>
                <th>Severity</th>
                <th>Location</th>
                <th>Logged</th>
              </tr>
            </thead>
            <tbody>
              {incidents.map((inc) => (
                <tr key={inc.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <AlertTriangle size={14} color={inc.severity === "high" || inc.severity === "critical" ? "var(--danger)" : "var(--warning)"} />
                      <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>{inc.type}</span>
                    </div>
                  </td>
                  <td style={{ maxWidth: "300px" }}>
                    <span style={{ overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                      {inc.description || "—"}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${SEV_BADGE[inc.severity] ?? "badge-muted"}`}>{inc.severity}</span>
                  </td>
                  <td>
                    {inc.locations?.code ? <span className="badge badge-muted">{inc.locations.code}</span> : "—"}
                  </td>
                  <td style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
                    {new Date(inc.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}
          onClick={() => setShowModal(false)}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "16px", padding: "2rem", width: "480px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <div style={{ fontWeight: 700, fontSize: "1.1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <AlertTriangle size={18} color="var(--warning)" /> Log Incident
              </div>
              <button className="btn btn-ghost" style={{ padding: "0.25rem" }} onClick={() => setShowModal(false)}><X size={18} /></button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label className="label">Incident Type</label>
                <input className="input" placeholder="e.g. machine_failure, delay, shortage..." value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea className="input" rows={3} placeholder="Describe the incident..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ resize: "vertical" }} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div>
                  <label className="label">Severity</label>
                  <select className="input" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })} style={{ background: "var(--bg-secondary)" }}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="label">Location (optional)</label>
                  <select className="input" value={form.location_id} onChange={(e) => setForm({ ...form, location_id: e.target.value })} style={{ background: "var(--bg-secondary)" }}>
                    <option value="">None</option>
                    {locations.map((l) => <option key={l.id} value={l.id}>{l.code}</option>)}
                  </select>
                </div>
              </div>
              <button className="btn btn-primary" style={{ justifyContent: "center", marginTop: "0.5rem" }} onClick={createIncident} disabled={saving || !form.type}>
                {saving ? "Logging..." : "Log Incident"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
