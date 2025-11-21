const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Configuración de PostgreSQL
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'priceapp',
  password: process.env.DB_PASSWORD || 'priceapp123',
  database: process.env.DB_NAME || 'price_comparator',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Verificar conexión a la base de datos
pool.on('connect', () => {
  console.log('✅ Conectado a PostgreSQL');
});

pool.on('error', (err) => {
  console.error('❌ Error en PostgreSQL:', err);
});

// Middleware
app.use(cors());
app.use(express.json());

// Middleware para logging
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// ============== RUTAS DE PRODUCTOS ==============

// GET /api/products - Obtener productos con filtros
app.get('/api/products', async (req, res) => {
  try {
    const { search, category } = req.query;
    
    let query = `
      SELECT 
        p.id,
        p.name,
        p.image,
        p.brand,
        p.unit_size,
        c.name as category,
        COALESCE(
          json_object_agg(pr.supermarket_id, pr.price) FILTER (WHERE pr.supermarket_id IS NOT NULL),
          '{}'::json
        ) as prices
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN prices pr ON p.id = pr.product_id AND pr.is_active = true
      WHERE 1=1
    `;
    
    const params = [];
    
    if (search) {
      params.push(`%${search}%`);
      query += ` AND p.name ILIKE ${params.length}`;
    }
    
    if (category && category !== 'Todos') {
      params.push(category);
      query += ` AND c.name = ${params.length}`;
    }
    
    query += ` GROUP BY p.id, p.name, p.image, p.brand, p.unit_size, c.name ORDER BY p.name`;
    
    const result = await pool.query(query, params);
    
    res.json({
      success: true,
      data: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Error al obtener productos:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener productos',
      error: error.message
    });
  }
});

// GET /api/products/:id - Obtener producto por ID
app.get('/api/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = `
      SELECT 
        p.id,
        p.name,
        p.image,
        p.brand,
        p.unit_size,
        p.barcode,
        c.name as category,
        COALESCE(
          json_object_agg(pr.supermarket_id, pr.price) FILTER (WHERE pr.supermarket_id IS NOT NULL),
          '{}'::json
        ) as prices
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN prices pr ON p.id = pr.product_id AND pr.is_active = true
      WHERE p.id = $1
      GROUP BY p.id, p.name, p.image, p.brand, p.unit_size, p.barcode, c.name
    `;
    
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error al obtener producto:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener producto',
      error: error.message
    });
  }
});

// POST /api/products - Crear nuevo producto
app.post('/api/products', async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { name, category, image, brand, unit_size, prices } = req.body;
    
    // Obtener category_id
    const categoryResult = await client.query(
      'SELECT id FROM categories WHERE name = $1',
      [category]
    );
    
    if (categoryResult.rows.length === 0) {
      throw new Error('Categoría no encontrada');
    }
    
    const categoryId = categoryResult.rows[0].id;
    
    // Insertar producto
    const productResult = await client.query(
      `INSERT INTO products (name, category_id, image, brand, unit_size)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [name, categoryId, image || '📦', brand, unit_size]
    );
    
    const productId = productResult.rows[0].id;
    
    // Insertar precios
    if (prices) {
      for (const [supermarketId, price] of Object.entries(prices)) {
        await client.query(
          'INSERT INTO prices (product_id, supermarket_id, price) VALUES ($1, $2, $3)',
          [productId, supermarketId, price]
        );
      }
    }
    
    await client.query('COMMIT');
    
    res.status(201).json({
      success: true,
      data: productResult.rows[0],
      message: 'Producto creado exitosamente'
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al crear producto:', error);
    res.status(500).json({
      success: false,
      message: 'Error al crear producto',
      error: error.message
    });
  } finally {
    client.release();
  }
});

// PUT /api/products/:id/prices - Actualizar precios de un producto
app.put('/api/products/:id/prices', async (req, res) => {
  try {
    const { id } = req.params;
    const { prices } = req.body; // { supermarketId: price }
    
    for (const [supermarketId, price] of Object.entries(prices)) {
      await pool.query(
        `INSERT INTO prices (product_id, supermarket_id, price)
         VALUES ($1, $2, $3)
         ON CONFLICT (product_id, supermarket_id)
         DO UPDATE SET price = $3, updated_at = CURRENT_TIMESTAMP`,
        [id, supermarketId, price]
      );
    }
    
    res.json({
      success: true,
      message: 'Precios actualizados'
    });
  } catch (error) {
    console.error('Error al actualizar precios:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar precios',
      error: error.message
    });
  }
});

