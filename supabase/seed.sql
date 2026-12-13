-- Seed data for Phase 1 testing (all prices in kobo)

insert into public.store_settings (id, flat_delivery_fee, is_store_open)
values (1, 150000, true)
on conflict (id) do update
  set flat_delivery_fee = excluded.flat_delivery_fee,
      is_store_open = excluded.is_store_open;

insert into public.menu_items (name, description, price, addons, image_url, is_available)
values
  (
    'Smoky Party Jollof & Grilled Chicken',
    'Long-grain party jollof rice served with smoky spiced grilled chicken and sweet fried plantain.',
    450000,
    '[{"id":"plantain","name":"Extra Fried Plantain","price":70000},{"id":"coleslaw","name":"Creamy Coleslaw","price":60000},{"id":"chicken","name":"Extra Grilled Chicken","price":180000}]'::jsonb,
    null,
    true
  ),
  (
    'Seafood Okra & Poundo Yam',
    'Rich okra soup loaded with fresh prawns, croaker fish, and crab, paired with smooth poundo yam.',
    650000,
    '[{"id":"poundo","name":"Extra Wrap of Poundo","price":80000},{"id":"prawns","name":"Extra Prawns","price":150000}]'::jsonb,
    null,
    true
  ),
  (
    'Asun & Yam Fries Box',
    'Peppery roasted goat meat tossed with bell peppers and onions alongside crispy yam fries.',
    400000,
    '[{"id":"sauce","name":"Extra Pepper Sauce","price":30000}]'::jsonb,
    null,
    true
  ),
  (
    'Ofada Rice & Ayamase Sauce',
    'Local unpolished Ofada rice with spicy green pepper designer stew, assorted meat, and boiled egg.',
    500000,
    '[{"id":"egg","name":"Extra Boiled Egg","price":40000},{"id":"plantain","name":"Dodo (Plantain)","price":70000}]'::jsonb,
    null,
    false
  );
