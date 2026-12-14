import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, money, fmtDate, store } from '../lib.js';
import { Icon } from '../components/Ui.jsx';
import { Timeline } from './Help.jsx';
import NotFound from './NotFound.jsx';

export default function OrderDone() {
  const { number } = useParams();
  const phone = useSearchParams()[0].get('phone') || '';
  const [order, setOrder] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    api(`/orders/${number}?phone=${phone}`).then((o) => {
      setOrder(o);
      store.set('lastOrder', { number: o.number, phone });
    }, (e) => setErr(e.message));
  }, [number, phone]);

  if (err) return <NotFound title="We could not open this order" text={err} />;
  if (!order) return <div className="loading" role="status">Loading your order…</div>;
  const items = order.lines.reduce((t, l) => t + l.qty, 0);
  return (
    <div className="wrap">
      <div className="done" style={{ paddingTop: 56 }}>
        <div className="done-mark"><Icon name="check" /></div>
        <h1 tabIndex={-1} ref={(h) => h?.focus()}>Order placed</h1>
        <p className="order-no">{order.number}</p>
        <p>
          {items} item{items === 1 ? '' : 's'}, {money(order.total)} {order.payMethod === 'cod' ? 'to pay on delivery' : order.paid ? 'paid' : 'waiting for payment'}.
          {' '}It should reach {order.city} by <b>{fmtDate(order.expectedBy)}</b>.
        </p>
        <p className="fine">Keep the order number. With it and your mobile number you can track the order or ask for help on our Help page.</p>
        <div style={{ textAlign: 'left', width: 'min(100%, 460px)', margin: '8px auto 0' }}><Timeline order={order} /></div>
        <div className="hero-cta" style={{ justifyContent: 'center', marginTop: 8 }}>
          <Link className="btn btn-dark" to={`/help?order=${order.number}&phone=${phone}`}>Track this order</Link>
          <Link className="btn btn-line" to="/shop">Keep shopping</Link>
        </div>
      </div>
    </div>
  );
}
