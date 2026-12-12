import { useEffect, useState } from 'react';
import { api, fmtDate, money } from '../api.js';

const emptyMed = { name: '', company: '', category: '', price: '', reorderLevel: 10 };
const emptyBatch = { batchNo: '', expiryDate: '', quantity: '', purchasePrice: '', supplier: '' };
const stockOf = (m) => m.batches.filter((b) => new Date(b.expiryDate) >= new Date()).reduce((s, b) => s + b.quantity, 0);

function BatchForm({ medId, onDone }) {
  const [f, setF] = useState(emptyBatch);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post(`/medicines/${medId}/batches`, f);
      setF(emptyBatch);
      onDone();
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <form className="row" onSubmit={submit}>
      <input placeholder="Batch no." value={f.batchNo} onChange={set('batchNo')} required />
      <input type="date" value={f.expiryDate} onChange={set('expiryDate')} required />
      <input type="number" min="1" placeholder="Qty" value={f.quantity} onChange={set('quantity')} required />
      <input type="number" min="0" step="0.01" placeholder="Cost price" value={f.purchasePrice} onChange={set('purchasePrice')} />
      <input placeholder="Supplier" value={f.supplier} onChange={set('supplier')} />
      <button className="btn small">Add batch</button>
      {error && <p className="error full">{error}</p>}
    </form>
  );
}

export default function Inventory() {
  const [meds, setMeds] = useState([]);
  const [q, setQ] = useState('');
  const [form, setForm] = useState(emptyMed);
  const [open, setOpen] = useState(null);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const load = () => api.get(`/medicines?q=${encodeURIComponent(q)}`).then(setMeds).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [q]);

  const add = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) {
      setError('Enter a medicine name before adding it.');
      return;
    }
    try {
      await api.post('/medicines', form);
      setForm(emptyMed);
      load();
    } catch (err) {
      setError(err.message);
    }
  };
  const remove = async (id) => {
    if (!window.confirm('Delete this medicine and all its batches?')) return;
    await api.del(`/medicines/${id}`).catch((e) => setError(e.message));
    load();
  };
  const removeBatch = async (id, batchId) => {
    await api.del(`/medicines/${id}/batches/${batchId}`).catch((e) => setError(e.message));
    load();
  };

  return (
    <>
      <h2 className="title">Inventory</h2>
      <form className="panel row" onSubmit={add}>
        <input placeholder="Medicine name" value={form.name} onChange={set('name')} required aria-label="Medicine name" />
        <input placeholder="Company" value={form.company} onChange={set('company')} />
        <input placeholder="Category" value={form.category} onChange={set('category')} />
        <input type="number" min="0" step="0.01" placeholder="Selling price" value={form.price} onChange={set('price')} required />
        <input type="number" min="0" step="1" placeholder="Reorder level" value={form.reorderLevel} onChange={set('reorderLevel')} />
        <button className="btn small">Add medicine</button>
      </form>
      {error && <p className="error">{error}</p>}
      <input className="search" placeholder="Search medicines" value={q} onChange={(e) => setQ(e.target.value)} />
      {meds.length === 0 && <p className="muted">No medicines yet. Add your first one above.</p>}
      {meds.map((m) => {
        const stock = stockOf(m);
        const low = stock <= m.reorderLevel;
        return (
          <section className="panel" key={m._id}>
            <div className="med-head" onClick={() => setOpen(open === m._id ? null : m._id)}>
              <div><b>{m.name}</b><span className="muted"> {m.company} {m.category && `· ${m.category}`}</span></div>
              <div className="right">
                <span className={`tag ${low ? 'warn' : 'ok'}`}>{stock} in stock{low && ', reorder'}</span>
                <span>{money(m.price)}</span>
              </div>
            </div>
            {open === m._id && (
              <div className="body">
                <table>
                  <thead><tr><th>Batch</th><th>Expiry</th><th>Qty</th><th>Cost</th><th>Supplier</th><th></th></tr></thead>
                  <tbody>
                    {m.batches.length === 0 && <tr><td colSpan="6" className="muted">No batches yet.</td></tr>}
                    {[...m.batches].sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate)).map((b) => {
                      const expired = new Date(b.expiryDate) < new Date();
                      return (
                        <tr key={b._id}>
                          <td>{b.batchNo}</td>
                          <td>{fmtDate(b.expiryDate)} {expired && <span className="tag bad">expired</span>}</td>
                          <td>{b.quantity}</td><td>{money(b.purchasePrice)}</td><td>{b.supplier || '-'}</td>
                          <td><button className="link" onClick={() => removeBatch(m._id, b._id)}>Remove</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <BatchForm medId={m._id} onDone={load} />
                <button className="link danger" onClick={() => remove(m._id)}>Delete medicine</button>
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}
