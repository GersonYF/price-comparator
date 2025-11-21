// frontend/src/App.js
import React, { useState, useEffect } from 'react';
import { Search, ShoppingCart, TrendingDown, RefreshCw, Plus, X, Loader } from 'lucide-react';

const App = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [shoppingList, setShoppingList] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [view, setView] = useState('search');
  const [products, setProducts] = useState([]);
  const [supermarkets, setSupermarkets] = useState([]);
  const [categories, setCategories] = useState(['Todos']);
  const [loading, setLoading] = useState(false);
  const [comparison, setComparison] = useState(null);
  const [error, setError] = useState(null);

  // Usar variable de entorno para la URL de la API
  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

  // Cargar datos iniciales
  useEffect(() => {
    fetchProducts();
    fetchSupermarkets();
    fetchCategories();
  }, []);

  // Fetch de productos con filtros
  useEffect(() => {
    fetchProducts();
  }, [selectedCategory, searchTerm]);

  const fetchProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (selectedCategory !== 'Todos') params.append('category', selectedCategory);
      
      const response = await fetch(`${API_URL}/products?${params}`);
      const data = await response.json();
      
      if (data.success) {
        setProducts(data.data);
      } else {
        throw new Error(data.message || 'Error al cargar productos');
      }
    } catch (error) {
      console.error('Error al cargar productos:', error);
      setError('No se pudieron cargar los productos. Verifica que el backend esté corriendo.');
      // Fallback a datos locales si falla la API
      setProducts([
        { id: 1, name: 'Arroz Diana x 500g', category: 'Granos', image: '🍚', prices: { 1: 2500, 2: 2650, 3: 2400, 4: 2550 } },
        { id: 2, name: 'Aceite Gourmet x 900ml', category: 'Aceites', image: '🫗', prices: { 1: 8900, 2: 9200, 3: 8750, 4: 9100 } },
        { id: 3, name: 'Leche Alpina x 1L', category: 'Lacteos', image: '🥛', prices: { 1: 4200, 2: 4100, 3: 4300, 4: 4150 } },
        { id: 4, name: 'Pan Bimbo Integral', category: 'Panaderia', image: '🍞', prices: { 1: 5600, 2: 5800, 3: 5500, 4: 5700 } }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const fetchSupermarkets = async () => {
    try {
      const response = await fetch(`${API_URL}/supermarkets`);
      const data = await response.json();
      
      if (data.success) {
        setSupermarkets(data.data);
      }
    } catch (error) {
      console.error('Error al cargar supermercados:', error);
      setSupermarkets([
        { id: 1, name: 'Exito', color: '#e31837' },
        { id: 2, name: 'Carulla', color: '#00a651' },
        { id: 3, name: 'Olimpica', color: '#0066cc' },
        { id: 4, name: 'Jumbo', color: '#ff6b00' }
      ]);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch(`${API_URL}/categories`);
      const data = await response.json();
      
      if (data.success) {
        setCategories(data.data);
      }
    } catch (error) {
      console.error('Error al cargar categorías:', error);
      setCategories(['Todos', 'Granos', 'Lacteos', 'Aceites', 'Bebidas', 'Panaderia']);
    }
  };

  const comparePrecios = async () => {
    if (shoppingList.length === 0) return;
    
    setLoading(true);
    setError(null);
    try {
      const items = shoppingList.map(item => ({
        productId: item.id,
        quantity: item.quantity
      }));
      
      const response = await fetch(`${API_URL}/compare`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ items })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setComparison(data.data);
        setView('comparison');
      } else {
        throw new Error(data.message || 'Error al comparar precios');
      }
    } catch (error) {
      console.error('Error al comparar precios:', error);
      setError('Error al comparar precios. Intentando cálculo local...');
      // Fallback a cálculo local
      calculateLocalComparison();
    } finally {
      setLoading(false);
    }
  };

  const calculateLocalComparison = () => {
    const comparisonData = supermarkets.map(supermarket => {
      const total = shoppingList.reduce((sum, item) => 
        sum + (item.prices[supermarket.id] * item.quantity), 0
      );
      
      return {
        supermarketId: supermarket.id,
        supermarketName: supermarket.name,
        total,
        itemCount: shoppingList.length
      };
    });
    
    comparisonData.sort((a, b) => a.total - b.total);
    
    const cheapest = comparisonData[0].total;
    const mostExpensive = comparisonData[comparisonData.length - 1].total;
    const savings = mostExpensive - cheapest;
    
    setComparison({
      comparison: comparisonData,
      cheapest: comparisonData[0],
      savings,
      savingsPercentage: ((savings / mostExpensive) * 100).toFixed(2)
    });
    
    setView('comparison');
  };

  const getBestPrice = (prices) => {
    return Math.min(...Object.values(prices));
  };

  const getBestSupermarket = (prices) => {
    const minPrice = getBestPrice(prices);
    const supermarketId = Object.keys(prices).find(key => prices[key] === minPrice);
    return supermarkets.find(s => s.id === parseInt(supermarketId));
  };

  const addToList = (product) => {
    if (!shoppingList.find(item => item.id === product.id)) {
      setShoppingList([...shoppingList, { ...product, quantity: 1 }]);
    }
  };

  const removeFromList = (productId) => {
    setShoppingList(shoppingList.filter(item => item.id !== productId));
  };

  const updateQuantity = (productId, delta) => {
    setShoppingList(shoppingList.map(item => 
      item.id === productId 
        ? { ...item, quantity: Math.max(1, item.quantity + delta) }
        : item
    ));
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(price);
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="bg-gradient-to-r from-green-500 to-green-600 text-white p-4 shadow-lg sticky top-0 z-10">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-2xl font-bold">Comparador de Precios</h1>
          <button 
            onClick={fetchProducts}
            className="p-2 hover:bg-green-600 rounded-full transition-colors"
            title="Actualizar datos"
          >
            <RefreshCw size={20} />
          </button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-3 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Buscar productos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-300"
          />
        </div>
      </div>

      {error && (
        <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 mx-4 mt-4">
          <p className="text-sm">{error}</p>
        </div>
      )}

      <div className="bg-white p-3 shadow-sm overflow-x-auto">
        <div className="flex gap-2 min-w-max">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat 
                  ? 'bg-green-500 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading && view === 'search' && (
        <div className="flex justify-center items-center py-12">
          <Loader className="animate-spin text-green-500" size={40} />
        </div>
      )}

      {view === 'search' && !loading && (
        <div className="p-4 space-y-3">
          {products.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <p>No se encontraron productos</p>
            </div>
          ) : (
            products.map(product => {
              const bestSuper = getBestSupermarket(product.prices);
              const bestPrice = getBestPrice(product.prices);
              
              return (
                <div key={product.id} className="bg-white rounded-lg shadow-sm p-4">
                  <div className="flex items-start gap-3">
                    <div className="text-4xl">{product.image}</div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800">{product.name}</h3>
                      <p className="text-sm text-gray-500">{product.category}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-lg font-bold text-green-600">
                          {formatPrice(bestPrice)}
                        </span>
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                          Mejor en {bestSuper?.name || 'N/A'}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {supermarkets.map(supermarket => (
                          <span key={supermarket.id} className="text-xs text-gray-600">
                            {supermarket.name}: {formatPrice(product.prices[supermarket.id] || 0)}
                          </span>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={() => addToList(product)}
                      className="bg-green-500 text-white p-2 rounded-lg hover:bg-green-600 transition-colors"
                    >
                      <Plus size={20} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {view === 'list' && (
        <div className="p-4">
          <h2 className="text-xl font-bold mb-4">Mi Lista de Compras</h2>
          {shoppingList.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <ShoppingCart size={48} className="mx-auto mb-3 opacity-50" />
              <p>Tu lista esta vacia</p>
            </div>
          ) : (
            <div className="space-y-3">
              {shoppingList.map(item => (
                <div key={item.id} className="bg-white rounded-lg shadow-sm p-4">
                  <div className="flex items-center gap-3">
                    <div className="text-3xl">{item.image}</div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-sm">{item.name}</h3>
                      <div className="flex items-center gap-3 mt-2">
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center"
                        >
                          -
                        </button>
                        <span className="font-semibold">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <button
                      onClick={() => removeFromList(item.id)}
                      className="text-red-500 p-2"
                    >
                      <X size={20} />
                    </button>
                  </div>
                </div>
              ))}
              <button
                onClick={comparePrecios}
                disabled={loading}
                className="w-full bg-green-500 text-white py-3 rounded-lg font-semibold hover:bg-green-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader className="animate-spin" size={20} />
                    Comparando...
                  </>
                ) : (
                  'Comparar Precios Totales'
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {view === 'comparison' && comparison && (
        <div className="p-4">
          <button
            onClick={() => setView('list')}
            className="text-green-600 mb-4 flex items-center gap-2"
          >
            ← Volver a la lista
          </button>
          
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
            <h3 className="font-bold text-green-800 mb-2">💰 Ahorro Potencial</h3>
            <p className="text-2xl font-bold text-green-600">{formatPrice(comparison.savings)}</p>
            <p className="text-sm text-gray-600">
              ({comparison.savingsPercentage}% de ahorro comprando en {comparison.cheapest.supermarketName})
            </p>
          </div>
          
          <h2 className="text-xl font-bold mb-4">Comparacion Total</h2>
          <div className="space-y-3">
            {comparison.comparison.map((item, index) => {
              const supermarket = supermarkets.find(s => s.id === item.supermarketId);
              const isLowest = index === 0;
              
              return (
                <div 
                  key={item.supermarketId} 
                  className={`bg-white rounded-lg shadow-sm p-4 ${isLowest ? 'ring-2 ring-green-500' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-lg" style={{ color: supermarket?.color }}>
                        {item.supermarketName}
                      </h3>
                      {isLowest && (
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full inline-block mt-1">
                          <TrendingDown size={12} className="inline" /> Mas economico
                        </span>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold">{formatPrice(item.total)}</p>
                      <p className="text-sm text-gray-500">{item.itemCount} productos</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg">
        <div className="flex justify-around">
          <button
            onClick={() => setView('search')}
            className={`flex-1 py-4 flex flex-col items-center gap-1 ${
              view === 'search' ? 'text-green-600' : 'text-gray-400'
            }`}
          >
            <Search size={24} />
            <span className="text-xs">Buscar</span>
          </button>
          <button
            onClick={() => setView('list')}
            className={`flex-1 py-4 flex flex-col items-center gap-1 relative ${
              view === 'list' ? 'text-green-600' : 'text-gray-400'
            }`}
          >
            <ShoppingCart size={24} />
            {shoppingList.length > 0 && (
              <span className="absolute top-2 right-1/4 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {shoppingList.length}
              </span>
            )}
            <span className="text-xs">Mi Lista</span>
          </button>
          <button
            onClick={() => shoppingList.length > 0 && comparePrecios()}
            className={`flex-1 py-4 flex flex-col items-center gap-1 ${
              view === 'comparison' ? 'text-green-600' : 'text-gray-400'
            } ${shoppingList.length === 0 ? 'opacity-50' : ''}`}
            disabled={shoppingList.length === 0}
          >
            <TrendingDown size={24} />
            <span className="text-xs">Comparar</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default App;
