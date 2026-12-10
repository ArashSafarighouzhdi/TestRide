# 🏍️ TestRide

## A motorcycle test ride booking platform: customers find a motorcycle, pick a dealer and a time, and confirm the booking with Swedish BankID.

![TestRide landing page on a laptop and a phone](docs/screenshots/poster.jpg)

---

## 📝 Project Name

**TestRide** says what the application does: it books **test rides** on motorcycles. Customers can find their next motorcycle and try it before they buy, and dealers get one place to manage their motorcycles, opening hours and test ride bookings.

---

## 📌 Features

### 👤 For customers

- Login with **Swedish BankID** (QR code or BankID on the same device), with no password and no separate registration
- Browse motorcycles, with search and filters for brand, category and licence (A1, A2, A)
- Motorcycle pages with a photo gallery, specifications and the licence needed
- Choose a dealer, with the dealer's logo and showroom photos
- See only the times that are really free, inside the dealer's opening hours
- Book in a few steps: driving licence, riding gear, contact details, riding experience and special requests
- **Sign the booking with BankID**; the booking is saved only after the signature
- Confirmation emails (confirmed, or waiting for the dealer when there is a special request)
- **My Bookings**: upcoming test rides, and cancelled or declined ones
- **My Garage**: finished test rides, with a star rating for the motorcycle and the dealer
- **My Profile**: photo, contact details, email and email history

### 🏪 For dealers

- Dealer registration, checked and approved by an admin by email
- **Overview** page: key numbers, test rides per day, busiest days and hours, most booked motorcycles, how test rides ended and a 0–100 % setup score
- **Bookings**: a Today tab, plus Requests, Upcoming, Past and Cancelled, with search
- Approve or reject requests with a message to the customer (also from the email)
- **Check in** on the day of the ride and **Ride done** after it, in every list and in the calendar
- **Calendar** with a week view
- **Motorcycles**: add motorcycles from the catalogue, set the test ride times, length, booking notice and sale price, and manage the physical bikes (Ready / In service / Not in use)
- Bookings can only be turned on when a motorcycle is ready (opening hours, a ready bike and free times)
- **Profile**: opening hours and closed days in one form, logo and up to 6 showroom photos
- **Reviews**: customer ratings and comments
- Rate the customer after a ride, and see the customer's history at the dealer

### ⚙️ General

- Landing page for visitors, with separate portrait and landscape backgrounds
- Readable addresses, e.g. `/motorcycles/honda-cb650r-2025`
- Responsive design for desktop, tablet and mobile
- Row Level Security in the database, so each dealer and customer only sees their own data

---

## 📖 User Guides

Step-by-step guides with screenshots, for the people who use TestRide:

- **[Customer Guide](docs/TestRide-Customer-Guide.pdf)**: logging in with BankID, finding a motorcycle, booking and signing a test ride, My Bookings, My Garage and My Profile.
- **[Dealer Guide](docs/TestRide-Dealer-Guide.pdf)**: the dashboard, bookings, calendar, motorcycles and test ride setup, opening hours, reviews and a suggested daily routine.

---

## 📸 Screenshots

### 👤 Customer

| Login with BankID | Explore motorcycles |
| :---: | :---: |
| ![Customer login with BankID](docs/screenshots/bankid-login.png) | ![Motorcycle list with search and filters](docs/screenshots/motorcycles.jpg) |
| **Booking steps** | **Review and sign with BankID** |
| ![Booking steps with a live summary](docs/screenshots/booking-steps.jpg) | ![Review the booking and sign with BankID](docs/screenshots/bankid-sign.jpg) |

### 🏪 Dealer

| Overview | Charts and setup score |
| :---: | :---: |
| ![Dealer overview with key numbers](docs/screenshots/dealer-overview.png) | ![Dealer charts and showroom setup score](docs/screenshots/dealer-charts.png) |
| **Motorcycles** | **On mobile** |
| ![Dealer motorcycles with bookings on or off](docs/screenshots/dealer-motorcycles.jpg) | <img src="docs/screenshots/mobile.jpg" alt="Dealer overview on a phone" width="260"> |

---

## 🧠 Project Plan

TestRide is a complete booking module for motorcycle test rides.

