insert into public.spa_services (name, description, duration_minutes, price_amount, currency, is_active, display_order)
values
  ('Massagens & relaxamento', 'Categoria inicial de experiência de bem-estar; confirmar catálogo e duração com o DK Spa.', 60, null, 'AOA', true, 1),
  ('Cuidados faciais', 'Categoria inicial de cuidados faciais; confirmar catálogo e duração com o DK Spa.', 60, null, 'AOA', true, 2),
  ('Cuidados corporais', 'Categoria inicial de cuidados corporais; confirmar catálogo e duração com o DK Spa.', 60, null, 'AOA', true, 3)
on conflict do nothing;
