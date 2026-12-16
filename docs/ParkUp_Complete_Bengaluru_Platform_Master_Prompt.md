# PARKUP — COMPLETE BENGALURU SMART PARKING MARKETPLACE & SaaS PLATFORM

## 1. Project vision

Transform the existing ParkUp MVP into a comprehensive parking marketplace and parking-management SaaS platform, primarily serving Bengaluru, Karnataka, India.

Use the supplied Parké website screenshots as functional, visual and UX references.

ParkUp should connect three major groups:

1. **Drivers:** Discover, compare, reserve and manage parking spaces.
2. **Parking operators:** List facilities, manage bookings, control availability and generate revenue.
3. **ParkUp administrators:** Manage customers, operators, facilities, subscriptions, payments and platform operations.

The final application should feel like a professional commercial parking technology platform, not a basic CRUD application.

Create an original ParkUp brand identity. Do not copy Parké's logo, branding, proprietary assets or exact website content.

---

## 2. Existing technology stack — preserve it

Before implementation, inspect the complete repository and understand its existing architecture.

### Frontend
- React
- Vite
- TypeScript
- Existing styling and component conventions

### Backend
- Node.js
- Express
- JavaScript

### Database
- MongoDB
- Mongoose

### Existing infrastructure
- npm workspaces
- Existing server and client directories
- Existing reservation engine
- Existing transactional slot locking
- Existing health checks
- Existing automated tests

### Critical instructions
- Extend the existing application; do not rewrite it.
- Do not replace the technology stack.
- Reuse existing components, APIs, models and utilities where appropriate.
- Preserve existing working reservation functionality.
- Preserve ADR-0005 and all approved concurrency amendments.
- Do not weaken security or booking ownership enforcement.
- Do not modify either existing MongoDB installation or its configuration.
- Do not install additional dependencies without checking existing alternatives first.
- Do not merge or push changes without explicit approval.

---

## 3. Brand identity and website design

Create a premium, modern parking technology brand.

### Visual direction
- Primary accent: yellow/gold.
- Primary dark: charcoal/black.
- Background: white and light grey.
- Typography: modern sans-serif combined with elegant editorial-style headings.
- Clean cards and subtle shadows.
- Large parking photography.
- Rounded search inputs and buttons.
- Professional dashboard visualizations.
- Consistent icons.
- Smooth but restrained interactions.

Take inspiration from the supplied Parké screenshots while maintaining a distinct ParkUp identity.

### Responsive requirements
The entire application must work on:
- Desktop
- Laptop
- Tablet
- Mobile

Mobile is particularly important because customers will primarily discover and book parking from their phones.

---

## 4. Public homepage

Create a complete marketing homepage.

### Navigation
- ParkUp logo
- Home
- Marketplace
- SaaS Platform
- For Parking Owners
- About
- Contact
- Get App (future mobile application)
- Login/Register

All navigation elements must work.

### Hero section
- Premium parking-related hero image.
- Main heading introducing ParkUp.
- Short description.
- Hourly and monthly parking selector.
- Location and landmark search.
- Find Parking button.
- Bengaluru-specific messaging.

### Platform benefits
Showcase:
- Easy parking discovery.
- Instant booking confirmation where supported.
- Transparent pricing.
- Secure payment infrastructure.
- Live availability when supported.
- Convenient booking management.

Do not advertise features as live if they are not implemented.

### Additional homepage sections
- Platform features.
- How ParkUp works.
- Mobile application preview.
- Parking-owner onboarding.
- SaaS platform introduction.
- Subscription plan preview.
- Customer testimonials.
- Frequently asked questions.
- Footer with company, product, contact and legal links.

Testimonials must be clearly labelled as sample content until genuine reviews exist.

---

## 5. Bengaluru parking marketplace

Build a complete parking discovery and comparison experience.

### Main layout
Create a split-screen marketplace:
- Parking listings on the left.
- Interactive map on the right.
- Search and filters above the listings.
- Mobile map/list toggle.

