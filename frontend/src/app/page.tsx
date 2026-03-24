"use client";
import { useEffect, useState } from "react";
import { Package, MapPin, ArrowRightLeft, TrendingUp, AlertTriangle } from "lucide-react";
import { supabase } from "@/utils/supabase/client";

interface InventoryRow {
  part_number: string;
  description: string;
  total_quantity: number;
}

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
  sub?: string;
}

function StatCard({ label, value, icon, color, sub }: StatCardProps) {
  return (
    <div className="stat-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div className="label">{label}</div>
          <div
            style={{
              fontSize: "2rem",
              fontWeight: 700,
              letterSpacing: "-0.03em",
              color: "var(--text-primary)",
              marginTop: "0.25rem",
              lineHeight: 1,
            }}
          >
            {value}
          </div>
          {sub && (
            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.5rem" }}>
              {sub}
            </div>
          )}
        </div>
        <div
          style={{
            width: "48px",
            height: "48px",
            borderRadius: "12px",
            background: color,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [inventory, setInventory] = useState<InventoryRow[]>([]);
  const [counts, setCounts] = useState({ parts: 0, locations: 0, transfers: 0, units: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [partsRes, locsRes, transfersRes, unitsRes, luRes] = await Promise.all([
        supabase.from("parts").select("id", { count: "exact", head: true }),
        supabase.from("locations").select("id", { count: "exact", head: true }),
        supabase.from("transfers").select("id", { count: "exact", head: true }),
        supabase.from("logistic_units").select("id", { count: "exact", head: true }),
        supabase
          .from("logistic_units")
          .select("quantity, parts(part_number, description)")
          .eq("status", "available"),
      ]);

      setCounts({
        parts: partsRes.count ?? 0,
        locations: locsRes.count ?? 0,
        transfers: transfersRes.count ?? 0,
        units: unitsRes.count ?? 0,
      });

      // Aggregate inventory by part
      const agg: Record<string, InventoryRow> = {};
      for (const row of luRes.data ?? []) {
        const part = (row.parts as unknown as { part_number: string; description: string }[])?.[0];
        if (!part) continue;
        const key = part.part_number;
        if (!agg[key]) agg[key] = { part_number: part.part_number, description: part.description, total_quantity: 0 };
        agg[key].total_quantity += row.quantity;
      }
      setInventory(Object.values(agg).sort((a, b) => b.total_quantity - a.total_quantity));
      setLoading(false);
    }
    load();
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Inventory Dashboard</h1>
        <p className="page-subtitle">Real-time overview of stock, movements, and locations</p>
      </div>

      {/* Stats */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "1rem",
          marginBottom: "2rem",
        }}
      >
        <StatCard
          label="Total Parts"
          value={loading ? "—" : counts.parts}
          icon={<Package size={22} color="#3b82f6" />}
          color="rgba(59,130,246,0.12)"
          sub="Unique SKUs"
        />
        <StatCard
          label="Locations"
          value={loading ? "—" : counts.locations}
          icon={<MapPin size={22} color="#6366f1" />}
          color="rgba(99,102,241,0.12)"
          sub="Active warehouses"
        />
        <StatCard
          label="Transfers"
          value={loading ? "—" : counts.transfers}
          icon={<ArrowRightLeft size={22} color="#f59e0b" />}
          color="rgba(245,158,11,0.12)"
          sub="Total movements"
        />
        <StatCard
          label="Logistic Units"
          value={loading ? "—" : counts.units}
          icon={<TrendingUp size={22} color="#10b981" />}
          color="rgba(16,185,129,0.12)"
          sub="Tracked packages"
        />
      </div>

      {/* Inventory Table */}
      <div className="card" style={{ overflow: "hidden" }}>
        <div
          style={{
            padding: "1.25rem 1.5rem",
            borderBottom: "1px solid var(--border)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <div style={{ fontWeight: 600, fontSize: "0.95rem", color: "var(--text-primary)" }}>
              Available Stock
            </div>
            <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.1rem" }}>
              Aggregated by part number
            </div>
          </div>
          <AlertTriangle size={16} color="var(--text-muted)" />
        </div>

        {loading ? (
          <div style={{ padding: "2rem" }}>
            {[...Array(5)].map((_, i) => (
              <div key={i} className="skeleton" style={{ height: "44px", marginBottom: "0.5rem" }} />
            ))}
          </div>
        ) : inventory.length === 0 ? (
          <div
            style={{
              padding: "4rem",
              textAlign: "center",
              color: "var(--text-muted)",
              fontSize: "0.875rem",
            }}
          >
            No inventory data found. Add parts and logistic units to get started.
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Part Number</th>
                  <th>Description</th>
                  <th>Available Qty</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {inventory.map((row) => (
                  <tr key={row.part_number}>
                    <td>
                      <span className="code-tag">{row.part_number}</span>
                    </td>
                    <td>{row.description || "—"}</td>
                    <td>
                      <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>
                        {row.total_quantity.toLocaleString()}
                      </span>
                    </td>
                    <td>
                      {row.total_quantity > 0 ? (
                        <span className="badge badge-success">In Stock</span>
                      ) : (
                        <span className="badge badge-danger">Out of Stock</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
