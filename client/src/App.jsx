import { useEffect, useState } from 'react';
import { api } from './api';

const money = (n) => `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);
  const [prices, setPrices] = useState([]);
  const [portfolio, setPortfolio] = useState(null);
  const [orders, setOrders] = useState([]);
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [deposit, setDeposit] = useState('100.00');
  const [trade, setTrade] = useState({ symbol: 'BTCUSDT', side: 'BUY', qty: '0.001' });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const [me, p, o, m] = await Promise.all([
      api('/api/auth/me', { token }),
      api('/api/portfolio', { token }),
      api('/api/trades', { token }),
      api('/api/market/prices')
    ]);
    setUser(me.user); setPortfolio(p); setOrders(o.orders); setPrices(m.prices);
  }

  useEffect(() => {
    api('/api/market/prices').then((d) => setPrices(d.prices)).catch(() => {});
    const timer = setInterval(() => api('/api/market/prices').then((d) => setPrices(d.prices)).catch(() => {}), 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!token) return;
    refresh().catch((e) => { setMessage(e.message); setToken(''); localStorage.removeItem('token'); });
  }, [token]);

  async function authenticate(e) {
    e.preventDefault(); setBusy(true); setMessage('');
    try {
      const result = await api(`/api/auth/${mode}`, { method: 'POST', body: JSON.stringify(form) });
      localStorage.setItem('token', result.token); setToken(result.token); setMessage('Welcome to TradeLab.');
    } catch (e) { setMessage(e.message); } finally { setBusy(false); }
  }

  async function doDeposit(e) {
    e.preventDefault(); setBusy(true);
    try {
      await api('/api/wallet/deposit', { token, method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() }, body: JSON.stringify({ amountUsd: deposit }) });
      setMessage('Simulated funds added to your wallet.'); await refresh();
    } catch (e) { setMessage(e.message); } finally { setBusy(false); }
  }

  async function doTrade(e) {
    e.preventDefault(); setBusy(true);
    try {
      await api('/api/trades', { token, method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() }, body: JSON.stringify(trade) });
      setMessage(`${trade.side} order filled at the server's latest price.`); await refresh();
    } catch (e) { setMessage(e.message); } finally { setBusy(false); }
  }

  function logout() {
    localStorage.removeItem('token'); setToken(''); setUser(null); setPortfolio(null); setOrders([]);
  }

  if (!token) return <main className="auth-shell">
    <section className="auth-card">
      <div className="brand-mark">TL</div><p className="eyebrow">PAPER TRADING SIMULATOR</p>
      <h1>TradeLab</h1><p className="muted">Practice with live market prices and simulated money.</p>
      <div className="tabs"><button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Login</button><button className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Create account</button></div>
      <form onSubmit={authenticate} className="stack">
        {mode === 'register' && <input placeholder="Full name" value={form.name} onChange={e => setForm({...form, name:e.target.value})} required />}
        <input type="email" placeholder="Email address" value={form.email} onChange={e => setForm({...form, email:e.target.value})} required />
        <input type="password" placeholder="Password (8+ characters)" value={form.password} onChange={e => setForm({...form, password:e.target.value})} required minLength="8" />
        <button className="primary" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Login' : 'Create account'}</button>
      </form>
      {message && <p className="notice">{message}</p>}
    </section>
  </main>;

  return <div className="app-shell">
    <header className="topbar"><div className="brand"><span className="brand-mark small">TL</span><span>TradeLab</span></div><div className="top-actions"><span className="user-label">{user?.name || 'Trader'}</span><button className="ghost" onClick={logout}>Log out</button></div></header>
    <main className="content">
      <div className="hero"><div><p className="eyebrow">YOUR PRACTICE TERMINAL</p><h1>Market overview</h1><p className="muted">Real public prices. Simulated trades. Learn without risking real funds.</p></div><span className="live-pill">● LIVE MARKET</span></div>
      <div className="stats-grid">
        <article className="stat"><span>Available cash</span><strong>{money(portfolio?.cashUsd)}</strong></article>
        <article className="stat"><span>Portfolio value</span><strong>{money(portfolio?.totalValueUsd)}</strong></article>
        <article className="stat"><span>Deposited (simulated)</span><strong>{money(portfolio?.depositedUsd)}</strong></article>
      </div>
      <section className="panel"><div className="panel-heading"><div><p className="eyebrow">MARKET DATA</p><h2>Crypto prices</h2></div><span className="muted">USD · Binance public data</span></div>
        <div className="price-grid">{['BTCUSDT','ETHUSDT','SOLUSDT'].map(symbol => { const p=prices.find(x=>x.symbol===symbol); return <div className="price-card" key={symbol}><span>{symbol.replace('USDT','')}</span><strong>{p ? money(p.priceUsd) : 'Loading…'}</strong><small>{p ? `Updated ${new Date(p.updatedAt).toLocaleTimeString()}` : 'Price unavailable'}</small></div>; })}</div>
      </section>
      <div className="two-col">
        <section className="panel"><p className="eyebrow">WALLET</p><h2>Add practice funds</h2><form className="inline-form" onSubmit={doDeposit}><div><label>Amount (USD)</label><input value={deposit} onChange={e=>setDeposit(e.target.value)} /></div><button className="primary" disabled={busy}>Deposit</button></form><p className="fine">Demo funds only. No real payment is processed.</p></section>
        <section className="panel"><p className="eyebrow">TRADE</p><h2>Place an order</h2><form className="stack" onSubmit={doTrade}><div className="form-row"><select value={trade.symbol} onChange={e=>setTrade({...trade,symbol:e.target.value})}><option>BTCUSDT</option><option>ETHUSDT</option><option>SOLUSDT</option></select><select value={trade.side} onChange={e=>setTrade({...trade,side:e.target.value})}><option>BUY</option><option>SELL</option></select></div><input value={trade.qty} onChange={e=>setTrade({...trade,qty:e.target.value})} placeholder="Quantity (e.g. 0.001)" /><button className="primary" disabled={busy}>Place {trade.side} order</button></form><p className="fine">Price is selected by the server, not the browser.</p></section>
      </div>
      <div className="two-col">
        <section className="panel"><p className="eyebrow">HOLDINGS</p><h2>Your positions</h2>{portfolio?.positions?.length ? portfolio.positions.map(p=><div className="list-row" key={p.asset}><b>{p.asset}</b><span>{p.quantity.toFixed(8)}</span><strong>{p.valueUsd == null ? '—' : money(p.valueUsd)}</strong></div>) : <p className="muted">No holdings yet. Place your first practice trade.</p>}</section>
        <section className="panel"><p className="eyebrow">ACTIVITY</p><h2>Recent orders</h2>{orders.length ? orders.slice(0,6).map(o=><div className="list-row" key={o._id}><b className={o.side === 'BUY' ? 'buy' : 'sell'}>{o.side}</b><span>{o.symbol.replace('USDT','')} · {(o.qtyUnits/1e8).toFixed(6)}</span><strong>{money(o.totalCents/100)}</strong></div>) : <p className="muted">No orders yet.</p>}</section>
      </div>
      {message && <div className="toast">{message}<button onClick={()=>setMessage('')}>×</button></div>}
      <footer>TradeLab is a simulation, not financial advice. Prices can be delayed or unavailable.</footer>
    </main>
  </div>;
}
