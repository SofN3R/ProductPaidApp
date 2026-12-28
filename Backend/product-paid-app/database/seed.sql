-- Dummy products. Run after script_db.sql; running it again does not duplicate or reset rows.
INSERT INTO category (id, name, code) VALUES
  ('4d9b534a-cf12-40b7-8c17-22e82753a4ac', 'Ropa', 'COD-cg-01')
ON CONFLICT DO NOTHING;

INSERT INTO product (id, category_id, name, brand, description, image_url, unit_price_cop, stock_quantity, is_active) VALUES
  ('1ba235a9-12e3-49e9-a070-977875a026e4', '4d9b534a-cf12-40b7-8c17-22e82753a4ac', 'Camisa Morada', 'Koal',
   'Camisa formal morada para mujer', 'https://images.pexels.com/photos/5900875/pexels-photo-5900875.jpeg', 45000, 100, TRUE),
  ('75b906f0-825d-4a1e-aa02-50bf340bfcf1', '4d9b534a-cf12-40b7-8c17-22e82753a4ac', 'Jean Azul', 'Koal',
   'Blue Jean', 'https://images.pexels.com/photos/1082526/pexels-photo-1082526.jpeg', 80000, 140, TRUE)
ON CONFLICT DO NOTHING;
