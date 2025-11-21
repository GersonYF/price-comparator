# Comparador de Precios de Supermercados

Martin Garcia
Simon Garcia
Sebastian Ortiz
Gerson Yarce Franco

Aplicación web para comparar precios de productos entre diferentes cadenas de supermercados en Colombia. Permite a los usuarios crear listas de compras y determinar en qué supermercado les conviene realizar sus compras para maximizar el ahorro.

## Tabla de Contenidos

- [Descripción](#descripción)
- [Características](#características)
- [Tecnologías Utilizadas](#tecnologías-utilizadas)
- [Arquitectura](#arquitectura)
- [Requisitos Previos](#requisitos-previos)
- [Instalación](#instalación)
- [Uso](#uso)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Base de Datos](#base-de-datos)
- [API Endpoints](#api-endpoints)
- [Problemas Comunes](#problemas-comunes)
- [Autor](#autor)

## Descripción

Este proyecto es una aplicación web mobile-first que permite a los usuarios comparar precios de productos de supermercado entre diferentes cadenas comerciales. La aplicación ayuda a los consumidores a tomar decisiones informadas sobre dónde realizar sus compras para obtener el mejor precio.

El sistema incluye información de 6 supermercados principales en Colombia (Éxito, Carulla, Olímpica, Jumbo, D1 y Ara) con más de 45 productos comunes.

## Características

- Búsqueda de productos por nombre
- Filtrado por categorías (Granos, Lácteos, Aceites, Bebidas, etc.)
- Comparación automática de precios entre supermercados
- Creación de listas de compras personalizadas
- Cálculo del total por supermercado
- Identificación del supermercado más económico
- Cálculo de ahorro potencial
- Diseño responsive optimizado para dispositivos móviles

## Tecnologías Utilizadas

### Frontend
- React 18.2
- Tailwind CSS
- Lucide React (iconos)
- Nginx (servidor web en producción)

### Backend
- Node.js 18
- Express.js 4.x
- PostgreSQL 15
- pg (node-postgres)

### DevOps
- Docker
- Docker Compose

## Arquitectura

La aplicación sigue una arquitectura de tres capas:

1. **Frontend (React + Nginx)**: Interfaz de usuario construida con React, servida por Nginx en producción
2. **Backend (Node.js + Express)**: API REST que maneja la lógica de negocio
3. **Base de Datos (PostgreSQL)**: Almacenamiento persistente de productos, precios y usuarios

Todos los componentes están containerizados usando Docker para facilitar el despliegue.

## Requisitos Previos

Antes de instalar el proyecto, asegúrate de tener instalado:

- Docker Desktop (Windows/Mac) o Docker Engine (Linux)
- Git
- Un editor de código (VS Code, Sublime Text, etc.)

Verificar instalación de Docker:
```bash
docker --version
docker-compose --version
```

## Instalación

### 1. Clonar el repositorio

```bash
git clone https://github.com/tuusuario/price-comparator.git
cd price-comparator
```

### 2. Estructura de archivos

Crear la siguiente estructura de carpetas y archivos:

```
price-comparator/
├── docker-compose.yml
├── init.sql
├── .env
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   └── server.js
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    ├── .dockerignore
    ├── .env
    ├── public/
    │   ├── index.html
    │   └── manifest.json
    └── src/
        ├── index.js
        ├── index.css
        └── App.js
```

### 3. Configurar variables de entorno

Crear el archivo `.env` en la raíz del proyecto:

```env
NODE_ENV=production
PORT=3001
DB_HOST=db
DB_PORT=5432
DB_USER=priceapp
DB_PASSWORD=priceapp123
DB_NAME=price_comparator
```

Crear el archivo `frontend/.env`:

```env
REACT_APP_API_URL=http://localhost:3001/api
```

### 4. Construir y ejecutar los contenedores

```bash
docker-compose up --build
```

Este comando:
- Descarga las imágenes necesarias
- Construye los contenedores del backend y frontend
- Inicializa la base de datos con los datos de prueba
- Levanta todos los servicios

### 5. Verificar que todo funciona

Abrir el navegador en:
- Frontend: http://localhost:3000
- API Backend: http://localhost:3001/api/health
- Productos: http://localhost:3001/api/products

## Uso

### Buscar productos

1. Abrir la aplicación en http://localhost:3000
2. Usar la barra de búsqueda para encontrar productos
3. Filtrar por categoría usando los botones superiores
4. Ver los precios en diferentes supermercados

### Crear lista de compras

1. Hacer clic en el botón "+" junto a cada producto para agregarlo a la lista
2. Navegar a "Mi Lista" usando el menú inferior
3. Ajustar las cantidades con los botones +/-
4. Hacer clic en "Comparar Precios Totales"

### Ver comparación

La aplicación mostrará:
- El total en cada supermercado
- El supermercado más económico (destacado en verde)
- El ahorro potencial en pesos y porcentaje

## Estructura del Proyecto

### Backend (server.js)

El servidor Express proporciona los siguientes módulos:

- Configuración de conexión a PostgreSQL
- Middleware CORS y JSON
- Rutas RESTful para productos, supermercados, categorías
- Endpoint de comparación de precios
- Manejo de errores centralizado

### Frontend (App.js)

Componente principal de React que incluye:

- Estado para productos, lista de compras y vista actual
- Hooks para cargar datos del backend
- Funciones para agregar/quitar productos
- Lógica de comparación de precios
- Interfaz responsive con navegación inferior

### Base de Datos (init.sql)

Script SQL que crea:

- 8 tablas (productos, precios, supermercados, categorías, usuarios, listas)
- Índices para optimizar consultas
- Triggers para auditoría
- Datos de prueba (45 productos, 6 supermercados, 270+ precios)

## Base de Datos

### Modelo de Datos

Las principales entidades son:

**supermarkets**: Información de las cadenas de supermercados
- id, name, color, location

**categories**: Categorías de productos
- id, name, description

**products**: Catálogo de productos
- id, name, category_id, image, brand, unit_size

**prices**: Precios de productos por supermercado
- id, product_id, supermarket_id, price, is_active

**users**: Usuarios registrados
- id, email, name, password_hash

**shopping_lists**: Listas de compras de usuarios
- id, user_id, name, is_active

**shopping_list_items**: Items en las listas
- id, shopping_list_id, product_id, quantity

**price_history**: Historial de cambios de precios
- id, product_id, supermarket_id, price, recorded_at

### Consultas útiles

Ver todos los productos con precios:
```sql
SELECT * FROM products_with_prices LIMIT 10;
```

Ver mejores precios:
```sql
SELECT * FROM best_prices;
```

Buscar un producto:
```sql
SELECT * FROM products WHERE name ILIKE '%arroz%';
```

## API Endpoints

### Productos

**GET /api/products**
- Descripción: Obtiene lista de productos con precios
- Query params: search (string), category (string)
- Respuesta: JSON con array de productos

**GET /api/products/:id**
- Descripción: Obtiene un producto específico
- Respuesta: JSON con detalles del producto

**POST /api/products**
- Descripción: Crea un nuevo producto
- Body: { name, category, image, brand, unit_size, prices }

**PUT /api/products/:id/prices**
- Descripción: Actualiza precios de un producto
- Body: { prices: { supermarketId: price } }

### Supermercados

**GET /api/supermarkets**
- Descripción: Lista todos los supermercados
- Respuesta: JSON con array de supermercados

### Categorías

**GET /api/categories**
- Descripción: Lista todas las categorías
- Respuesta: JSON con array de nombres de categorías

### Comparación

**POST /api/compare**
- Descripción: Compara precios de una lista de productos
- Body: { items: [{ productId, quantity }] }
- Respuesta: Comparación con totales por supermercado y ahorro

### Sistema

**GET /api/health**
- Descripción: Verifica estado del servidor y base de datos
- Respuesta: { success: true, message, timestamp }

**GET /api/stats**
- Descripción: Estadísticas generales del sistema
- Respuesta: Contadores de productos, supermercados, etc.

## Problemas Comunes

### Docker no inicia

Verificar que Docker Desktop esté corriendo:
```bash
docker ps
```

Si no funciona, reiniciar Docker Desktop.

### Error "database priceapp does not exist"

El healthcheck está buscando la base de datos incorrecta. Verificar en docker-compose.yml:
```yaml
healthcheck:
  test: ["CMD-SHELL", "pg_isready -U priceapp -d price_comparator"]
```

### Error 500 al cargar productos

Verificar logs del backend:
```bash
docker-compose logs backend
```

Reconstruir contenedores:
```bash
docker-compose down
docker-compose up --build
```

### Puerto 5432 ya está en uso

Si tienes PostgreSQL instalado localmente, cambiar el puerto en docker-compose.yml:
```yaml
ports:
  - "5433:5432"
```

### Frontend no se conecta al backend

Verificar la variable de entorno en frontend/.env:
```env
REACT_APP_API_URL=http://localhost:3001/api
```

### Resetear todo

Para empezar de cero:
```bash
docker-compose down -v
docker-compose up --build
```

## Comandos útiles

Ver logs de todos los servicios:
```bash
docker-compose logs -f
```

Ver logs solo del backend:
```bash
docker-compose logs -f backend
```

Acceder a la base de datos:
```bash
docker exec -it price_comparator_db psql -U priceapp -d price_comparator
```

Detener servicios:
```bash
docker-compose stop
```

Eliminar contenedores y volúmenes:
```bash
docker-compose down -v
```

Reconstruir un servicio específico:
```bash
docker-compose build backend
docker-compose up backend
```

## Mejoras Futuras

- Autenticación de usuarios con JWT
- Historial de precios con gráficos
- Geolocalización para mostrar sucursales cercanas
- Escaneo de códigos de barras
- Notificaciones push de ofertas
- Modo offline con Service Workers
- Panel de administración para gestionar productos
- Exportar lista de compras a PDF
- Integración con APIs oficiales de supermercados

## Licencia

Este proyecto fue desarrollado con fines educativos.

## Autor

Proyecto desarrollado como parte del curso de Desarrollo Web
Universidad Autonoma de Occidente - 2025