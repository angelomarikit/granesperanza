# Booking notes, cancellation, photos, and payments

Apply `20251230000000_m32_booking_notes_payments.sql` and `20251230010000_m33_pos_photo_attachments.sql` after m29, m30, and m31, before releasing the corresponding frontend. Production deployment requires explicit authorization.

## Bookings and notes

All three public booking forms accept an optional customer note of up to 1,000 characters. Staff see the note when opening the individual booking from the calendar or POS. Reception event requirements and existing appointment or hotel notes remain separate.

Every POS branch lists its scheduled bookings. **Delete booking** requires confirmation and a reason, cancels the booking, and retains its history. A manager must cancel a booking that has received payments. Cancelling retains any received money as credit; a manager can record a separate refund.

## Payments

Calendar, POS, hotel folio, and customer details use the same server-derived payment status: Unpaid, Down payment, Partial payment, or Paid. Refunded, Voided, and Awaiting quote cover the remaining cases.

- A down payment is the first payment when it is less than the total. Hotel staff can record it before check-in; it is posted to the guest folio.
- A partial payment records another amount that leaves a balance.
- Salon appointments and confirmed events can be posted as one linked sale, preserving manual prices, discounts, inventory deductions, and earlier payments.
- Standalone unpaid or partially paid POS sales require a registered customer.
- Room charges remain linked to the hotel folio and are counted once in customer spending.

Customer details show net spending (money received less refunds), total charges, outstanding balance, refunds, and booking history for that branch. Staff can link an unlinked booking to a customer from its details.

## Photos

POS sales and bookings accept up to three optional JPEG, PNG, or WebP photos, each up to 5 MB. Files are stored in the private `pos-attachments` bucket and displayed through short-lived signed URLs. If an upload fails after a sale or payment is saved, retrying the upload does not repeat the transaction.

## Reporting

Branch collections include booking payments, historical hotel folio payments, and recorded cancellation refunds. Branch sales reports continue to calculate sales from posted POS sales; hotel folio charges and events that have not been posted as sales are therefore visible in customer history before they appear in those sales totals.
