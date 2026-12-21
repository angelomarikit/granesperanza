-- M28: Your Perfect Choice — unpriced xlsx rows @ ₱399 per session (both salon branches)

insert into public.catalog_items (
  organization_id,
  business_id,
  branch_id,
  sku,
  name,
  item_type,
  unit_price_minor,
  track_inventory,
  duration_minutes,
  bookable_online,
  is_active
)
select
  b.organization_id,
  b.business_id,
  b.id,
  v.sku,
  v.name,
  'service',
  v.price_minor,
  false,
  v.duration_minutes,
  true,
  true
from public.branches b
cross join (
  values
  ('SAL-LIPO-CAVITATION', 'Lipo Cavitation', 39900, 60),
  ('SAL-SLIMMING-ION', 'Slimming Ion', 39900, 60),
  ('SAL-SLIMMING-BED', 'Slimming Bed', 39900, 60),
  ('SAL-ACNE-LASER', 'Acne Laser', 39900, 60),
  ('SAL-DIAMOND-PEEL', 'Diamond Peel', 39900, 60),
  ('SAL-BLEACHING-MASK', 'Bleaching Mask', 39900, 60),
  ('SAL-BLEACHING-SCRUB', 'Bleaching Scrub', 39900, 60),
  ('SAL-GALVANIC', 'Galvanic', 39900, 60),
  ('SAL-LED-FACE-MASK', 'LED Face Mask', 39900, 60)
) as v(sku, name, price_minor, duration_minutes)
where b.code in ('salon_main', 'salon_sm')
on conflict (branch_id, sku) do update set
  name = excluded.name,
  unit_price_minor = excluded.unit_price_minor,
  duration_minutes = excluded.duration_minutes,
  bookable_online = excluded.bookable_online,
  is_active = excluded.is_active,
  item_type = excluded.item_type,
  track_inventory = excluded.track_inventory;