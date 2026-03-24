"use client";
import { useEffect, useState, useCallback } from "react";
import { Package, Search, Plus, X } from "lucide-react";
import { supabase } from "@/utils/supabase/client";

interface Unit {
  id: string;
  unit_code: string;
  packaging_type: string;
  quantity: number;
  status: string;
  created_at: string;
  parts?: { part_number: string; description: string };
  locations?: { code: string };
}

const PKG_BADGE: Record<string, string> = {
  U: "badge-muted",
  B: "badge-info",
  L: "badge-warning",
  MIX: "badge-success",
};

export default function UnitsPage() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [parts, setParts] = useState<{ id: string; part_number: string }[]>([]);
  const [locations, setLocations] = useState<{ id: string; code: string; name: string }[]>([]);
  const [form, setForm] = useState({ part_id: "", packaging_type: "U", quantity: "1", location_id: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("logistic_units")
      .select("*, parts(part_number, description), locations:current_location_id(code)")
      .order("created_at", { ascending: false })
      .limit(100);
    
    // Supabase returns related objects as arrays when joining
    const formatted = (data ?? []).map((u: any) => ({
      ...u,
      parts: Array.isArray(u.parts) ? u.parts[0] : u.parts,
      locations: Array.isArray(u.locations) ? u.locations[0] : u.locations,
    }));

    setUnits(formatted as Unit[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    supabase.from("parts").select("id, part_number").order("part_number").then(({ data }) => setParts(data ?? []));
    supabase.from("locations").select("id, code, name").order("code").then(({ data }) => setLocations(data ?? []));
  }, [load]);

  async function createUnit() {
    if (!form.part_id || !form.location_id) return;
    setSaving(true);
    const part = parts.find((p) => p.id === form.part_id);
    const loc = locations.find((l) => l.id === form.location_id);
    const qty = String(form.quantity).padStart(2, "0");
    const serial = String(Math.floor(Math.random() * 999000) + 1000).padStart(6, "0");
    const unit_code = `${part?.part_number}-${form.packaging_type}${qty}-${serial}`;

    await supabase.from("logistic_units").insert({
      unit_code,
      part_id: form.part_id,
      packaging_type: form.packaging_type,
      quantity: parseInt(form.quantity),
      current_location_id: form.location_id,
      status: "available",
    });

    setSaving(false);
    setShowModal(false);
    setForm({ part_id: "", packaging_type: "U", quantity: "1", location_id: "" });
    load();
  }

  const filtered = units.filter(
    (u) =>
      u.unit_code.toLowerCase().includes(search.toLowerCase()) ||
      u.parts?.part_number?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 className="page-title">Logistic Units</h1>
          <p className="page-subtitle">All tracked packaging units across the system</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> New Unit
        </button>
      </div>

      {/* Search */}
      <div style={{ position: "relative", marginBottom: "1.5rem", maxWidth: "380px" }}>
        <Search size={16} style={{ position: "absolute", left: "0.875rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
        <input
          className="input"
          style={{ paddingLeft: "2.5rem" }}
          placeholder="Search by code or part number..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="card" style={{ overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: "2rem" }}>
            {[...Array(6)].map((_, i) => (
              <div key={i} className="skeleton" style={{ height: "52px", marginBottom: "0.5rem" }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: "4rem", textAlign: "center", color: "var(--text-muted)" }}>
            {search ? "No units match your search." : "No logistic units found. Create your first one."}
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Unit Code</th>
                  <th>Part</th>
                  <th>Type</th>
                  <th>Qty</th>
                  <th>Location</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id}>
                    <td><span className="code-tag">{u.unit_code}</span></td>
                    <td>
                      <span style={{ color: "var(--text-primary)", fontSize: "0.85rem" }}>
                        {u.parts?.part_number ?? "—"}
                      </span>
                      {u.parts?.description && (
                        <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{u.parts.description}</div>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${PKG_BADGE[u.packaging_type] ?? "badge-muted"}`}>
                        {u.packaging_type}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600, color: "var(--text-primary)" }}>{u.quantity}</td>
                    <td>
                      {u.locations?.code ? (
                        <span className="badge badge-muted">{u.locations.code}</span>
                      ) : "—"}
                    </td>
                    <td>
                      <span className={`badge ${
                        u.status === "available" ? "badge-success" :
                        u.status === "in_transit" ? "badge-info" :
                        "badge-muted"
                      }`}>
                        {u.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
                <Package size={18} color="var(--accent)" /> New Logistic Unit
              </div>
              <button className="btn btn-ghost" style={{ padding: "0.25rem" }} onClick={() => setShowModal(false)}><X size={18} /></button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label className="label">Part</label>
                <select className="input" value={form.part_id} onChange={(e) => setForm({ ...form, part_id: e.target.value })} style={{ background: "var(--bg-secondary)" }}>
                  <option value="">Select part...</option>
                  {parts.map((p) => <option key={p.id} value={p.id}>{p.part_number}</option>)}
                </select>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div>
                  <label className="label">Packaging Type</label>
                  <select className="input" value={form.packaging_type} onChange={(e) => setForm({ ...form, packaging_type: e.target.value })} style={{ background: "var(--bg-secondary)" }}>
                    <option value="U">U — Unit</option>
                    <option value="B">B — Box</option>
                    <option value="L">L — Blister</option>
                    <option value="MIX">MIX — Mixed</option>
                  </select>
                </div>
                <div>
                  <label className="label">Quantity</label>
                  <input className="input" type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="label">Location</label>
                <select className="input" value={form.location_id} onChange={(e) => setForm({ ...form, location_id: e.target.value })} style={{ background: "var(--bg-secondary)" }}>
                  <option value="">Select location...</option>
                  {locations.map((l) => <option key={l.id} value={l.id}>{l.code} — {l.name}</option>)}
                </select>
              </div>
              <button className="btn btn-primary" style={{ justifyContent: "center", marginTop: "0.5rem" }} onClick={createUnit} disabled={saving || !form.part_id || !form.location_id}>
                {saving ? "Creating..." : "Create Unit"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
