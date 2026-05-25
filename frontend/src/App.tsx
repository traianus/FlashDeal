import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#fb7185";

const ABI = [
  { name: "create", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "description", type: "string" }, { name: "price", type: "uint256" }, { name: "maxBuyers", type: "uint256" }, { name: "durationMinutes", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "buy", type: "function", stateMutability: "payable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "deactivate", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getDeal", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "seller", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "price", type: "uint256" }, { name: "maxBuyers", type: "uint256" }, { name: "bought", type: "uint256" }, { name: "expiresAt", type: "uint256" }, { name: "active", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getActive", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ type: "tuple[]", components: [{ name: "seller", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "price", type: "uint256" }, { name: "maxBuyers", type: "uint256" }, { name: "bought", type: "uint256" }, { name: "expiresAt", type: "uint256" }, { name: "active", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyDeals", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "totalDeals", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

type Deal = { seller: string; title: string; description: string; price: bigint; maxBuyers: bigint; bought: bigint; expiresAt: bigint; active: boolean };

function DealCard({ deal, idx }: { deal: Deal; idx: number }) {
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  const remaining = Number(deal.expiresAt) - Date.now() / 1000;
  const mins = Math.max(0, Math.floor(remaining / 60));
  const secs = Math.max(0, Math.floor(remaining % 60));
  const soldPct = deal.maxBuyers > 0n ? Number(deal.bought * 100n / deal.maxBuyers) : 0;
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontWeight: 700, fontSize: 16 }}>⚡ {deal.title}</span>
        <span style={{ color: ACCENT, fontWeight: 700 }}>{formatEther(deal.price)} ETH</span>
      </div>
      <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 8 }}>{deal.description}</div>
      <div style={{ display: "flex", gap: 16, fontSize: 13, marginBottom: 8 }}>
        <span style={{ color: remaining > 0 ? "#f97316" : "#fb7185", fontWeight: 700 }}>⏱ {remaining > 0 ? `${mins}m ${secs}s` : "Expired"}</span>
        <span style={{ color: "#64748b" }}>{deal.bought.toString()}/{deal.maxBuyers.toString()} claimed</span>
      </div>
      <div style={{ height: 4, background: "#1e2533", borderRadius: 2, overflow: "hidden", marginBottom: 12 }}>
        <div style={{ height: "100%", width: `${soldPct}%`, background: ACCENT }} />
      </div>
      {deal.active && remaining > 0 && deal.bought < deal.maxBuyers && (
        <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "buy", args: [BigInt(idx)], value: deal.price })} disabled={isPending || isLoading}>
          {isPending || isLoading ? "Buying..." : "Grab Deal!"}
        </button>
      )}
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"deals" | "create">("deals");
  const [form, setForm] = useState({ title: "", description: "", price: "0.01", maxBuyers: "50", minutes: "60" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: activeDeals } = useReadContract({ address: ADDR, abi: ABI, functionName: "getActive", args: [20n] });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalDeals" });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>⚡ FlashDeal</div><div style={{ fontSize: 13, color: "#64748b" }}>Time-limited flash deals • {total?.toString() ?? 0} deals</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to buy or create flash deals</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "deals")} onClick={() => setTab("deals")}>Active Deals</button>
            <button style={s.tab(tab === "create")} onClick={() => setTab("create")}>Create Deal</button>
          </div>
          {tab === "deals" && <div>{(activeDeals as Deal[])?.length ? (activeDeals as Deal[]).map((d, i) => <DealCard key={i} deal={d} idx={Number(total ?? 0) - 1 - i} />) : <div style={{ color: "#64748b", padding: 20 }}>No active deals</div>}</div>}
          {tab === "create" && (
            <div style={s.card}>
              <label style={s.label}>Deal Title</label>
              <input style={s.input} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="50% off my consulting services!" />
              <label style={s.label}>Description</label>
              <textarea style={{ ...s.input, minHeight: 70, resize: "vertical" as const }} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="What's included..." />
              <label style={s.label}>Price (ETH)</label>
              <input type="number" style={s.input} value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} step="0.001" />
              <label style={s.label}>Max Buyers</label>
              <input type="number" style={s.input} value={form.maxBuyers} onChange={e => setForm({ ...form, maxBuyers: e.target.value })} />
              <label style={s.label}>Duration (minutes)</label>
              <input type="number" style={s.input} value={form.minutes} onChange={e => setForm({ ...form, minutes: e.target.value })} />
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "create", args: [form.title, form.description, parseEther(form.price || "0"), BigInt(form.maxBuyers || "50"), BigInt(form.minutes || "60")] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Creating..." : "Launch Flash Deal ⚡"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
