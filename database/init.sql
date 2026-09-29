CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
    category VARCHAR(80) NOT NULL,
    image_url TEXT,
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0)
);

INSERT INTO products (name, description, price, category, image_url, stock)
VALUES
('Figurine L’Orc', 'Figurine exclusive Evil Ed.', 39.90, 'Figurines', 'https://placehold.co/600x400?text=L%27Orc', 12),
('Blu-ray - Riflesso', 'Édition restaurée collector.', 24.90, 'Blu-ray', 'https://placehold.co/600x400?text=Blu-ray', 8),
('Jeu de société Horreur', 'Jeu de plateau pour passionnés.', 44.90, 'Jeux', 'https://placehold.co/600x400?text=Jeu', 15);
