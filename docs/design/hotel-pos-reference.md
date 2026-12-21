# Hotel POS — what we ship today

Mapped from industry PMS + POS patterns to **only** features backed by Supabase in this repo.

## Supported workflows

1. **In-house guest** — `hotel_list_chargeable_stays` (checked-in stays + open folio balance).
2. **Post charges** — `pos_charge_to_room` → `checkout_sale` + `folio_lines` (payment rows removed on folio post).
3. **Walk-in** — `checkout_sale` with cash/card/transfer/other + `payments`.
4. **Catalog** — active `catalog_items` for the branch (`service`, `retail_product`).
5. **Folio detail** — `hotel_folio_detail` at `/internal/hotel/folio/:stayId`.
6. **Recent sales** — `sales` + `payments` (no payment row ⇒ guest folio charge).

## Hotel checkout UI (`HotelPosCheckout`)

| UI | Data source |
|----|-------------|
| Guest search / room grid | `fetchChargeableStays` |
| Folio balance banner | `balance_minor` from chargeable stays RPC |
| Catalog tiles | `fetchCatalogItems` |
| Type filters (All / Services / Products) | `catalog_items.item_type` only — no outlet/revenue-center table |
| Quick add | `createBranchService` → new `service` row |
| Post to folio | `chargeSaleToRoom` |
| Walk-in tender | `checkoutSale` |
| Recent list | `fetchRecentSales` |

## Not implemented (do not imply in UI)

Separate F&B / spa / minibar outlets, kitchen printers, tips, revenue GL codes, signed room-charge receipts, multi-outlet routing.

Salon/reception branches keep the standard POS layout on `/internal/pos`.