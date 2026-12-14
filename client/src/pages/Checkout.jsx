import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BRAND, DELIVERY_DAYS } from '@shared/catalog.js';
import { STATES, PIN_STATE, ADDRESS_RULES } from '@shared/india.js';
import { useStore } from '../store.jsx';
import { api, money, deliveryBy, store } from '../lib.js';
import { Field } from '../components/Ui.jsx';
import { CartLines, EmptyCart, FreeShip } from '../components/Layout.jsx';

const LABELS = { name: 'Full name', phone: 'Mobile number', email: 'Email (optional)', address: 'House, street and area', pin: 'Pin code', city: 'City', state: 'State' };

function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = resolve;
    s.onerror = () => reject(new Error('The payment window could not load. Check your connection and try again.'));
    document.body.append(s);
  });
}

export default function Checkout() {
  const { catalog, cart, toast, reload } = useStore();
  const nav = useNavigate();
  const online = catalog.payments.online;
  const [pay, setPay] = useState(online ? 'online' : 'cod');
  const [form, setForm] = useState(() => ({ name: '', phone: '', email: '', address: '', pin: '', city: '', state: '', ...store.get('address', {}) }));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [payNote, setPayNote] = useState('');

  if (!cart.items.length) return <><Head /><div className="wrap" style={{ paddingBottom: 96 }}><EmptyCart /></div></>;

  const t = cart.totals(pay);
  const unavailable = cart.priced.some((x) => x.error);
  const set = (k, v) => {
    const next = { ...form, [k]: v };
    if (k === 'pin' && /^[1-9]\d{5}$/.test(v) && !form.state && PIN_STATE[v.slice(0, 2)]) next.state = PIN_STATE[v.slice(0, 2)];
    setForm(next);
    // re-check what changed and had an error, including a state filled in from the pin code
    const fixed = Object.keys(next).filter((f) => errors[f] && next[f] !== form[f]);
    if (fixed.length) setErrors({ ...errors, ...Object.fromEntries(fixed.map((f) => [f, ADDRESS_RULES[f](next[f])])) });
  };
  const input = (k, props = {}) => (
    <input id={k} name={k} value={form[k]} onChange={(e) => set(k, props.inputMode === 'numeric' ? e.target.value.replace(/\D/g, '') : e.target.value)}
      aria-invalid={Boolean(errors[k])} aria-describedby={`${k}-err`} {...props} />
  );

  const finish = (order) => {
    cart.clear();
    nav(`/order/${order.number}?phone=${order.phone}`, { replace: true });
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    if (busy) return;
    const errs = Object.fromEntries(Object.keys(ADDRESS_RULES).map((k) => [k, ADDRESS_RULES[k](form[k] || '')]));
    setErrors(errs);
    const bad = Object.keys(errs).filter((k) => errs[k]);
    if (bad.length) {
      document.getElementById(bad[0])?.focus();
      return toast(`Check ${bad.length === 1 ? 'one field' : `${bad.length} fields`} before placing the order`);
    }
    if (unavailable) return toast('Remove the items that are no longer available first.');
    const address = Object.fromEntries(Object.keys(LABELS).map((k) => [k, form[k].trim()]));
    store.set('address', address);
    setBusy(true);
    setPayNote('');
    try {
      const order = await api('/orders', { method: 'POST', body: { lines: cart.items.map((x) => x.line), pay, address, expectedTotal: t.total } });
      if (pay === 'cod') return finish(order);
      if (order.simulate) {
        // development without Razorpay keys
        if (!window.confirm(`Test mode: Razorpay keys are not set, so no money moves.\n\nMark ${money(order.total)} for ${order.number} as paid?`)) {
          return setPayNote(`Payment not completed. Order ${order.number} is waiting for payment; place the order again to pay.`);
        }
        await api(`/orders/${order.number}/simulate-payment`, { method: 'POST' });
        return finish(order);
      }
      await loadRazorpay();
      await new Promise((resolve, reject) => {
        const rz = new window.Razorpay({
          key: order.razorpay.key, order_id: order.razorpay.orderId, amount: order.razorpay.amount, currency: 'INR',
          name: BRAND.name, description: `Order ${order.number}`, prefill: order.razorpay.prefill, theme: { color: '#5B4BF5' },
          handler: (res) => api(`/orders/${order.number}/pay`, { method: 'POST', body: res }).then(resolve, reject),
          modal: { ondismiss: () => reject(new Error(`Payment not completed. Your cart is still here: place the order again to pay.`)) },
        });
        rz.on('payment.failed', (r) => setPayNote(r.error?.description || 'The payment failed. Try again or choose cash on delivery.'));
        rz.open();
      });
      finish(order);
    } catch (err) {
      if (err.status === 409) reload();
      if (err.body?.fields) setErrors(Object.fromEntries(err.body.fields.map((k) => [k, ADDRESS_RULES[k](form[k] || '') || 'Check this.'])));
      setPayNote(err.message);
    } finally {
      setBusy(false);
    }
  };

  const glue = catalog.prices.addons['glue-100'][0];
  return (
    <>
      <Head />
      <div className="wrap">
        <div className="checkout">
          <div style={{ display: 'grid', gap: 24, minWidth: 0 }}>
            <section className="panel" aria-labelledby="items-title">
              <h2 id="items-title">Items ({cart.count})</h2>
              <FreeShip sub={t.subtotal} />
              <CartLines />
              <p className="fine">Need glue dots? Add <button type="button" className="link-btn" onClick={() => { cart.add({ kind: 'addon', id: 'glue-100', qty: 1 }, { open: false }); toast('Glue dots added'); }}>100 glue dots for {money(glue)}</button></p>
            </section>
            <form className="panel" id="checkout-form" noValidate onSubmit={placeOrder} aria-labelledby="ship-title">
              <h2 id="ship-title">Delivery details</h2>
              <div className="form-grid">
                <Field id="name" label={LABELS.name} error={errors.name} full>{input('name', { autoComplete: 'name', required: true })}</Field>
                <Field id="phone" label={LABELS.phone} error={errors.phone} prefix="+91" hint="For delivery updates and to track your order.">
                  {input('phone', { type: 'tel', autoComplete: 'tel-national', inputMode: 'numeric', maxLength: 10, required: true })}
                </Field>
                <Field id="email" label={LABELS.email} error={errors.email}>{input('email', { type: 'email', autoComplete: 'email' })}</Field>
                <Field id="address" label={LABELS.address} error={errors.address} full>{input('address', { autoComplete: 'street-address', required: true })}</Field>
                <Field id="pin" label={LABELS.pin} error={errors.pin}>{input('pin', { autoComplete: 'postal-code', inputMode: 'numeric', maxLength: 6, required: true })}</Field>
                <Field id="city" label={LABELS.city} error={errors.city}>{input('city', { autoComplete: 'address-level2', required: true })}</Field>
                <Field id="state" label={LABELS.state} error={errors.state} full>
                  <select id="state" name="state" value={form.state} onChange={(e) => set('state', e.target.value)} autoComplete="address-level1" aria-invalid={Boolean(errors.state)} aria-describedby="state-err">
                    <option value="">Choose your state</option>
                    {STATES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </Field>
              </div>
              <h2 id="pay-title">Payment</h2>
              <div className="pay" role="radiogroup" aria-labelledby="pay-title">
                {online && (
                  <label><input type="radio" name="pay" value="online" checked={pay === 'online'} onChange={() => setPay('online')} />
                    <span>Pay online<small>UPI, debit and credit cards, net banking and wallets</small></span><span className="tag">{catalog.prices.shipping.prepaidOff}% off</span></label>
                )}
                <label><input type="radio" name="pay" value="cod" checked={pay === 'cod'} onChange={() => setPay('cod')} />
                  <span>Cash on delivery<small>Pay when it arrives. Takes 7 to 10 days.</small></span><span className="fine">+{money(catalog.prices.shipping.codFee)}</span></label>
              </div>
            </form>
          </div>
          <aside className="panel order-sum" aria-labelledby="sum-title">
            <h2 id="sum-title">Order summary</h2>
            <dl className="kv">
              <dt>Listed price</dt><dd><s style={{ fontWeight: 400, color: 'var(--slate)' }}>{money(t.mrp)}</s></dd>
              <dt>Your price</dt><dd>{money(t.subtotal)}</dd>
              {t.discount > 0 && <><dt>Paying online, {catalog.prices.shipping.prepaidOff}% off</dt><dd style={{ color: 'var(--ok)' }}>− {money(t.discount)}</dd></>}
              <dt>Delivery</dt><dd>{t.shipping ? money(t.shipping) : 'Free'}</dd>
              {t.codFee > 0 && <><dt>Cash on delivery fee</dt><dd>{money(t.codFee)}</dd></>}
              <dt>Arrives by</dt><dd>{deliveryBy(DELIVERY_DAYS[pay])}</dd>
            </dl>
            <div className="total"><span>To pay</span><span>{money(t.total)}</span></div>
            <button type="submit" form="checkout-form" className="btn btn-violet btn-block" disabled={busy || unavailable}>
              {busy ? 'Placing your order…' : pay === 'cod' ? `Place order, pay ${money(t.total)} on delivery` : `Pay ${money(t.total)}`}
            </button>
            {payNote && <p className="notice" role="alert">{payNote}</p>}
            {catalog.payments.simulated && pay === 'online' && <p className="fine">Test mode: Razorpay keys are not set, so online payment is simulated.</p>}
            <p className="fine">By placing the order you agree to our <Link to="/help#policies">delivery and replacement rules</Link>.</p>
          </aside>
        </div>
      </div>
    </>
  );
}

function Head() {
  return (
    <div className="wrap page-head">
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><span>Cart</span></nav>
      <h1>Cart and checkout</h1>
    </div>
  );
}