### Bengaluru localities

Support searching and filtering by:
- Koramangala
- Indiranagar
- Whitefield
- Electronic City
- MG Road
- Hebbal
- Jayanagar
- Majestic
- Marathahalli
- HSR Layout
- Bellandur
- Yeshwanthpur
- Other Bengaluru localities

Support:
- Area names
- PIN codes
- Addresses
- Landmarks
- Nearby metro stations

### Map functionality
- Display parking facilities as markers.
- Show facility information when a marker is selected.
- Highlight the corresponding listing.
- Selecting a listing highlights its map marker.
- Display location information.
- Show distance where coordinates are available.
- Provide directions through a supported mapping provider when configured.

Use a real mapping provider only when valid API credentials are configured.

Do not invent live traffic, navigation routes, distances or parking locations.

If map credentials are unavailable, implement a functional location-based fallback and document the limitation.

### Vehicle categories
Support:
- Two-wheeler
- Three-wheeler
- Car
- Van
- Bus
- Truck

### Marketplace filters
Implement:
- Hourly/monthly parking
- Vehicle type
- Price range
- Distance
- Availability
- Covered/open parking
- EV charging
- CCTV
- Security guard
- Accessibility
- Operating hours
- Parking category

### Sorting
- Price: low to high
- Price: high to low
- Distance
- Rating
- Availability

All filters and sorting must operate on real backend data.

---

## 6. Parking facility detail page — mandatory

Create a dedicated, mobile-first facility detail and booking page.

Example route: `/parking/:facilityId`

Use the supplied Parké mobile screenshot as the primary UX reference.

This page should be the central conversion point between discovering a facility and completing a booking.

### 6.1 Image gallery
- Multiple parking facility photographs.
- Swipe navigation on mobile.
- Previous/next controls on desktop.
- Image counter.
- Thumbnail navigation.
- Full-screen image viewing.
- Loading and image-error states.

### 6.2 Facility information
Display:
- Facility name.
- Full address.
- Bengaluru locality.
- PIN code.
- Description.
- Rating and review count when genuine data exists.
- Distance from searched location when available.
- Nearby landmarks.
- Nearby Namma Metro station where configured.

### 6.3 Vehicle selection
Allow selection of:
- Two-wheeler
- Three-wheeler
- Car
- Van
- Bus
- Truck

Only show vehicle categories actually supported by the selected facility.

Allow customers to select an existing saved vehicle or add a new vehicle.

### 6.4 Parking duration
Provide:
- 1-hour parking
- 10-hour parking
- 24-hour parking
- Custom hourly duration
- Monthly parking where supported

These are selectable duration options, not hardcoded prices.

All pricing must come from the facility's backend pricing configuration.

Display discounts only when configured by the operator.

### 6.5 Check-in and checkout
Implement:
- Check-in date
- Check-in time
- Checkout date
- Checkout time
- Duration calculation
- Time-zone support for Asia/Kolkata
- Operating-hours validation
- Availability validation

Changing dates, times, vehicles or duration must update the estimated price and availability.

The server clock is authoritative.

### 6.6 Pricing summary
Display:
- Base parking charge
- Duration
- Discount, if applicable
- Applicable taxes
- Additional charges
- Final estimated amount

Use INR (₹).

Never hardcode pricing into frontend components.

### 6.7 Vehicle management
Add a vehicle interface containing:
- Vehicle registration number
- Vehicle category
- Model
- Optional nickname

Validate vehicle data on the backend.

### 6.8 Amenities
Display configurable amenities:
- CCTV
- Security guard
- Covered parking
- EV charging
- Accessible parking
- Restrooms
- Other operator-defined amenities

### 6.9 Operating hours
Display all seven days of the week.

Show:
- Open/closed status
- Opening time
- Closing time
- Special operating hours
- Holiday closures where configured

Prevent bookings outside permitted operating hours.

