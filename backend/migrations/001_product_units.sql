USE farmdirect_db;

ALTER TABLE products
  ADD COLUMN unit VARCHAR(20) NOT NULL DEFAULT 'kg' AFTER price;

ALTER TABLE order_items
  ADD COLUMN unit VARCHAR(20) NOT NULL DEFAULT 'kg' AFTER quantity;
