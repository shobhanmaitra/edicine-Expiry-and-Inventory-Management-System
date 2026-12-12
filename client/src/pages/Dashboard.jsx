import { useEffect, useState } from 'react';
import { api, fmtDate, money } from '../api.js';

function Table({ title, tone, rows, cols, empty }) {
  return (
    <section className="panel">
      <h2><span className={`dot ${tone}`} />{title} <small>{rows.length}</small></h2>
      {rows.length === 0 ? <p className="muted">{empty}</p> : (
        <div className="scroll">
          <table>
            <thead><tr>{cols.map((c) => <th key={c.h}>{c.h}</th>)}</tr></thead>
            <tbody>{rows.map((r, i) => <tr key={i}>{cols.map((c) => <td key={c.h}>{c.v(r)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [days, setDays] = useState(90);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/dashboard?days=${days}`).then(setData).catch((e) => setError(e.message));
  }, [days]);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;

  return (
    <>
      <header className="head">
        <h2 className="title">Today at your store</h2>
        <label className="inline">Expiry window
          <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={30}>30 days</option><option value={60}>60 days</option><option value={90}>90 days</option>
          </select>
        </label>
      </header>
      <div className="stats">
        <div className="stat"><b>{data.totalMedicines}</b>medicines</div>
        <div className="stat"><b>{money(data.stockValue)}</b>stock value</div>
        <div className="stat bad"><b>{data.expired.length}</b>expired batches</div>
        <div className="stat warn"><b>{data.expiring.length}</b>expiring soon</div>
        <div className="stat warn"><b>{data.lowStock.length}</b>to reorder</div>
      </div>
      <Table title="Expired: remove from shelf" tone="bad" rows={data.expired} empty="No expired stock."
        cols={[{ h: 'Medicine', v: (r) => r.name }, { h: 'Batch', v: (r) => r.batchNo }, { h: 'Expired on', v: (r) => fmtDate(r.expiryDate) }, { h: 'Qty', v: (r) => r.quantity }, { h: 'Supplier', v: (r) => r.supplier || '-' }]} />
      <Table title="Expiring soon: sell or return" tone="warn" rows={data.expiring} empty="Nothing expires in this window."
        cols={[{ h: 'Medicine', v: (r) => r.name }, { h: 'Batch', v: (r) => r.batchNo }, { h: 'Expiry', v: (r) => fmtDate(r.expiryDate) }, { h: 'Days left', v: (r) => r.daysLeft }, { h: 'Qty', v: (r) => r.quantity }, { h: 'Supplier', v: (r) => r.supplier || '-' }]} />
      <Table title="Low stock: reorder" tone="warn" rows={data.lowStock} empty="All medicines are above their reorder level."
        cols={[{ h: 'Medicine', v: (r) => r.name }, { h: 'In stock', v: (r) => r.stock }, { h: 'Reorder level', v: (r) => r.reorderLevel }]} />
    </>
  );
}