### 6.10 Reviews
Implement:
- Average rating
- Rating breakdown
- Written customer reviews
- Verified-booking indicator
- Review submission for eligible customers
- Review history

Never generate fake reviews or ratings.

### 6.11 Sticky booking summary

**Desktop:** Display the booking summary alongside facility information.

**Mobile:** Display a sticky bottom booking bar containing:
- Estimated total
- Applicable discount
- Continue button

The Continue button must lead to the real reservation workflow.

Never claim a reservation is confirmed until the backend has successfully persisted it.

### 6.12 Responsive mobile layout

The mobile layout should follow this structure:

1. Photo gallery
2. Facility information
3. Vehicle category selector
4. Parking duration selector
5. Check-in and checkout
6. Vehicle selection/add vehicle
7. Amenities
8. Operating hours
9. Reviews
10. Sticky price and Continue button

---

## 7. Customer booking platform

Extend the existing reservation engine.

### 7.1 Hourly parking
Implement:
- Select facility.
- Select vehicle.
- Select date and time.
- Select duration.
- Check slot availability.
- Display estimated cost.
- Reserve parking.
- Confirm reservation.
- Generate unique booking reference.
- Generate secure QR booking pass.

### 7.2 Monthly parking
Implement:
- Monthly parking plans.
- Start and end dates.
- Vehicle details.
- Monthly pricing.
- Subscription status.
- Renewal workflow.
- Cancellation workflow.

Monthly parking must have appropriate reservation and capacity rules.

### 7.3 Request Slot
Allow customers to request a preferred slot before payment or final confirmation when operator approval is required.

Display request status:
- Pending
- Approved
- Rejected
- Expired
- Cancelled

### 7.4 Extend Parking
Allow customers to:
- Extend an active booking.
- Select additional duration.
- Check availability for the extended window.
- Recalculate charges.
- Confirm the extension.

Never extend a booking if it would cause a conflict with another reservation.

### 7.5 Exceeded Parking
Implement:
- Tracking of overdue bookings.
- Configurable grace period.
- Configurable additional charges.
- Customer notifications.
- Operator visibility.
- Additional charge records.

Avoid duplicate charges when background jobs or requests are retried.

### 7.6 Cancellation
Implement:
- Configurable cancellation deadline.
- Cancellation policy display.
- Refund eligibility calculation.
- Cancellation history.
- Reservation status updates.

Do not claim a refund has occurred unless the payment provider confirms it.

### 7.7 Booking history
Display:
- Upcoming bookings
- Active bookings
- Completed bookings
- Cancelled bookings
- Expired bookings
- Booking references
- Facility details
- Vehicle details
- Price breakdown
- Payment status
- QR pass where applicable

---

## 8. Customer accounts and authentication

Implement secure customer accounts.

Features:
- Registration
- Login
- Logout
- Password reset
- Customer profile
- Saved vehicles
- Booking history
- Favourite facilities
- Invoices
- Notifications
- Language preferences

Security:
- Secure password hashing.
- Protected sessions/tokens.
- Backend authorization.
- Ownership validation.
- Input validation.
- Rate limiting.
- Secure cookie settings where applicable.

Do not rely on frontend-only route protection.

Do not use the current anonymous-cookie demo identity as the final production authentication system.

---

## 9. Parking owner onboarding

Create a dedicated parking-owner landing page and application workflow.

### Marketing section
Include:
- Partner with ParkUp.
- Benefits of listing a parking space.
- How onboarding works.
- Revenue opportunities.
- Operator platform preview.
- Frequently asked questions.
- List Your Parking Space CTA.

### Owner registration form
Collect:
- Owner name
- Mobile number
- Email
- Business/property name
- Full address
- Locality
- PIN code
- Map location
- Number of parking spaces
- Vehicle categories
- Hourly rates
- Monthly rates
- Facility description
- Property photographs
- Supporting ownership/authorization documents

