# CineBook — AI-Powered Movie Discovery, Smart Seat Recommendation & Online Ticket Booking

> *"Don't Just Book a Seat. Experience the Best View."*

CineBook combines intelligent seat sightline scoring, an interactive 3D cinema auditorium preview, and a full-stack-ready movie ticket booking workflow.

## Signature Features

- **Smart Seat Finder (`src/utils/seatRecommendation.ts`)**: Evaluates every available seat on Centre Alignment (30%), Ideal Screen Distance (25%), Horizontal Viewing Angle (20%), Group Seating (15%), and Price Preference (10%) to generate **BEST OVERALL**, **BEST VALUE**, and **PREMIUM EXPERIENCE** recommendations plus side-by-side seat comparison.
- **Interactive 3D Cinema Auditorium (`src/components/3d/CinemaAuditorium3D.tsx`)**: Built with Three.js, React Three Fiber, and Drei. Supports orbiting, zooming, clicking 3D seats, switching between Seat POV and Hall Orbit cameras, and comparing two seats' perspectives. *(Labeled clearly as a representative auditorium visualization.)*
- **Complete Public Discovery & Booking Flow**: Homepage carousels, `/movies` search & filters, `/movies/:id` cast/reviews/trailer modal, `/movies/:id/theatres` showtime selection, `/shows/:id/seats` split 2D/3D seat picker, `/checkout` with coupon validation, and `/booking/:id/success` with generated QR code passes (`qrcode.react`) and downloadable tickets.
- **Role-Based Dashboards**:
  - **User Dashboard (`/profile`)**: Overview, Upcoming/Completed/Cancelled bookings, QR modal, ticket download, cancellation with seat release, and profile settings.
  - **Admin Dashboard (`/admin`)**: KPIs, trend & occupancy charts, CRUD for movies, theatres, screen/seat tiers, showtimes, bookings, users, and coupons.
  - **Theatre Partner Portal (`/partner`)**: Strictly scoped to the partner's assigned theatre for screens, pricing, showtimes, bookings, and occupancy analytics.

## Mock Services & Backend Integration Boundaries

All data and state persistence currently use cleanly separated service adapters in `src/services/` backed by `localStorage`:

- `src/services/cinemaService.ts` → Replace with Node.js + Express + PostgreSQL/Prisma API & Socket.IO real-time seat lock channels.
- `src/services/authService.ts` → Replace with JWT & Google OAuth endpoints.
- `src/services/bookingService.ts` → Replace with transactional Prisma booking & coupon validation endpoints.
- `src/services/paymentService.ts` → Replace with Razorpay order creation & Checkout SDK (never store raw card credentials on client).

## Demo Credentials & Promo Codes

- **Moviegoer (`USER`)**: `aarav@cinebook.demo` / `Password@123`
- **Platform Admin (`ADMIN`)**: `admin@cinebook.demo` / `Password@123`
- **Theatre Partner (`THEATRE_PARTNER`)**: `partner@cinebook.demo` / `Password@123`
- **Promo Codes**: `BESTVIEW20`, `CINE100`, `FIRSTBOOK`, `IMAX25`

## Scripts

```bash
npm install
npm run dev
npm run build
```
