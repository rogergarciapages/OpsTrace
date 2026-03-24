"use client";
import { useEffect, useState } from "react";
import { MapPin, Package } from "lucide-react";
import { supabase } from "@/utils/supabase/client";

interface Location {
  id: string;
  code: string;
  name: string;
  created_at: string;
}

interface Inventory {
  part_number: string;
  total_quantity: number;
}

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [inventory, setInventory] = useState<Inventory[]>([]);
  const [loading, setLoading] = useState(true);
  const [invLoading, setInvLoading] = useState(false);

  useEffect(() => {
    supabase
      .from("locations")
      .select("*")
      .order("code")
      .then(({ data }) => {
        setLocations(data ?? []);
        setLoading(false);
      });
  }, []);

  async function selectLocation(loc: Location) {
    setSelected(loc.code);
    setInvLoading(true);
    const { data } = await supabase
      .from("logistic_units")
      .select("quantity, parts(part_number)")
      .eq("current_location_id", loc.id)
      .eq("status", "available");

    const agg: Record<string, number> = {};
    for (const row of (data as any) ?? []) {
      const parts = Array.isArray(row.parts) ? row.parts[0] : row.parts;
      const pn = (parts as { part_number: string } | null)?.part_number ?? "Unknown";
      agg[pn] = (agg[pn] ?? 0) + (row.quantity || 0);
    }
    setInventory(
      Object.entries(agg)
        .map(([part_number, total_quantity]) => ({ part_number, total_quantity }))
        .sort((a, b) => b.total_quantity - a.total_quantity)
    );
    setInvLoading(false);
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Locations</h1>
        <p className="page-subtitle">Warehouse and site inventory by location</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: "1.5rem" }}>
        {/* Location List */}
        <div className="card" style={{ padding: "0.75rem", height: "fit-content" }}>
          <div style={{ padding: "0.5rem 0.75rem", marginBottom: "0.25rem" }}>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 600 }}>
              Sites
            </div>
          </div>
          {loading
            ? [...Array(4)].map((_, i) => (
                <div key={i} className="skeleton" style={{ height: "52px", marginBottom: "0.5rem", borderRadius: "8px" }} />
              ))
            : locations.length === 0
            ? <div style={{ padding: "1rem", color: "var(--text-muted)", fontSize: "0.85rem" }}>No locations found.</div>
            : locations.map((loc) => (
                <button
                  key={loc.id}
                  onClick={() => selectLocation(loc)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    width: "100%",
                    padding: "0.75rem",
                    borderRadius: "8px",
                    border: "none",
                    background: selected === loc.code ? "var(--accent-glow)" : "transparent",
                    color: selected === loc.code ? "var(--accent)" : "var(--text-secondary)",
                    cursor: "pointer",
                    textAlign: "left",
                    transition: "all 0.15s",
                    borderLeft: selected === loc.code ? "2px solid var(--accent)" : "2px solid transparent",
                  }}
                >
                  <MapPin size={16} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>{loc.code}</div>
                    <div style={{ fontSize: "0.75rem", opacity: 0.7 }}>{loc.name}</div>
                  </div>
                </button>
              ))}
        </div>

        {/* Inventory detail */}
        <div className="card" style={{ overflow: "hidden" }}>
          <div
            style={{
              padding: "1.25rem 1.5rem",
              borderBottom: "1px solid var(--border)",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
            }}
          >
            <Package size={16} color="var(--accent)" />
            <span style={{ fontWeight: 600, fontSize: "0.95rem" }}>
              {selected ? `Stock at ${selected}` : "Select a location"}
            </span>
          </div>

          {!selected ? (
            <div style={{ padding: "4rem", textAlign: "center", color: "var(--text-muted)" }}>
              Click a location on the left to view its stock.
            </div>
          ) : invLoading ? (
            <div style={{ padding: "2rem" }}>
              {[...Array(4)].map((_, i) => (
                <div key={i} className="skeleton" style={{ height: "44px", marginBottom: "0.5rem" }} />
              ))}
            </div>
          ) : inventory.length === 0 ? (
            <div style={{ padding: "4rem", textAlign: "center", color: "var(--text-muted)" }}>
              No available stock at this location.
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Part Number</th>
                  <th>Available Qty</th>
                </tr>
              </thead>
              <tbody>
                {inventory.map((row) => (
                  <tr key={row.part_number}>
                    <td><span className="code-tag">{row.part_number}</span></td>
                    <td>
                      <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>
                        {row.total_quantity.toLocaleString()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