### Onboarding workflow
1. Owner submits application.
2. Application receives unique reference.
3. Status becomes Pending Verification.
4. Platform admin reviews the application.
5. Admin approves, rejects or requests more information.
6. Approved owner receives operator access.

### Upload security
- Validate file types.
- Restrict file size.
- Validate uploaded images.
- Secure document storage.
- Enforce ownership access.
- Never expose private verification documents publicly.

Do not automatically publish unverified parking facilities.

---

## 10. Parking operator SaaS platform

Create a separate authenticated operator dashboard.

### 10.1 Dashboard overview
Display:
- Total parking capacity
- Available slots
- Reserved slots
- Occupied slots
- Today's bookings
- Monthly bookings
- Revenue
- Occupancy percentage
- Peak hours
- Recent activity

### 10.2 Revenue dashboard
Implement:
- Daily revenue
- Weekly revenue
- Monthly revenue
- Revenue by facility
- Revenue by vehicle category
- Revenue trends
- Exportable reports

Distinguish actual collected payments from pending bookings and estimated revenue.

### 10.3 Facility management
Allow operators to:
- Create facilities.
- Edit facilities.
- Manage addresses.
- Manage coordinates.
- Manage photographs.
- Manage descriptions.
- Configure operating hours.
- Manage amenities.
- Configure supported vehicle categories.
- Manage floors.
- Manage numbered slots.
- Set parking rates.
- Mark slots unavailable.

### 10.4 Booking management
Operators should be able to:
- View reservations.
- Approve pending requests.
- Confirm eligible bookings.
- Check customers in.
- Check customers out.
- Cancel eligible reservations.
- View payment status.
- View overdue parking.
- Review booking details.

### 10.5 Occupancy management
Display:
- Available
- Reserved
- Occupied
- Unavailable

Allow authorized operators to update physical occupancy.

Keep reservation status and physical occupancy status separate.

### 10.6 Staff management
Implement:
- Add staff.
- Assign roles.
- Configure permissions.
- Revoke access.
- Maintain audit logs.

---

## 11. Billing and payment system

Design the payment architecture for real transactions.

Support the architecture for:
- UPI
- Cards
- Net banking
- Wallets
- Payment receipts
- Refund records
- Operator payouts
- Platform commissions
- GST invoice generation

Use an appropriate Indian payment provider such as Razorpay only after merchant credentials and authorization are supplied.

### Payment restrictions
Until real credentials are supplied:
- Provide an explicitly labelled sandbox/demo workflow.
- Never collect real card details directly.
- Never imply a demo transaction is a real payment.
- Verify payment webhooks.
- Maintain payment idempotency.
- Record transaction status.
- Never duplicate charges on retries.

---

## 12. SaaS subscription platform

Create configurable operator subscription plans:
- Starter
- Growth
- Enterprise

Support configurable:
- Monthly subscription price
- Daily vehicle-entry limits
- Number of facilities
- Number of staff accounts
- Analytics features
- Billing features
- Support levels

Implement:
- Plan comparison
- Subscription status
- Trial management
- Renewal dates
- Upgrade workflow
- Downgrade workflow
- Subscription invoices
- Cancellation

All pricing and limits must be configurable by platform administrators.

Do not present suggested prices as approved commercial offers.

---

## 13. Central ParkUp administration

Create a separate platform-admin dashboard.

### Customer management
- View customers.
- Manage customer accounts.
- Review account status.
- Handle support requests.

### Operator management
- View operators.
- Review applications.
- Approve/reject onboarding.
- Manage operator accounts.

### Facility management
- Review parking facilities.
- Approve listings.
- Suspend listings.
- Monitor availability.
- Review facility information.

### Financial management
- View platform revenue.
- Configure commissions.
- View payment records.
- Review refunds.
- Monitor operator payouts.
- Manage subscription billing.

### Platform management
- Manage subscription plans.
- Manage FAQs.
- Manage website content.
- Manage complaints.
- View audit logs.
- Monitor system activity.

