-- Update existing menu_items image_url paths from .png to .webp
update public.menu_items
set image_url = regexp_replace(image_url, '\.png$', '.webp')
where image_url like '%.png';
