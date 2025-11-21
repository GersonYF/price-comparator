-- init.sql - Script de inicialización de la base de datos

-- ============================================
-- CREAR TABLAS
-- ============================================

-- Tabla de supermercados
CREATE TABLE IF NOT EXISTS supermarkets (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    color VARCHAR(7) NOT NULL,
    location VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de categorías
CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de productos
CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    image VARCHAR(10) DEFAULT '📦',
    barcode VARCHAR(50) UNIQUE,
    brand VARCHAR(100),
    unit_size VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de precios (relación muchos a muchos entre productos y supermercados)
CREATE TABLE IF NOT EXISTS prices (
    id SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    supermarket_id INTEGER REFERENCES supermarkets(id) ON DELETE CASCADE,
    price DECIMAL(10, 2) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(product_id, supermarket_id)
);

-- Tabla de usuarios
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(100),
    password_hash VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP
);

-- Tabla de listas de compras
CREATE TABLE IF NOT EXISTS shopping_lists (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) DEFAULT 'Mi Lista',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de items en listas de compras
CREATE TABLE IF NOT EXISTS shopping_list_items (
    id SERIAL PRIMARY KEY,
    shopping_list_id INTEGER REFERENCES shopping_lists(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    quantity INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de historial de precios (para tracking de cambios)
CREATE TABLE IF NOT EXISTS price_history (
    id SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    supermarket_id INTEGER REFERENCES supermarkets(id) ON DELETE CASCADE,
    price DECIMAL(10, 2) NOT NULL,
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- ÍNDICES PARA MEJORAR RENDIMIENTO
-- ============================================

CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_name ON products(name);
CREATE INDEX idx_prices_product ON prices(product_id);
CREATE INDEX idx_prices_supermarket ON prices(supermarket_id);
CREATE INDEX idx_prices_active ON prices(is_active);
CREATE INDEX idx_shopping_lists_user ON shopping_lists(user_id);
CREATE INDEX idx_list_items_list ON shopping_list_items(shopping_list_id);
CREATE INDEX idx_price_history_date ON price_history(recorded_at);

-- ============================================
-- FUNCIONES Y TRIGGERS
-- ============================================

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para updated_at
CREATE TRIGGER update_supermarkets_updated_at BEFORE UPDATE ON supermarkets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_prices_updated_at BEFORE UPDATE ON prices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_shopping_lists_updated_at BEFORE UPDATE ON shopping_lists
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger para guardar historial de precios cuando cambia un precio
CREATE OR REPLACE FUNCTION save_price_history()
RETURNS TRIGGER AS $$
BEGIN
    IF (TG_OP = 'UPDATE' AND OLD.price != NEW.price) OR TG_OP = 'INSERT' THEN
        INSERT INTO price_history (product_id, supermarket_id, price)
        VALUES (NEW.product_id, NEW.supermarket_id, NEW.price);
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER price_history_trigger AFTER INSERT OR UPDATE ON prices
    FOR EACH ROW EXECUTE FUNCTION save_price_history();

-- ============================================
-- POBLAR DATOS INICIALES
-- ============================================

-- Insertar supermercados
INSERT INTO supermarkets (name, color, location) VALUES
('Exito', '#e31837', 'Calle 10 #5-20, Centro'),
('Carulla', '#00a651', 'Av. 15 #30-45, Norte'),
('Olimpica', '#0066cc', 'Cra 8 #12-34, Sur'),
('Jumbo', '#ff6b00', 'Centro Comercial Sur, Local 101'),
('D1', '#FFD700', 'Barrio Popular, Calle 20'),
('Ara', '#FF4500', 'Zona Industrial, Av. 30');

-- Insertar categorías
INSERT INTO categories (name, description) VALUES
('Granos', 'Arroz, frijoles, lentejas, pasta'),
('Lacteos', 'Leche, queso, yogurt, mantequilla'),
('Aceites', 'Aceites de cocina y vinagres'),
('Bebidas', 'Cafe, te, jugos, gaseosas'),
('Panaderia', 'Pan, tortillas, galletas'),
('Enlatados', 'Atun, sardinas, conservas'),
('Salsas', 'Salsas de tomate, mayonesa, aderezos'),
('Carnes', 'Pollo, res, cerdo, pescado'),
('Frutas', 'Frutas frescas y congeladas'),
('Verduras', 'Verduras frescas y congeladas'),
('Aseo', 'Productos de limpieza del hogar'),
('Higiene', 'Productos de higiene personal');

-- Insertar productos
INSERT INTO products (name, category_id, image, brand, unit_size) VALUES
-- Granos
('Arroz Diana', 1, '🍚', 'Diana', '500g'),
('Arroz Roa', 1, '🍚', 'Roa', '1kg'),
('Pasta Doria Espagueti', 1, '🍝', 'Doria', '500g'),
('Pasta Barilla', 1, '🍝', 'Barilla', '500g'),
('Frijol Cabecita Negra', 1, '🫘', 'Cabecita Negra', '500g'),
('Lenteja Verde', 1, '🟢', 'La Muñeca', '500g'),
('Azucar Manuelita', 1, '🧂', 'Manuelita', '1kg'),
('Azucar Incauca', 1, '🧂', 'Incauca', '1kg'),

-- Lacteos
('Leche Alpina Entera', 2, '🥛', 'Alpina', '1L'),
('Leche Colanta Deslactosada', 2, '🥛', 'Colanta', '1L'),
('Queso Campesino Alpina', 2, '🧀', 'Alpina', '500g'),
('Yogurt Alpina Griego', 2, '🥤', 'Alpina', '150g'),
('Mantequilla Alpina', 2, '🧈', 'Alpina', '250g'),
('Huevos AA', 2, '🥚', 'Kikes', '30 unidades'),
('Huevos AAA', 2, '🥚', 'Santa Anita', '30 unidades'),

-- Aceites
('Aceite Gourmet', 3, '🫗', 'Gourmet', '900ml'),
('Aceite Olimpo', 3, '🫗', 'Olimpo', '1L'),
('Aceite de Oliva Carbonell', 3, '🫒', 'Carbonell', '500ml'),
('Vinagre Blanco', 3, '🧪', 'Fruco', '500ml'),

-- Bebidas
('Cafe Aguila Roja', 4, '☕', 'Aguila Roja', '500g'),
('Cafe Sello Rojo', 4, '☕', 'Sello Rojo', '500g'),
('Chocolate Corona', 4, '🍫', 'Corona', '500g'),
('Te Lipton', 4, '🍵', 'Lipton', '25 bolsas'),
('Coca Cola', 4, '🥤', 'Coca Cola', '2L'),
('Agua Cristal', 4, '💧', 'Cristal', '600ml'),

-- Panaderia
('Pan Bimbo Integral', 5, '🍞', 'Bimbo', '450g'),
('Pan Bimbo Blanco', 5, '🍞', 'Bimbo', '450g'),
('Galletas Festival', 5, '🍪', 'Nestle', '300g'),
('Galletas Oreo', 5, '🍪', 'Oreo', '432g'),

-- Enlatados
('Atun Van Camps', 6, '🐟', 'Van Camps', '140g'),
('Atun Isabel', 6, '🐟', 'Isabel', '170g'),
('Sardinas La Campesina', 6, '🐟', 'La Campesina', '425g'),
('Maiz Gigante Verde', 6, '🌽', 'Gigante Verde', '340g'),

-- Salsas
('Salsa de Tomate Fruco', 7, '🍅', 'Fruco', '400g'),
('Mayonesa Fruco', 7, '🥫', 'Fruco', '500g'),
('Mayonesa Hellmanns', 7, '🥫', 'Hellmanns', '475g'),
('Salsa BBQ', 7, '🍖', 'Fruco', '380g'),

-- Carnes (precios referenciales)
('Pechuga de Pollo', 8, '🍗', 'Distraves', '1kg'),
('Carne Molida', 8, '🥩', 'Zenú', '500g'),
('Salchichas', 8, '🌭', 'Zenú', '500g'),

-- Aseo
('Jabon en Polvo Ariel', 11, '🧼', 'Ariel', '1kg'),
('Suavizante Suavitel', 11, '🧴', 'Suavitel', '900ml'),
('Limpiapisos Fabuloso', 11, '🧹', 'Fabuloso', '1L'),

-- Higiene
('Jabon de Baño Dove', 12, '🧼', 'Dove', '90g'),
('Shampoo Head & Shoulders', 12, '🧴', 'H&S', '375ml'),
('Crema Dental Colgate', 12, '🪥', 'Colgate', '150ml');

-- Insertar precios para cada producto en cada supermercado
-- Exito (id: 1)
INSERT INTO prices (product_id, supermarket_id, price) VALUES
(1, 1, 2500), (2, 1, 4800), (3, 1, 3800), (4, 1, 5200), (5, 1, 4500),
(6, 1, 3900), (7, 1, 3200), (8, 1, 3100), (9, 1, 4200), (10, 1, 4300),
(11, 1, 12500), (12, 1, 5800), (13, 1, 6200), (14, 1, 18900), (15, 1, 21500),
(16, 1, 8900), (17, 1, 10200), (18, 1, 22500), (19, 1, 3200), (20, 1, 12500),
(21, 1, 13800), (22, 1, 8900), (23, 1, 3500), (24, 1, 6800), (25, 1, 2800),
(26, 1, 5600), (27, 1, 5200), (28, 1, 3800), (29, 1, 5900), (30, 1, 3500),
(31, 1, 4200), (32, 1, 2800), (33, 1, 4100), (34, 1, 2800), (35, 1, 4500),
(36, 1, 5200), (37, 1, 18900), (38, 1, 8500), (39, 1, 4200), (40, 1, 18500),
(41, 1, 6800), (42, 1, 9200), (43, 1, 4800), (44, 1, 12800), (45, 1, 7200);

-- Carulla (id: 2)
INSERT INTO prices (product_id, supermarket_id, price) VALUES
(1, 2, 2650), (2, 2, 4950), (3, 2, 4000), (4, 2, 5400), (5, 2, 4700),
(6, 2, 4100), (7, 2, 3400), (8, 2, 3250), (9, 2, 4100), (10, 2, 4450),
(11, 2, 13200), (12, 2, 6000), (13, 2, 6400), (14, 2, 19500), (15, 2, 22000),
(16, 2, 9200), (17, 2, 10500), (18, 2, 23000), (19, 2, 3350), (20, 2, 12800),
(21, 2, 14200), (22, 2, 9200), (23, 2, 3650), (24, 2, 7000), (25, 2, 2900),
(26, 2, 5800), (27, 2, 5400), (28, 2, 4000), (29, 2, 6100), (30, 2, 3700),
(31, 2, 4400), (32, 2, 2900), (33, 2, 4300), (34, 2, 2900), (35, 2, 4700),
(36, 2, 5400), (37, 2, 19200), (38, 2, 8800), (39, 2, 4400), (40, 2, 19000),
(41, 2, 7000), (42, 2, 9500), (43, 2, 5000), (44, 2, 13200), (45, 2, 7500);

-- Olimpica (id: 3)
INSERT INTO prices (product_id, supermarket_id, price) VALUES
(1, 3, 2400), (2, 3, 4650), (3, 3, 3700), (4, 3, 5000), (5, 3, 4300),
(6, 3, 3750), (7, 3, 3100), (8, 3, 2950), (9, 3, 4300), (10, 3, 4200),
(11, 3, 12000), (12, 3, 5600), (13, 3, 6000), (14, 3, 18500), (15, 3, 21000),
(16, 3, 8750), (17, 3, 9900), (18, 3, 21800), (19, 3, 3100), (20, 3, 12300),
(21, 3, 13500), (22, 3, 8700), (23, 3, 3400), (24, 3, 6600), (25, 3, 2700),
(26, 3, 5500), (27, 3, 5000), (28, 3, 3700), (29, 3, 5700), (30, 3, 3400),
(31, 3, 4000), (32, 3, 2700), (33, 3, 3900), (34, 3, 2700), (35, 3, 4300),
(36, 3, 5000), (37, 3, 18200), (38, 3, 8200), (39, 3, 4000), (40, 3, 18000),
(41, 3, 6600), (42, 3, 9000), (43, 3, 4600), (44, 3, 12500), (45, 3, 7000);

-- Jumbo (id: 4)
INSERT INTO prices (product_id, supermarket_id, price) VALUES
(1, 4, 2550), (2, 4, 4850), (3, 4, 3900), (4, 4, 5300), (5, 4, 4600),
(6, 4, 4000), (7, 4, 3300), (8, 4, 3200), (9, 4, 4150), (10, 4, 4400),
(11, 4, 12800), (12, 4, 5900), (13, 4, 6300), (14, 4, 19200), (15, 4, 21800),
(16, 4, 9100), (17, 4, 10300), (18, 4, 22800), (19, 4, 3250), (20, 4, 12600),
(21, 4, 14000), (22, 4, 9000), (23, 4, 3600), (24, 4, 6900), (25, 4, 2850),
(26, 4, 5700), (27, 4, 5300), (28, 4, 3900), (29, 4, 6000), (30, 4, 3600),
(31, 4, 4300), (32, 4, 2850), (33, 4, 4200), (34, 4, 2850), (35, 4, 4600),
(36, 4, 5300), (37, 4, 19000), (38, 4, 8600), (39, 4, 4300), (40, 4, 18800),
(41, 4, 6900), (42, 4, 9300), (43, 4, 4900), (44, 4, 13000), (45, 4, 7300);

-- D1 (id: 5) - Generalmente más económico
INSERT INTO prices (product_id, supermarket_id, price) VALUES
(1, 5, 2300), (2, 5, 4500), (3, 5, 3600), (7, 5, 2900), (8, 5, 2850),
(9, 5, 4000), (14, 5, 17900), (20, 5, 11800), (21, 5, 13000), (25, 5, 2600),
(26, 5, 5300), (27, 5, 4900), (30, 5, 3200), (34, 5, 2600), (40, 5, 17500);

-- Ara (id: 6) - Similar a D1
INSERT INTO prices (product_id, supermarket_id, price) VALUES
(1, 6, 2350), (2, 6, 4550), (3, 6, 3650), (7, 6, 2950), (8, 6, 2900),
(9, 6, 4050), (14, 6, 18000), (20, 6, 11900), (21, 6, 13100), (25, 6, 2650),
(26, 6, 5350), (27, 6, 4950), (30, 6, 3250), (34, 6, 2650), (40, 6, 17600);

-- Insertar un usuario de prueba
INSERT INTO users (email, name, password_hash) VALUES
('usuario@ejemplo.com', 'Usuario Demo', '$2b$10$XQP5n9b9q.yZ6K9qBmJYJuKvC8RhL4zV5F6LnC7QP9zL5K9qBmJYJu');

-- Crear una lista de ejemplo
INSERT INTO shopping_lists (user_id, name) VALUES (1, 'Mercado Semanal');

-- Agregar algunos items a la lista
INSERT INTO shopping_list_items (shopping_list_id, product_id, quantity) VALUES
(1, 1, 2),  -- 2 paquetes de arroz
(1, 9, 1),  -- 1 leche
(1, 14, 1), -- 1 paquete de huevos
(1, 20, 1), -- 1 café
(1, 26, 1); -- 1 pan

-- ============================================
-- VISTAS ÚTILES
-- ============================================

-- Vista para ver todos los productos con sus precios
CREATE OR REPLACE VIEW products_with_prices AS
SELECT 
    p.id,
    p.name AS product_name,
    p.image,
    p.brand,
    p.unit_size,
    c.name AS category,
    s.name AS supermarket,
    s.color AS supermarket_color,
    pr.price,
    pr.is_active
FROM products p
LEFT JOIN categories c ON p.category_id = c.id
LEFT JOIN prices pr ON p.id = pr.product_id
LEFT JOIN supermarkets s ON pr.supermarket_id = s.id
WHERE pr.is_active = true
ORDER BY p.name, s.name;

-- Vista para encontrar el mejor precio por producto
CREATE OR REPLACE VIEW best_prices AS
SELECT 
    p.id AS product_id,
    p.name AS product_name,
    p.image,
    c.name AS category,
    MIN(pr.price) AS best_price,
    s.name AS best_supermarket,
    s.color AS supermarket_color
FROM products p
JOIN categories c ON p.category_id = c.id
JOIN prices pr ON p.id = pr.product_id
JOIN supermarkets s ON pr.supermarket_id = s.id
WHERE pr.is_active = true
GROUP BY p.id, p.name, p.image, c.name, s.name, s.color, pr.price
HAVING pr.price = MIN(pr.price)
ORDER BY p.name;

-- ============================================
-- DATOS DE EJEMPLO COMPLETOS
-- ============================================

COMMIT;
