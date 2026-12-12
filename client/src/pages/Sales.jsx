import { useEffect, useState } from 'react';
import { api, fmtDate, money } from '../api.js';

export default function Sales() {
  const [meds, setMeds] = useState([]);
  const [sales, setSales] = useState([]);
  const [cart, setCart] = useState([]);
  const [pick, setPick] = useState({ medicineId: '', quantity: 1 });
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const load = () => {
    api.get('/medicines').then(setMeds).catch((e) => setError(e.message));
    api.get('/sales').then(setSales).catch((e) => setError(e.message));
  };
  useEffect(load, []);

  const addToCart = (e) => {
    e.preventDefault();
    const med = meds.find((m) => m._id === pick.medicineId);
    if (!med) return;
    setCart([...cart, { medicineId: med._id, name: med.name, price: med.price, quantity: Number(pick.quantity) }]);
    setPick({ medicineId: '', quantity: 1 });
  };
  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  const checkout = async () => {
    setError(''); setDone('');
    try {
      await api.post('/sales', { items: cart.map(({ medicineId, quantity }) => ({ medicineId, quantity })) });
      setCart([]);
      setDone('Sale saved. Stock updated, oldest-expiry batches used first.');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <h2 className="title">Billing</h2>
      <section className="panel">
        <form className="row" onSubmit={addToCart}>
          <select value={pick.medicineId} onChange={(e) => setPick({ ...pick, medicineId: e.target.value })} required>
            <option value="">Select medicine</option>
            {meds.map((m) => <option key={m._id} value={m._id}>{m.name} ({money(m.price)})</option>)}
          </select>
          <input type="number" min="1" value={pick.quantity} onChange={(e) => setPick({ ...pick, quantity: e.target.value })} required />
          <button className="btn small">Add to bill</button>
        </form>
        {cart.length > 0 && (
          <>
            <table>
              <thead><tr><th>Medicine</th><th>Qty</th><th>Amount</th><th></th></tr></thead>
              <tbody>
                {cart.map((i, idx) => (
                  <tr key={idx}><td>{i.name}</td><td>{i.quantity}</td><td>{money(i.price * i.quantity)}</td>
                    <td><button className="link" onClick={() => setCart(cart.filter((_, n) => n !== idx))}>Remove</button></td></tr>
                ))}
              </tbody>
            </table>
            <div className="checkout"><b>Total {money(total)}</b><button className="btn" onClick={checkout}>Complete sale</button></div>
          </>
        )}
        {error && <p className="error">{error}</p>}
        {done && <p className="ok-text">{done}</p>}
      </section>
      <section className="panel">
        <h2>Recent sales</h2>
        {sales.length === 0 ? <p className="muted">No sales recorded yet.</p> : (
          <table>
            <thead><tr><th>Date</th><th>Items</th><th>Total</th></tr></thead>
            <tbody>
              {sales.map((s) => (
                <tr key={s._id}>
                  <td>{fmtDate(s.createdAt)}</td>
                  <td>{s.items.map((i) => `${i.name} × ${i.quantity}`).join(', ')}</td>
                  <td>{money(s.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