The application uses Next.js (App Router), React and TypeScript, with server components for reading data and **server actions** for forms. Supabase provides the database, authentication, Row Level Security and file storage. Customers log in and sign bookings with **BankID**, and **Resend** sends the emails.

The idea is that a customer should only ever see what they can really book. A motorcycle shows only when a dealer offers it and has free times, and free times are always inside the dealer's opening hours.

---

## 🛠 Tech Stack

- **Next.js 16** — React framework with the App Router and server actions
- **React 19** — Component-based user interface
- **TypeScript** — Type-safe JavaScript development
- **Tailwind CSS 4** — Responsive styling and UI design
- **Supabase** — PostgreSQL database, authentication, Row Level Security and storage
- **BankID** — Swedish electronic identification for login and signing
- **Resend** — Transactional emails
- **Zod** — Schema validation for forms and API input
- **qrcode.react** — Animated BankID QR codes
- **Jest + React Testing Library** — Unit, integration and component tests

---

## 🧩 Project Structure

```
test-ride/
├── app/                  # Pages and API routes (App Router)
│   ├── (platform)/       # Landing page
│   ├── motorcycles/      # Motorcycle list, details, dealers and booking
│   ├── customer/         # Login, register, bookings, garage and profile
│   ├── dealer/           # Login, register, approval and dashboard
│   └── api/              # BankID, bookings and customer profile routes
├── actions/              # Server actions and shared Zod schemas
├── components/           # Reusable UI components
├── lib/                  # Logic shared by pages and actions
│   ├── auth/             # Header navigation for the logged-in user
│   ├── bankid/           # BankID client and encryption
│   ├── booking/          # Booking formats, licence rules and finalising
│   ├── customer/         # Customer account and bookings
│   ├── dealer/           # Opening hours, schedules, readiness and photos
│   ├── email/            # Email templates and sending
│   └── supabase/         # Supabase clients, queries and database types
├── __test__/             # Unit, integration and component tests
├── docs/                 # Customer and dealer guides (PDF) and screenshots
└── public/               # Images and logos
```

- **App Router** — Organizes the customer, dealer and booking pages
- **Server Actions** — Handle forms such as booking decisions, test ride setup and opening hours
- **Components** — Reusable UI, e.g. the booking steps, dealer dashboard and charts
- **Supabase** — Separate clients for the browser, the server and admin tasks
- **Form Validation** — Shared Zod schemas in `actions/schemas.ts`

### 🗺️ Main pages

| Page | Who | What |
| --- | --- | --- |
| `/` | Visitor | Landing page |
| `/motorcycles` | Everyone | Motorcycle list with search and filters |
| `/motorcycles/[slug]` | Everyone | Motorcycle details |
| `/motorcycles/[slug]/dealers` | Everyone | Dealers that offer the motorcycle |
| `/motorcycles/[slug]/dealers/[dealerId]/availability` | Customer | Booking steps and BankID signing |
| `/customer/dashboard` | Customer | My Bookings |
| `/customer/garage` | Customer | My Garage and ratings |
| `/customer/profile` | Customer | My Profile |
| `/dealer/dashboard` | Dealer | Overview |
| `/dealer/dashboard/bookings` | Dealer | Bookings and booking details |
| `/dealer/dashboard/calendar` | Dealer | Week calendar |
| `/dealer/dashboard/motorcycles` | Dealer | Motorcycles and test ride setup |
| `/dealer/dashboard/feedback` | Dealer | Reviews |
| `/dealer/dashboard/profile` | Dealer | Opening hours, closed days and photos |

---

## ▶️ Getting Started

### 1. Install

```bash
npm install
```

### 2. Environment variables

Create a `.env.local` file in the project root:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# BankID
BANKID_API_URL=
BANKID_PFX_PATH=
BANKID_PFX_PASSPHRASE=
BANKID_QR_ENCRYPTION_KEY=
BANKID_PERSONAL_NUMBER_ENCRYPTION_KEY=
BANKID_IDENTITY_HMAC_SECRET=

# Email (Resend)
RESEND_API_KEY=
RESEND_FROM_EMAIL=