All administrative operations must be protected by backend authorization.

---

## 14. Bengaluru-specific functionality

ParkUp should be designed primarily for Bengaluru.

### Locality support
Include:
- Koramangala
- Indiranagar
- Whitefield
- Electronic City
- MG Road
- Hebbal
- Jayanagar
- Majestic
- Marathahalli
- HSR Layout
- Bellandur
- Yeshwanthpur

Allow additional localities to be added through administration.

### Local integrations and information
Prepare support for:
- Namma Metro station proximity.
- Airport parking.
- Railway station parking.
- IT-park parking.
- Shopping-centre parking.
- Commercial-area parking.
- Residential parking.

### Regional requirements
- INR currency.
- Asia/Kolkata time zone.
- Bengaluru addresses and PIN codes.
- English/Kannada interface.
- Two-wheeler and car parking as priority categories.

Do not fabricate metro feeds, real traffic, ratings, facility locations or live parking availability.

---

## 15. Notifications and real-time functionality

Implement an in-app notification system first.

Notification events:
- Booking confirmation
- Booking cancellation
- Booking extension
- Upcoming reservation reminder
- Overdue parking alert
- Owner booking notification
- Facility approval
- Subscription renewal
- Payment status change

Prepare optional integrations for:
- Email
- SMS
- WhatsApp

Only use external notification providers when valid credentials are supplied.

Prepare real-time updates using Socket.IO or the existing supported architecture.

MongoDB remains the source of truth.

The frontend must refresh availability after reconnection.

---

## 16. Security, business rules and data integrity

This section is mandatory.

### Reservation safety
- Preserve ADR-0005.
- Preserve transactional slot locking.
- Prevent overlapping reservations.
- Handle concurrent booking attempts.
- Handle expired holds.
- Use idempotency keys.
- Preserve ownership validation.
- Validate reservation changes inside transactions.
- Never rely only on frontend availability.

### Security
- Secure password hashing.
- Authentication.
- Role-based authorization.
- Backend input validation.
- File upload validation.
- Rate limiting.
- Secure sessions/tokens.
- Audit logging.
- Payment webhook verification.
- Data access restrictions.

### Financial integrity
- No duplicate payments.
- No duplicate refunds.
- No duplicate operator payouts.
- Accurate transaction records.
- Transparent price calculations.
- Explicit payment statuses.

### Business rules
- Validate facility operating hours.
- Validate vehicle compatibility.
- Validate parking capacity.
- Validate booking duration.
- Validate pricing.
- Validate cancellation policies.
- Validate monthly parking availability.
- Validate extension conflicts.

Do not silently assume unresolved commercial decisions. Make configurable settings where possible and clearly document any temporary demo assumptions.

---

## 17. Implementation phases

Do not implement the entire platform in one uncontrolled change.

Work incrementally while maintaining a working application.

### PHASE 1 — Brand and public website
- ParkUp visual identity.
- Responsive homepage.
- Navigation.
- Hero search.
- Platform features.
- Marketplace entry point.
- Parking-owner marketing page.
- SaaS marketing page.
- Footer and FAQs.

### PHASE 2 — Marketplace
- Bengaluru locality search.
- Map/list layout.
- Parking filters.
- Vehicle categories.
- Facility details.
- Facility photographs.
- Pricing display.
- Availability display.

### PHASE 3 — Customer facility and booking experience
- Mobile-first facility detail page.
- Image gallery.
- Vehicle selector.
- Hourly/monthly duration.
- Check-in/check-out.
- Price estimator.
- Amenities.
- Operating hours.
- Reviews.
- Sticky booking summary.
- Reservation flow.
- Booking history.

### PHASE 4 — Customer accounts
- Registration.
- Login.
- Secure authentication.
- Vehicle management.
- Saved facilities.
- Notifications.
- QR booking pass.

