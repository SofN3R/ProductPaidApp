-- Dummy products. Run after script_db.sql; running it again does not duplicate or reset rows.
INSERT INTO category (id, name, code) VALUES
  ('4d9b534a-cf12-40b7-8c17-22e82753a4ac', 'Clothes', 'COD-cg-01'),
  ('b41f7c1e-6a0d-4c52-9d3b-2f8e5a7c9012', 'Shoes', 'COD-cg-02')
ON CONFLICT DO NOTHING;

INSERT INTO product (id, category_id, name, brand, description, image_url, unit_price_cop, stock_quantity, is_active) VALUES
  ('1ba235a9-12e3-49e9-a070-977875a026e4', '4d9b534a-cf12-40b7-8c17-22e82753a4ac', 'Camisa Morada', 'Koal',
   'Camisa formal morada para mujer', 'https://images.pexels.com/photos/5900875/pexels-photo-5900875.jpeg?auto=compress&w=800', 45000, 100, TRUE),
  ('75b906f0-825d-4a1e-aa02-50bf340bfcf1', '4d9b534a-cf12-40b7-8c17-22e82753a4ac', 'Jean Azul', 'Koal',
   'Blue Jean', 'https://images.pexels.com/photos/1082526/pexels-photo-1082526.jpeg?auto=compress&w=800', 80000, 140, TRUE),
  ('c2d5e8a1-3b7f-4e16-8a94-6d1f0b2c3e45', 'b41f7c1e-6a0d-4c52-9d3b-2f8e5a7c9012', 'Tenis Blancos', 'Koal',
   'Tenis blancos para hombre', 'https://images.pexels.com/photos/27204251/pexels-photo-27204251.jpeg?auto=compress&w=800', 150000, 50, TRUE),
  ('d3e6f9b2-4c80-4f27-9ba5-7e201c3d4f56', 'b41f7c1e-6a0d-4c52-9d3b-2f8e5a7c9012', 'Zapatillas Negras', 'Koal',
   'Zapatillas negras para dama, con correa, tacón bajo', 'https://images.pexels.com/photos/33826162/pexels-photo-33826162.jpeg?auto=compress&w=800', 128900, 80, TRUE),
  ('e4f70ac3-5d91-4a38-8cb6-8f312d4e5a67', '4d9b534a-cf12-40b7-8c17-22e82753a4ac', 'Corbata Azul', 'Koal',
   'Corbata azul estampada para hombre', 'https://images.pexels.com/photos/37268703/pexels-photo-37268703.jpeg?auto=compress&w=800', 39900, 60, TRUE),
  ('f5081bd4-6ea2-4b49-9dc7-90423e5f6b78', 'b41f7c1e-6a0d-4c52-9d3b-2f8e5a7c9012', 'Tacones Rojos', 'Koal',
   'Tacones rojos para dama, en punta y con diseño calado', 'https://images.pexels.com/photos/41065713/pexels-photo-41065713.jpeg?auto=compress&w=800', 169900, 40, TRUE)
ON CONFLICT DO NOTHING;
