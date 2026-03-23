"use client";
import { useEffect, useState } from "react";
import { ArrowRightLeft, ChevronRight, Plus, X } from "lucide-react";
import { supabase } from "@/utils/supabase/client";

interface Transfer {
  id: string;
  transfer_code: string;
  source_location_id: string;
  destination_location_id: string;
  status: string;
  created_at: string;
  source?: { code: string };
  destination?: { code: string };
}

const STATUS_BADGE: Record<string, string> = {
  pending: "badge-warning",
  in_transit: "badge-info",
  completed: "badge-success",
  cancelled: "badge-danger",
};

export default function TransfersPage() {
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [locations, setLocations] = useState<{ id: string; code: string; name: string }[]>([]);
  const [units, setUnits] = useState<{ id: string; unit_code: string }[]>([]);
  const [form, setForm] = useState({
    from: "",
    to: "",
    unit_ids: [] as string[],
  });
  const [saving, setSaving] = useState(false);

  async function load() {
    const { data } = await supabase
      .from("transfers")
      .select("*, source:source_location_id(code), destination:destination_location_id(code)")
      .order("created_at", { ascending: false });
    setTransfers((data ?? []) as Transfer[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
    supabase.from("locations").select("id, code, name").order("code").then(({ data }) => setLocations(data ?? []));
    supabase.from("logistic_units").select("id, unit_code").eq("status", "available").order("unit_code").then(({ data }) => setUnits(data ?? []));
  }, []);

  async function createTransfer() {
    if (!form.from || !form.to) return;
    setSaving(true);
    const fromLoc = locations.find((l) => l.id === form.from);
    const toLoc = locations.find((l) => l.id === form.to);
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const seq = String(Math.floor(Math.random() * 9000) + 1000).padStart(4, "0");
    const code = `TRF-${fromLoc?.code}-${toLoc?.code}-${date}-${seq}`;

    const { data: trf } = await supabase
      .from("transfers")
      .insert({ transfer_code: code, source_location_id: form.from, destination_location_id: form.to, status: "pending" })
      .select()
      .single();

    if (trf && form.unit_ids.length > 0) {
      await supabase.from("transfer_items").insert(form.unit_ids.map((uid) => ({ transfer_id: trf.id, logistic_unit_id: uid })));
      await supabase.from("logistic_units").update({ status: "in_transit" }).in("id", form.unit_ids);
    }

    setSaving(false);
    setShowModal(false);
    setForm({ from: "", to: "", unit_ids: [] });
    load();
  }

  return (
    <div>
      <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 className="page-title">Transfers</h1>
          <p className="page-subtitle">Movement records between locations</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> New Transfer
        </button>
      </div>

      <div className="card" style={{ overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: "2rem" }}>
            {[...Array(5)].map((_, i) => (
              <div key={i} className="skeleton" style={{ height: "52px", marginBottom: "0.5rem" }} />
            ))}
          </div>
        ) : transfers.length === 0 ? (
          <div style={{ padding: "4rem", textAlign: "center", color: "var(--text-muted)" }}>
            No transfers yet. Create your first movement.
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Transfer Code</th>
                <th>Route</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {transfers.map((t) => {
                const src = (t.source as unknown as { code: string } | null)?.code ?? "?";
                const dst = (t.destination as unknown as { code: string } | null)?.code ?? "?";
                return (
                  <tr key={t.id}>
                    <td><span className="code-tag">{t.transfer_code}</span></td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.875rem", color: "var(--text-primary)" }}>
                        <span style={{ fontWeight: 600 }}>{src}</span>
                        <ChevronRight size={14} color="var(--text-muted)" />
                        <span style={{ fontWeight: 600 }}>{dst}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${STATUS_BADGE[t.status] ?? "badge-muted"}`}>
                        {t.status}
                      </span>
                    </td>
                    <td style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
                      {new Date(t.created_at).toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div
          style={{
            position: "fixed", inset: 0,
            background: "rgba(0,0,0,0.6)",
            backdropFilter: "blur(4px)",
            display: "flex", alignItems: "center", justifyContent: "center",
            zIndex: 50,
          }}
          onClick={() => setShowModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: "16px",
              padding: "2rem",
              width: "500px",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <div style={{ fontWeight: 700, fontSize: "1.1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <ArrowRightLeft size={18} color="var(--accent)" /> New Transfer
              </div>
              <button className="btn btn-ghost" style={{ padding: "0.25rem" }} onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label className="label">From Location</label>
                <select className="input" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} style={{ background: "var(--bg-secondary)" }}>
                  <option value="">Select origin...</option>
                  {locations.map((l) => <option key={l.id} value={l.id}>{l.code} — {l.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">To Location</label>
                <select className="input" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} style={{ background: "var(--bg-secondary)" }}>
                  <option value="">Select destination...</option>
                  {locations.filter((l) => l.id !== form.from).map((l) => <option key={l.id} value={l.id}>{l.code} — {l.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Logistic Units (optional)</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", maxHeight: "200px", overflowY: "auto" }}>
                  {units.map((u) => (
                    <label key={u.id} style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                      <input
                        type="checkbox"
                        checked={form.unit_ids.includes(u.id)}
                        onChange={(e) => {
                          setForm((f) => ({
                            ...f,
                            unit_ids: e.target.checked ? [...f.unit_ids, u.id] : f.unit_ids.filter((id) => id !== u.id),
                          }));
                        }}
                      />
                      <span className="code-tag">{u.unit_code}</span>
                    </label>
                  ))}
                  {units.length === 0 && <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>No available units right now.</span>}
                </div>
              </div>
              <button className="btn btn-primary" style={{ marginTop: "0.5rem", justifyContent: "center" }} onClick={createTransfer} disabled={saving || !form.from || !form.to}>
                {saving ? "Creating..." : "Create Transfer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
