import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './fonts.css';
import './style.css';
import { StoreProvider } from './store.jsx';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Shop from './pages/Shop.jsx';
import Product from './pages/Product.jsx';
import Build from './pages/Build.jsx';
import Photos from './pages/Photos.jsx';
import Checkout from './pages/Checkout.jsx';
import OrderDone from './pages/OrderDone.jsx';
import Help from './pages/Help.jsx';
import NotFound from './pages/NotFound.jsx';

// the admin side is its own bundle, so shoppers never download it
const Admin = lazy(() => import('./admin/Admin.jsx'));

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/admin/*" element={<Suspense fallback={<div className="loading">Loading…</div>}><Admin /></Suspense>} />
        <Route element={<StoreProvider><Layout /></StoreProvider>}>
          <Route index element={<Home />} />
          <Route path="shop" element={<Shop />} />
          <Route path="p/:id" element={<Product />} />
          <Route path="build" element={<Build />} />
          <Route path="photos" element={<Photos />} />
          <Route path="cart" element={<Checkout />} />
          <Route path="order/:number" element={<OrderDone />} />
          <Route path="help" element={<Help />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
