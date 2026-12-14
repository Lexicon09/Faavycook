-- Seed data for Favycook's 20-item menu (all prices in kobo)
-- Ensure category column exists if upgrading from Phase 1 schema
alter table public.menu_items
  add column if not exists category text not null default 'Meals';

-- Store settings (Flat Delivery: ₦1,500)
insert into public.store_settings (id, flat_delivery_fee, is_store_open)
values (1, 150000, true)
on conflict (id) do update
  set flat_delivery_fee = excluded.flat_delivery_fee,
      is_store_open = excluded.is_store_open;

-- Replace existing menu items with Favycook's 20-dish catalog
delete from public.menu_items;

insert into public.menu_items (name, description, category, price, addons, image_url, is_available)
values
  -- Category: Combo Deals (4 items)
  (
    'Chicken and Chips Combo',
    'Crispy golden french fries paired with spiced grilled chicken and ketchup.',
    'Combo Deals',
    550000,
    '[{"id":"plantain","name":"Extra Fried Plantain","price":80000},{"id":"coleslaw","name":"Creamy Coleslaw","price":70000},{"id":"sauce","name":"Extra Pepper Sauce","price":40000}]'::jsonb,
    '/images/01-fries-chicken.webp',
    true
  ),
  (
    'Jollof Rice & Grilled Chicken Combo',
    'Smoky party jollof rice served with seasoned grilled chicken and fried plantain.',
    'Combo Deals',
    600000,
    '[{"id":"plantain","name":"Extra Fried Plantain","price":80000},{"id":"coleslaw","name":"Creamy Coleslaw","price":70000},{"id":"chicken","name":"Extra Grilled Chicken","price":250000}]'::jsonb,
    '/images/02-jollof-grilled-chicken.webp',
    true
  ),
  (
    'Fried Rice & Grilled Turkey Combo',
    'Rich vegetable fried rice served with jumbo peppered grilled turkey.',
    'Combo Deals',
    750000,
    '[{"id":"plantain","name":"Extra Fried Plantain","price":80000},{"id":"coleslaw","name":"Creamy Coleslaw","price":70000},{"id":"moimoi","name":"Moi-Moi","price":100000}]'::jsonb,
    '/images/03-fried-rice-turkey.webp',
    true
  ),
  (
    'Stir Fry Spaghetti & Barbecue Fish Combo',
    'Savoury stir-fried spaghetti paired with whole charcoal-grilled barbecue fish.',
    'Combo Deals',
    850000,
    '[{"id":"plantain","name":"Extra Fried Plantain","price":80000},{"id":"sauce","name":"Extra Pepper Sauce","price":40000}]'::jsonb,
    '/images/04-spaghetti-bbq-fish.webp',
    true
  ),

  -- Category: Meals (6 items)
  (
    'Smoky Party Jollof Rice',
    'Classic Nigerian firewood-style smoky jollof rice cooked in rich tomato-pepper base.',
    'Meals',
    350000,
    '[{"id":"plantain","name":"Fried Plantain (Dodo)","price":80000},{"id":"coleslaw","name":"Creamy Coleslaw","price":70000},{"id":"egg","name":"Boiled Egg","price":50000}]'::jsonb,
    '/images/05-party-jollof.webp',
    true
  ),
  (
    'Special Fried Rice',
    'Stir-fried basmati/long-grain rice tossed with sweet corn, carrots, green peas, and diced liver.',
    'Meals',
    400000,
    '[{"id":"plantain","name":"Fried Plantain (Dodo)","price":80000},{"id":"coleslaw","name":"Creamy Coleslaw","price":70000}]'::jsonb,
    '/images/06-special-fried-rice.webp',
    true
  ),
  (
    'Stir Fry Spaghetti',
    'Wok-tossed spaghetti loaded with crunchy bell peppers, carrots, onions, and suya-spiced seasoning.',
    'Meals',
    380000,
    '[{"id":"egg","name":"Boiled Egg","price":50000},{"id":"sausage","name":"Extra Grilled Sausages","price":80000}]'::jsonb,
    '/images/07-stir-fry-spaghetti.webp',
    true
  ),
  (
    'Stir Fry Noodles',
    'Indomie stir-fry noodles cooked with mixed vegetables, spicy pepper mix, and sliced sausages.',
    'Meals',
    300000,
    '[{"id":"egg","name":"Fried / Boiled Egg","price":50000},{"id":"sausage","name":"Extra Sausages","price":80000}]'::jsonb,
    '/images/08-stir-fry-noodles.webp',
    true
  ),
  (
    'Boiled Yam & Egg Sauce',
    'Soft white yam slices served with rich, chunky Nigerian tomato-and-onion scrambled egg sauce.',
    'Meals',
    350000,
    '[{"id":"egg","name":"Extra Egg in Sauce","price":60000},{"id":"plantain","name":"Side Fried Plantain","price":80000}]'::jsonb,
    '/images/09-yam-and-egg-sauce.webp',
    true
  ),
  (
    'Asun Jollof Rice',
    'Spicy smoky jollof rice tossed with diced peppered goat meat (Asun).',
    'Meals',
    550000,
    '[{"id":"asun","name":"Extra Asun Topping","price":200000},{"id":"plantain","name":"Fried Plantain (Dodo)","price":80000}]'::jsonb,
    '/images/10-asun-jollof.webp',
    true
  ),

  -- Category: Grills & Proteins (5 items)
  (
    'Peppered Grilled Chicken',
    'Whole quarter-cut chicken marinated in Favycook''s signature spice rub and flame-grilled.',
    'Grills & Proteins',
    350000,
    '[{"id":"sauce","name":"Extra Pepper Sauce","price":40000},{"id":"chips","name":"Side French Fries","price":150000}]'::jsonb,
    '/images/11-grilled-chicken.webp',
    true
  ),
  (
    'Jumbo Grilled Turkey',
    'Tender, heavily spiced turkey wing/drumstick glazed with sweet-and-spicy pepper sauce.',
    'Grills & Proteins',
    450000,
    '[{"id":"sauce","name":"Extra Pepper Sauce","price":40000},{"id":"plantain","name":"Side Fried Plantain","price":80000}]'::jsonb,
    '/images/12-grilled-turkey.webp',
    true
  ),
  (
    'Whole Barbecue Fish (Croaker/Tilapia)',
    'Charcoal-grilled whole fish stuffed with herbs and served with spicy pepper sauce.',
    'Grills & Proteins',
    700000,
    '[{"id":"chips","name":"Side French Fries","price":150000},{"id":"plantain","name":"Side Fried Plantain","price":80000},{"id":"sauce","name":"Extra Pepper Sauce","price":40000}]'::jsonb,
    '/images/13-barbecue-fish.webp',
    true
  ),
  (
    'Peppered Gizzard (Gizdodo Bowl)',
    'Crispy fried chicken gizzards tossed with sweet dodo cubes in rich ata-din-din sauce.',
    'Grills & Proteins',
    450000,
    '[{"id":"plantain","name":"Extra Dodo","price":80000}]'::jsonb,
    '/images/14-gizdodo.webp',
    true
  ),
  (
    'Spicy Peppered Snail',
    'Jumbo cleaned snails sautéed in aromatic habanero, onion, and bell pepper sauce.',
    'Grills & Proteins',
    650000,
    '[{"id":"sauce","name":"Extra Pepper Sauce","price":40000}]'::jsonb,
    '/images/15-peppered-snail.webp',
    false
  ),

  -- Category: Soups & Sides (3 items)
  (
    'Assorted Meat Pepper Soup',
    'Hot, aromatic Nigerian pepper soup packed with assorted beef, shaki, and traditional spices.',
    'Soups & Sides',
    400000,
    '[{"id":"yam","name":"Boiled Yam Cubes","price":100000},{"id":"agidi","name":"Agidi / Eko","price":50000}]'::jsonb,
    '/images/16-assorted-pepper-soup.webp',
    true
  ),
  (
    'Catfish Pepper Soup (Point & Kill Style)',
    'Fresh catfish steaks simmered in scent-leaf and uziza pepper soup broth.',
    'Soups & Sides',
    550000,
    '[{"id":"yam","name":"Boiled Yam Cubes","price":100000},{"id":"plantain","name":"Boiled Unripe Plantain","price":90000}]'::jsonb,
    '/images/17-catfish-pepper-soup.webp',
    true
  ),
  (
    'Portion of Crispy French Fries & Dodo',
    'Side portion of golden potato chips and sweet fried ripe plantain.',
    'Soups & Sides',
    220000,
    '[{"id":"ketchup","name":"Extra Ketchup & Chili Dip","price":30000}]'::jsonb,
    '/images/18-chips-and-plantain.webp',
    true
  ),

  -- Category: Drinks (2 items)
  (
    'Chilled Zobo Drink (500ml)',
    'Homemade hibiscus flower drink infused with pineapple, ginger, and cloves.',
    'Drinks',
    100000,
    '[]'::jsonb,
    '/images/19-zobo-drink.webp',
    true
  ),
  (
    'Chilled Chapman / Tigernut Drink (500ml)',
    'Refreshing creamy tigernut milk or classic fruity Nigerian Chapman.',
    'Drinks',
    150000,
    '[]'::jsonb,
    '/images/20-tigernut-chapman.webp',
    true
  );
