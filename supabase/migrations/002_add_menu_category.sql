-- Add category column to existing menu_items table
alter table public.menu_items
  add column if not exists category text not null default 'Meals';

create index if not exists idx_menu_items_category
  on public.menu_items (category);
