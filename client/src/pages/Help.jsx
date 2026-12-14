import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BRAND } from '@shared/catalog.js';
import { PHONE } from '@shared/india.js';
import { useStore } from '../store.jsx';
import { api, money, fmtDate, readPhoto, uploadPhoto, store } from '../lib.js';
import { Field, Radios } from '../components/Ui.jsx';
import { Faq } from './Home.jsx';

const NUMBER = new RegExp(`^${BRAND.orderPrefix}\\d{6}$`);
const numberError = (v) => (NUMBER.test(v) ? '' : `Order numbers look like ${BRAND.orderPrefix}123456.`);
const phoneError = (v) => (PHONE.test(v) ? '' : 'Enter the 10-digit mobile number used on the order.');

const STEPS = [['placed', 'Order placed'], ['printing', 'Printing'], ['shipped', 'Shipped'], ['delivered', 'Delivered']];

export function Timeline({ order }) {
  if (order.status === 'cancelled') return <p className="notice">This order was cancelled{order.paid ? '. A paid amount is refunded to your account within 5 working days.' : '.'}</p>;
  if (order.status === 'pending_payment') return <p className="notice">This order is waiting for payment. If money left your account, it is confirmed within a few minutes; otherwise place the order again.</p>;
  const at = STEPS.findIndex(([s]) => s === order.status);
  const when = (s) => order.events.findLast((e) => e.status === s);
  return (
    <ol className="timeline">
      {STEPS.map(([s, label], i) => {
        const ev = when(s);
        const cls = i < at ? 'is-done' : i === at ? 'is-done is-now' : '';
        return (
          <li className={cls} key={s}>
            <b>{label}</b>
            <span>
              {ev ? fmtDate(ev.at, false) : s === 'delivered' ? `Expected by ${fmtDate(order.expectedBy, false)}` : 'Coming up'}
              {s === 'shipped' && ev && order.awb ? `, ${order.courier || 'courier'} tracking number ${order.awb}` : ''}
              {i === at ? ', latest update' : ''}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Track() {
  const [params] = useSearchParams();
  const last = store.get('lastOrder', null);
  const [no, setNo] = useState(params.get('order') || last?.number || '');
  const [phone, setPhone] = useState(params.get('phone') || last?.phone || '');
  const [errors, setErrors] = useState({});
  const [order, setOrder] = useState(null);
  const [msg, setMsg] = useState('');

  const track = async (e) => {
    e?.preventDefault();
    const n = no.trim().toUpperCase();
    const errs = { no: numberError(n), phone: phoneError(phone.trim()) };
    setErrors(errs);
    if (errs.no || errs.phone) return;
    setMsg('');
    try {
      setOrder(await api(`/orders/${n}?phone=${phone.trim()}`));
    } catch (err) {
      setOrder(null);
      setMsg(err.message);
    }
  };
  useEffect(() => {
    if (params.get('order') && params.get('phone')) track();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="panel" id="track" aria-labelledby="track-title">
      <h2 id="track-title">Track your order</h2>
      <form noValidate className="form-grid" onSubmit={track}>
        <Field id="t-order" label="Order number" error={errors.no}>
          <input id="t-order" placeholder={`${BRAND.orderPrefix}123456`} autoComplete="off" value={no} onChange={(e) => setNo(e.target.value)} aria-invalid={Boolean(errors.no)} aria-describedby="t-order-err" />
        </Field>
        <Field id="t-phone" label="Mobile number on the order" error={errors.phone} prefix="+91">
          <input id="t-phone" type="tel" inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} aria-invalid={Boolean(errors.phone)} aria-describedby="t-phone-err" />
        </Field>
        <button type="submit" className="btn btn-dark full">Track order</button>
      </form>
      <div aria-live="polite">
        {msg && <p className="notice">{msg}</p>}
        {order && (
          <>
            <p style={{ margin: '18px 0' }}><b>{order.number}</b>: {order.lines.length} item{order.lines.length === 1 ? '' : 's'}, {money(order.total)}, to {order.city}. {order.statusLabel}.</p>
            <Timeline order={order} />
          </>
        )}
      </div>
    </section>
  );
}

const REASONS = [
  ['damaged', 'Damaged', 'Torn, creased or wet'],
  ['missing', 'Missing item', 'Something is not in the box'],
  ['wrong', 'Wrong poster', 'Not what I ordered'],
  ['quality', 'Print quality', 'Colours, blur or cut'],
  ['late', 'Not delivered', 'Still waiting for it'],
  ['address', 'Change address', 'Before it ships'],
  ['cancel', 'Cancel order', 'Stop my order'],
  ['other', 'Something else', 'Any other question'],
];

function Report() {
  const last = store.get('lastOrder', null);
  const empty = { reason: '', no: last?.number || '', phone: last?.phone || '', message: '' };
  const [f, setF] = useState(empty);
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const set = (k, v) => setF({ ...f, [k]: v });

  const send = async (e) => {
    e.preventDefault();
    const errs = {
      reason: f.reason ? '' : 'Choose what went wrong.',
      no: numberError(f.no.trim().toUpperCase()),
      phone: phoneError(f.phone.trim()),
      message: f.message.trim().length >= 10 ? '' : 'Tell us a little more, at least a sentence.',
    };
    setErrors(errs);
    const bad = Object.keys(errs).find((k) => errs[k]);
    if (bad) return document.querySelector(bad === 'reason' ? '.reason-grid [role="radio"]' : `#h-${bad}`)?.focus();
    setBusy(true);
    try {
      const photoIds = [];
      for (const file of files.slice(0, 5)) {
        await readPhoto(file).then((ph) => URL.revokeObjectURL(ph.src));
        photoIds.push((await uploadPhoto(file)).id);
      }
      const r = await api('/support', { method: 'POST', body: { orderNumber: f.no.trim().toUpperCase(), phone: f.phone.trim(), reason: f.reason, message: f.message, photoIds } });
      setDone({ ref: r.ref, reason: REASONS.find((x) => x[0] === f.reason)[1], no: f.no.trim().toUpperCase(), photos: photoIds.length });
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel" id="help" aria-labelledby="help-title">
      <h2 id="help-title">Report a problem</h2>
      {done ? (
        <div>
          <div className="notice is-ok" style={{ display: 'grid', gap: 6 }}>
            <b>Request {done.ref} sent</b>
            <span>We have your request about “{done.reason}” for {done.no}{done.photos ? ` with ${done.photos} photo${done.photos === 1 ? '' : 's'}` : ''}. A reply comes within 24 hours, Monday to Saturday.</span>
          </div>
          <button type="button" className="btn btn-line btn-sm" style={{ marginTop: 14 }} onClick={() => { setDone(null); setF(empty); setFiles([]); }}>Send another request</button>
        </div>
      ) : (
        <form noValidate style={{ display: 'grid', gap: 18 }} onSubmit={send}>
          <div className="opt">
            <p className="label" id="reason-label">What went wrong?</p>
            <Radios className="reason-grid" aria-labelledby="reason-label" value={f.reason} onChange={(v) => { set('reason', v); setErrors({ ...errors, reason: '' }); }} itemClass="reason"
              items={REASONS.map(([k, t, s]) => ({ value: k, label: `${t}: ${s}`, content: <><b>{t}</b><span>{s}</span></> }))} />
            <span className="error" style={{ fontSize: 13, color: 'var(--err)' }}>{errors.reason}</span>
          </div>
          <div className="form-grid">
            <Field id="h-no" label="Order number" error={errors.no}>
              <input id="h-no" placeholder={`${BRAND.orderPrefix}123456`} value={f.no} onChange={(e) => set('no', e.target.value)} aria-invalid={Boolean(errors.no)} aria-describedby="h-no-err" />
            </Field>
            <Field id="h-phone" label="Mobile number" error={errors.phone} prefix="+91">
              <input id="h-phone" type="tel" inputMode="numeric" maxLength={10} value={f.phone} onChange={(e) => set('phone', e.target.value.replace(/\D/g, ''))} aria-invalid={Boolean(errors.phone)} aria-describedby="h-phone-err" />
            </Field>
            <Field id="h-message" label="Tell us more" error={errors.message} full hint="For damage, attach photos here and keep the unboxing video ready; we ask for it in the reply.">
              <textarea id="h-message" value={f.message} onChange={(e) => set('message', e.target.value)} aria-invalid={Boolean(errors.message)} aria-describedby="h-message-hint h-message-err" />
            </Field>
            <Field id="h-photos" label="Photos (optional, up to 5)" full>
              <input id="h-photos" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => setFiles([...e.target.files])} />
            </Field>
          </div>
          {errors.form && <p className="notice" role="alert">{errors.form}</p>}
          <button type="submit" className="btn btn-violet" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</button>
        </form>
      )}
    </section>
  );
}

export default function Help() {
  const { catalog } = useStore();
  const s = catalog.prices.shipping;
  return (
    <>
      <div className="wrap page-head">
        <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><span>Help</span></nav>
        <h1>Track an order or get help</h1>
        <p>A person from our team reads every request and replies within 24 hours, Monday to Saturday.</p>
      </div>
      <div className="wrap support"><Track /><Report /></div>
      <section className="band-tight" id="policies" aria-labelledby="pol-title">
        <div className="wrap">
          <div className="sec-head"><div><h2 id="pol-title">Delivery, replacements and cancellations</h2></div></div>
          <div className="policy">
            <article><h3>Delivery</h3><ul><li>Printed and packed within 48 hours</li><li>Prepaid: 3 to 6 working days, free above {money(s.freeAbove)}</li><li>Cash on delivery: 7 to 10 working days, {money(s.codFee)} fee</li><li>Track it here with your order number and mobile</li></ul></article>
            <article><h3>Replacements</h3><ul><li>Damaged, wrong or missing items are replaced free</li><li>Tell us within 48 hours of delivery</li><li>An unboxing video from the sealed parcel is needed</li><li>No returns for a change of mind, since every print is made for you</li></ul></article>
            <article><h3>Cancellations</h3><ul><li>Cancel any time before your order is printed</li><li>Orders with your photos start printing right away and cannot be cancelled</li><li>Refunds reach your account within 5 working days</li></ul></article>
          </div>
        </div>
      </section>
      <section className="band" id="faq" aria-labelledby="faq-title">
        <div className="wrap">
          <div className="sec-head" style={{ justifyContent: 'center', textAlign: 'center' }}><h2 id="faq-title">Questions</h2></div>
          <Faq />
        </div>
      </section>
    </>
  );
}