### PHASE 5 — Parking owner onboarding
- Owner registration.
- Property details.
- Location selection.
- Photo/document uploads.
- Application workflow.
- Admin verification.

### PHASE 6 — Operator SaaS
- Operator dashboard.
- Facility management.
- Floor and slot management.
- Booking management.
- Occupancy management.
- Revenue dashboard.
- Staff and access management.

### PHASE 7 — Payments and subscriptions
- Payment architecture.
- Sandbox payment flow.
- Billing.
- GST invoices.
- Subscription plans.
- Operator commissions.
- Refund and payout workflows.

### PHASE 8 — Central administration
- Customer management.
- Operator management.
- Facility verification.
- Subscription administration.
- Financial administration.
- Complaints and audit logs.

### PHASE 9 — Integrations and refinement
- Real map provider.
- Real-time availability.
- Email/SMS integrations.
- Kannada language.
- Accessibility.
- Performance.
- Mobile refinement.
- Security review.

---

## 18. Development workflow

Follow these instructions throughout implementation.

### Before modifying code
1. Inspect the repository.
2. Inspect the current branch.
3. Review existing implementation.
4. Identify reusable components and models.
5. Identify dependencies between features.

### During implementation
- Work in small stages.
- Briefly state the current implementation target.
- Implement actual functionality, not static mockups.
- Connect frontend features to backend APIs.
- Persist important data in MongoDB.
- Add loading, empty, error and success states.
- Add server-side validation.
- Add relevant tests.
- Preserve existing functionality.

### Data requirements
- Seed data must be repeatable and idempotent.
- Clearly distinguish demonstration facilities from verified real facilities.
- Never fabricate real customer reviews.
- Never fabricate live parking availability.
- Never fabricate financial transactions.
- Never hardcode prices that should be configurable.

### Quality checks
Run:
- Format check
- Lint
- Typecheck
- Backend tests
- Frontend tests
- Production build

Test customer, operator and administrator workflows separately.

Verify responsive design in Chrome at desktop and mobile widths.

### Documentation
Update only documentation directly affected by implemented features.

Avoid unnecessary documentation cycles and broad unrelated refactoring.

---

## 19. Definition of done

ParkUp should ultimately support this complete customer journey:

1. Customer opens the ParkUp website.
2. Searches for parking in Bengaluru.
3. Views parking facilities on a map and in listings.
4. Filters by vehicle type, price and amenities.
5. Opens a facility detail page.
6. Views photos, information, pricing and operating hours.
7. Selects a vehicle.
8. Selects parking duration and check-in/check-out.
9. Sees an accurate price estimate.
10. Completes a reservation.
11. Completes payment when real payment integration is enabled.
12. Receives booking confirmation and a QR pass.
13. Views, extends or cancels eligible bookings.

A parking owner should be able to:

1. Register as a parking partner.
2. Submit a parking facility.
3. Complete verification.
4. Access the operator dashboard after approval.
5. Configure parking capacity and prices.
6. Manage bookings and occupancy.
7. Monitor revenue and reports.

A ParkUp administrator should be able to:

1. Review customers and operators.
2. Verify parking facilities.
3. Manage platform listings.
4. Configure subscriptions.
5. Monitor bookings and transactions.
6. Manage platform operations.

The final product must have working backend functionality behind its major features. Do not mark a feature complete merely because its frontend page exists.

---

## 20. Final instructions

This is the long-term product vision for ParkUp.

Implement it progressively without breaking the existing working MVP.

Prioritize:
1. Working functionality.
2. Reliable booking and financial integrity.
3. Excellent user experience.
4. Responsive design.
5. Security.
6. Maintainability.

Do not attempt to fake unavailable integrations.

Do not make irreversible commercial decisions without approval.

Do not merge or push changes.

Do not close existing iterations without explicit approval.

Start by inspecting the existing repository and immediately implementing the highest-priority incomplete phase. Do not return another lengthy planning document instead of doing the work.