// ============== RUTAS DE SUPERMERCADOS ==============

app.get('/api/supermarkets', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM supermarkets ORDER BY name');
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error al obtener supermercados:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener supermercados',
      error: error.message
    });
  }
});

// ============== RUTAS DE CATEGORÍAS ==============

app.get('/api/categories', async (req, res) => {
  try {
    const result = await pool.query('SELECT name FROM categories ORDER BY name');
    const categories = ['Todos', ...result.rows.map(row => row.name)];
    
    res.json({
      success: true,
      data: categories
    });
  } catch (error) {
    console.error('Error al obtener categorías:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener categorías',
      error: error.message
    });
  }
});

// ============== RUTAS DE COMPARACIÓN ==============

app.post('/api/compare', async (req, res) => {
  try {
    const { items } = req.body; // [{ productId, quantity }]
    
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Se requiere un array de items válido'
      });
    }
    
    // Obtener todos los supermercados
    const supermarketsResult = await pool.query('SELECT id, name FROM supermarkets');
    const supermarkets = supermarketsResult.rows;
    
    const comparison = [];
    
    for (const supermarket of supermarkets) {
      let total = 0;
      
      for (const item of items) {
        const priceResult = await pool.query(
          'SELECT price FROM prices WHERE product_id = $1 AND supermarket_id = $2 AND is_active = true',
          [item.productId, supermarket.id]
        );
        
        if (priceResult.rows.length > 0) {
          total += priceResult.rows[0].price * item.quantity;
        }
      }
      
      comparison.push({
        supermarketId: supermarket.id,
        supermarketName: supermarket.name,
        total: parseFloat(total.toFixed(2)),
        itemCount: items.length
      });
    }
    
    // Ordenar por precio
    comparison.sort((a, b) => a.total - b.total);
    
    // Calcular ahorro
    const cheapest = comparison[0].total;
    const mostExpensive = comparison[comparison.length - 1].total;
    const savings = mostExpensive - cheapest;
    
    res.json({
      success: true,
      data: {
        comparison,
        cheapest: comparison[0],
        savings: parseFloat(savings.toFixed(2)),
        savingsPercentage: ((savings / mostExpensive) * 100).toFixed(2)
      }
    });
  } catch (error) {
    console.error('Error al comparar precios:', error);
    res.status(500).json({
      success: false,
      message: 'Error al comparar precios',
      error: error.message
    });
  }
});

// ============== RUTAS DE ESTADÍSTICAS ==============

app.get('/api/stats', async (req, res) => {
  try {
    const productsCount = await pool.query('SELECT COUNT(*) FROM products');
    const supermarketsCount = await pool.query('SELECT COUNT(*) FROM supermarkets');
    const categoriesCount = await pool.query('SELECT COUNT(*) FROM categories');
    const usersCount = await pool.query('SELECT COUNT(*) FROM users');
    
    res.json({
      success: true,
      data: {
        totalProducts: parseInt(productsCount.rows[0].count),
        totalSupermarkets: parseInt(supermarketsCount.rows[0].count),
        totalCategories: parseInt(categoriesCount.rows[0].count),
        activeUsers: parseInt(usersCount.rows[0].count)
      }
    });
  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener estadísticas',
      error: error.message
    });
  }
});

// ============== RUTA DE SALUD ==============

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      success: true,
      message: 'API y base de datos funcionando correctamente',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      message: 'Error de conexión a la base de datos',
      error: error.message
    });
  }
});

// ============== MANEJO DE ERRORES ==============

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Ruta no encontrada'
  });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Error interno del servidor',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// ============== INICIAR SERVIDOR ==============

app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📊 API disponible en http://localhost:${PORT}/api`);
  console.log(`✅ Health check: http://localhost:${PORT}/api/health`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM recibido, cerrando servidor...');
  pool.end(() => {
    console.log('Pool de PostgreSQL cerrado');
    process.exit(0);
  });
});

module.exports = app;
