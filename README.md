# Zorva: posters, wall packs and frames

An online store for wall posters and photo frames, built for India: single posters, split posters,
ready-made wall packs, a build-your-own-wall tool, framed posters, and frames, posters and retro prints
made from the customer's own photos. Cash on delivery and online payment through Razorpay, order
tracking, help requests, and an admin side for orders, products and prices.

- `client/`: the shop and the admin side, React with Vite
- `server/`: the API, Node.js with Express and PostgreSQL
- `shared/`: code both use: the catalogue (sizes, layouts, default prices), the poster artwork and the pricing

Prices are worked out by `shared/pricing.js` in the browser to show them and again on the server to
charge them, so what a customer sees is what they pay, and a changed cart is refused.

## Run it on your computer

You need Node.js 24 or newer and Docker.

```
cp .env.example .env      # then set ADMIN_EMAIL and ADMIN_PASSWORD (10+ characters)
npm install
npm run db:up             # PostgreSQL in Docker, on port 5442
npm run db:migrate        # create the tables
npm run db:seed           # the starting designs, wall packs, framed posters and the admin account
npm run dev               # shop on http://localhost:5310, API on 4310
```

- Shop: http://localhost:5310
- Admin: http://localhost:5310/admin, with the email and password from `.env`

Without Razorpay keys, "Pay online" is simulated in development (a confirm box marks the order paid).
In production without keys, only cash on delivery is offered.

To show it to someone on the same Wi-Fi: `npm run dev -w client -- --host`, then open
`http://<this computer's IP>:5310` on their phone.

## Checks

```
npm test                  # pricing (every kind of product, tampered carts) and the API end to end
```

The API test needs the database up and seeded. It deletes the orders and uploads it creates.

## Payments (Razorpay)

1. Create an account at razorpay.com and take the test keys from Settings → API keys.
2. Put them in `.env` as `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
3. In Settings → Webhooks, add `https://<your domain>/api/razorpay/webhook` with the events
   `payment.captured` and `order.paid`, and put its secret in `RAZORPAY_WEBHOOK_SECRET`.
   The webhook confirms a payment even if the customer closes the page before returning.
4. Switch to live keys when the account is approved.

Refunds for cancelled paid orders are made from the Razorpay dashboard.

## Put it online

On a server with Node.js and PostgreSQL:

```
npm install
npm run build             # builds the shop into client/dist
NODE_ENV=production npm start
```

The Node server then serves the shop, the API and the uploaded photos on one port. Put nginx (or
Caddy) in front of it for HTTPS:

```
server {
  server_name zorva.example;
  client_max_body_size 21m;               # photo uploads are up to 20 MB
  location / {
    proxy_pass http://127.0.0.1:4310;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }
}
```

Set `NODE_ENV=production`, `PUBLIC_URL=https://<your domain>` and a strong `ADMIN_PASSWORD` in `.env`.
Back up the database and the `server/uploads/` folder: customer photos live there.

## Change things

- **Brand name, email, phone, order number prefix:** `BRAND` in `shared/catalog.js`, plus the
  `<title>` in `client/index.html`.
- **Prices:** Admin → Prices. The defaults are `DEFAULT_PRICES` in `shared/catalog.js`.
- **Products:** Admin → Products. A poster can be drawn in code (a style, colours and words) or be an
  uploaded image of the artwork at print size.
- **Colours and fonts:** the variables at the top of `client/src/style.css`.

## What is not built yet

- Customer accounts and sign-in (orders are tracked with the order number and mobile number)
- Order messages by WhatsApp, SMS or email
- Courier booking (Shiprocket or similar): the admin types the courier and tracking number
- Product reviews, discount codes, GST invoices
- Removing photos that were uploaded but never ordered
