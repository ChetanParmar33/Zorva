import { Link } from 'react-router-dom';

export default function NotFound({ title = 'This page does not exist', text = 'The link may be old, or the page has moved.' }) {
  return (
    <div className="wrap empty nf">
      <div className="nf-sheet" aria-hidden="true" />
      <h1 className="empty-title">{title}</h1>
      <p>{text}</p>
      <Link className="btn btn-dark" to="/shop">Browse all designs</Link>
      <Link className="btn btn-line" to="/">Go to the home page</Link>
    </div>
  );
}
