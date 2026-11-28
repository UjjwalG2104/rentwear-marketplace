# RentWear

React frontend and Express/Mongoose API for a clothing rental marketplace.

## Local setup

Use Node.js 22 or newer and a running MongoDB instance.

```sh
npm run install-deps
```

Create `backend/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/clothes-rental
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_URL=http://localhost:3000
```

Create `frontend/.env`:

```env
REACT_APP_API_URL=http://localhost:5000
```

The frontend API URL is the backend origin, without `/api`. Run these in separate terminals from the repository root:

```sh
npm run server
npm run client
```

On Windows PowerShell with script execution disabled, use `npm.cmd` instead of `npm`.

## Checks and builds

```sh
npm test
npm --prefix frontend test -- --watchAll=false --runInBand
npm run build
```

`npm test` runs isolated backend regression tests with mocked database calls. These do not replace MongoDB integration tests. `npm run build` writes `frontend/build`. `npm start` starts the API only; serve the frontend separately with an SPA fallback to `index.html`.

## Database utilities

From `backend`, `npm run setup-db` creates indexes without deleting collections. `npm run setup-admin` reads `ADMIN_EMAIL` and `ADMIN_PASSWORD` from the environment. Do not commit credentials.

## Implemented flows and limits

- Registration, login, profiles, listing creation, local image uploads, search, and wishlists.
- Rental request, owner confirmation, handover, renter return, owner inspection, and recorded deposit deductions.
- Reviews, notifications, and administrative reporting.
- Checkout currently supports cash on delivery. Online payment methods are disabled until a real payment gateway and server-side verification are implemented. Deposit refund records do not transfer money.
- Rental requests remain pending until the owner confirms. Confirmation checks existing bookings and atomically reserves dates on the listing across server processes. Optimistic concurrency rejects stale rental updates. Failed saves retain reservations conservatively; retry confirmation or cancel the request to recover. Cancellation/return retries safely finish reservation cleanup. Live MongoDB concurrency testing is still required before production deployment.
- Images are stored in `backend/uploads`. Production requires persistent storage; deployments on ephemeral disks will lose uploads.
- Some informational pages are placeholders. Messaging, insurance, email delivery, and payment processing are not implemented.

For separate frontend/backend deployments, set `REACT_APP_API_URL` at frontend build time, `CLIENT_URL` to the frontend origin, and a persistent `JWT_SECRET` in the backend environment. Older deployment guides may describe aspirational features; the behavior and commands above reflect the current code.