# App
APP_URL=http://localhost:3000
ADMIN_EMAIL=
```

> 🔒 `.env.local` and the BankID certificate (`certs/`) contain secrets and must never be committed.

### 🚀 Deploying to Vercel

The `certs/` folder is not in the repository, so on Vercel the BankID certificates are read from environment variables instead:

| Variable | Value |
| --- | --- |
| `BANKID_PFX_BASE64` | The `.p12` client certificate, base64-encoded |
| `BANKID_CA_BASE64` | The BankID root CA (`.pem`), base64-encoded |
| `APP_URL` | The site address, e.g. `https://your-project.vercel.app` |

Add all other variables from `.env.local` as well. If `APP_URL` is missing or still points to `localhost`, links in emails use the Vercel production address.

### 3. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 📜 Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm start` | Start the production build |
| `npm run lint` | Check the code with ESLint |
| `npm test` | Run all tests |
| `npm run test:watch` | Run the tests again on every change |

---

## 🧪 Testing

The project has **260 tests** in `__test__/`, written with Jest and React Testing Library:

- **`unit/`** — Zod schemas, Swedish date and time formats, licence rules, BankID encryption, email templates and helpers
- **`integration/`** — Server actions and the schedule logic, run against an in-memory database (`__test__/helpers/fakeSupabase.ts`) with the same column defaults as the real one
- **`components/`** — Booking steps, dealer forms, lists, menus and charts, tested the way a user uses them

```bash
npm test                    # all tests
npm test -- __test__/unit   # one folder
npm test -- -t "check in"   # tests whose name matches
npm test -- --coverage      # with coverage
```

> 🛡️ `jest.setup.ts` blocks the real Supabase clients, so no test can ever reach the production database.

---

## ⚙️ Challenges & Solutions

### Booking only after a BankID signature

A booking should only exist when the customer has really signed it, and signing twice should not create two bookings.

- **Solution:** The booking request and a hash of it are stored with the BankID signature. After a successful signature, one database function creates the booking; calling it again returns the same booking.

### Never showing a time that cannot be booked

Times must stay inside the opening hours, skip closed days, and never be booked twice.

- **Solution:** Bookable times are generated 90 days ahead in Stockholm time (also across summer time changes), clamped to the opening hours. The database checks closed days, and a constraint stops two bookings on the same bike at the same time.

### Only showing motorcycles that can really be booked

A customer should not open a motorcycle and then find no dealer or no free time.

- **Solution:** A motorcycle is shown only when an approved dealer offers it, bookings are turned on and there is at least one free time. Bookings can only be turned on when the motorcycle is ready.

### Keeping each dealer's data private

Dealers and customers share the same database.

- **Solution:** Row Level Security policies, so a dealer only sees and changes their own motorcycles, bookings and photos, and the dealer dashboard uses the dealer's own session.

### Sending emails reliably

Booking emails go to both the customer and the dealer, and the email service has rate limits.

- **Solution:** Emails are sent one after the other, retried once on a rate limit, and use idempotency keys so the same email is never sent twice.

### Testing without touching real data

Server actions read and write the database.

- **Solution:** An in-memory stand-in for the Supabase client, so the real server actions run in tests, and a safety net that blocks the real clients.

---

## 📱 User Experience Improvements

- Clear booking steps, each with one question at a time
- Answers from the last booking are filled in again
- Dealers see what needs to be done today first
- Check in and Ride done are one click, in every list
- A checklist shows what a motorcycle still needs before it can be booked
- Charts on the Overview page give the dealer a quick picture of the business
- Mobile layout with a menu button and a dedicated portrait background
- Login pages fit on small laptop screens without scrolling

---

## 🚀 Future Improvements

- Admin dashboard for dealer approvals and the motorcycle catalogue
- Refresh bookable times automatically every day
- Only allow completing a test ride on or after the ride day on the booking page
- End-to-end tests for the BankID flow and the server pages
- Reminder emails before a test ride
- More languages (Swedish)

---

## 👨‍💻 Author

### Arash Safari — Frontend Developer

**Technologies:** React, Next.js, TypeScript, JavaScript

- [GitHub](https://github.com/ArashSafarighouzhdi)
- [Portfolio](https://safariarash.dev)

---

<p align="center">
  Built with ❤️ using Next.js, React, TypeScript and Supabase.
</p>
