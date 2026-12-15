import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  INITIAL_PRODUCTS,
  INITIAL_BATCHES,
  INITIAL_DRIVERS,
  INITIAL_ORDERS,
  INITIAL_INVENTORY,
  INITIAL_PURCHASES,
  INITIAL_EXPENSES,
  INITIAL_CUSTOMERS,
  FARM_SETTINGS
} from '../data/initialData';
import { STORE_CATEGORIES } from '../components/customer/CategoryComingSoon';
import { API_BASE_URL, apiRequest, clearAuthToken, getAuthToken } from '../utils/api';

const FarmContext = createContext();

const STORAGE_KEYS = {
  ORDERS: 'tvf_orders',
  PRODUCTS: 'tvf_products',
  CATEGORIES: 'tvf_categories',
  INVENTORY_CATEGORIES: 'tvf_inventory_categories',
  AUTH_USER: 'tvf_auth_user',
  BATCHES: 'tvf_batches',
  INVENTORY: 'tvf_inventory',
  PURCHASES: 'tvf_purchases',
  EXPENSES: 'tvf_expenses',
  DRIVERS: 'tvf_drivers',
  CUSTOMERS: 'tvf_customers',
  SETTINGS: 'tvf_settings',
  CART: 'tvf_cart'
};

const getStorageItem = (key, fallback) => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch (e) {
    console.warn(`Error reading localStorage for ${key}:`, e);
    return fallback;
  }
};

const setStorageItem = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn(`Error writing localStorage for ${key}:`, e);
  }
};

// Valid dashboard menu routes
const VALID_ADMIN_MODULES = [
  'dashboard',
  'orders',
  'products',
  'inventory',
  'batches',
  'purchases',
  'expenses',
  'reports',
  'customers',
  'drivers',
  'delivery',
  'settings'
];

export const FarmProvider = ({ children }) => {
  // Resolve initial route from browser URL for landing, login, storefront and dashboard menus
  const getInitialRoute = () => {
    try {
      if (typeof window !== 'undefined') {
        let path = window.location.pathname.toLowerCase();
        // Support hash-based fallback (e.g. /#shop or /#login)
        if ((path === '/' || path === '') && window.location.hash) {
          const hash = window.location.hash.replace('#', '').toLowerCase();
          if (['shop', 'tracking', 'about', 'contact', 'checkout', 'login', 'admin', 'delivery', 'driver'].includes(hash)) {
            path = '/' + hash;
          }
        }

        // 1. Dedicated Login Route
        if (path === '/login' || path === '/signin') {
          return { role: 'login', customerView: 'login', adminModule: 'dashboard' };
        }

        // 2. Admin Operational Dashboard Routes
        if (path.startsWith('/admin')) {
          const parts = path.split('/').filter(Boolean);
          const module = parts[1];
          return {
            role: 'admin',
            customerView: 'home',
            adminModule: VALID_ADMIN_MODULES.includes(module) ? module : 'dashboard'
          };
        }

        // 3. Logistics & Driver Portals
        if (path === '/delivery' || path === '/dispatch') {
          return { role: 'delivery', customerView: 'home', adminModule: 'delivery' };
        }
        if (path === '/driver') {
          return { role: 'driver', customerView: 'home', adminModule: 'dashboard' };
        }

        // 4. Landing Page & Customer Storefront Views
        if (path === '/shop' || path === '/store' || path === '/cuts' || path === '/products') {
          return { role: 'customer', customerView: 'shop', adminModule: 'dashboard' };
        }
        if (path === '/tracking' || path === '/track') {
          return { role: 'customer', customerView: 'tracking', adminModule: 'dashboard' };
        }
        if (path === '/about') {
          return { role: 'customer', customerView: 'about', adminModule: 'dashboard' };
        }
        if (path === '/contact') {
          return { role: 'customer', customerView: 'contact', adminModule: 'dashboard' };
        }
        if (path === '/checkout') {
          return { role: 'customer', customerView: 'checkout', adminModule: 'dashboard' };
        }
      }
    } catch (e) {
      console.warn('Error reading initial route:', e);
    }
    return { role: 'customer', customerView: 'home', adminModule: 'dashboard' };
  };

  const initialRoute = getInitialRoute();

  // Navigation & Subsystem Modes
  const [currentRole, setCurrentRole] = useState(initialRoute.role); // 'customer' | 'admin' | 'delivery' | 'driver' | 'login'
  const [customerView, setCustomerView] = useState(initialRoute.customerView || 'home'); // 'home' | 'shop' | 'about' | 'contact' | 'tracking' | 'checkout' | 'login'
  const [adminModule, setAdminModule] = useState(initialRoute.adminModule); // 'dashboard' | 'orders' | 'products' | 'inventory' | 'batches' | 'purchases' | 'expenses' | 'reports' | 'customers' | 'drivers' | 'delivery' | 'settings'
  const [activeDriverId, setActiveDriverId] = useState('drv-1');
  const [trackingOrderId, setTrackingOrderId] = useState('TVF-84920');
  const [driverSource, setDriverSource] = useState('login'); // 'login' | 'admin'
  const [authUser, setAuthUser] = useState(() => getStorageItem(STORAGE_KEYS.AUTH_USER, null));

  // Synchronize routes with browser URL for landing page, login page, store views, and dashboard menus
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        let targetPath = '/';

        if (currentRole === 'login' || customerView === 'login') {
          targetPath = '/login';
        } else if (currentRole === 'admin') {
          targetPath = `/admin/${adminModule}`;
        } else if (currentRole === 'delivery') {
          targetPath = '/delivery';
        } else if (currentRole === 'driver') {
          targetPath = '/driver';
        } else if (currentRole === 'customer') {
          if (customerView === 'shop') {
            targetPath = '/shop';
          } else if (customerView === 'tracking') {
            targetPath = '/tracking';
          } else if (customerView === 'about') {
            targetPath = '/about';
          } else if (customerView === 'contact') {
            targetPath = '/contact';
          } else if (customerView === 'checkout') {
            targetPath = '/checkout';
          } else {
            targetPath = '/';
          }
        }

        if (window.location.pathname.toLowerCase() !== targetPath) {
          window.history.pushState(null, '', targetPath);
        }
      }
    } catch (e) {
      console.warn('Error synchronizing route URL:', e);
    }
  }, [currentRole, customerView, adminModule]);

  // Handle browser Back / Forward buttons for landing page, login page, and dashboard menus
  useEffect(() => {
    const handlePopState = () => {
      try {
        if (typeof window !== 'undefined') {
          const path = window.location.pathname.toLowerCase();

          if (path === '/login' || path === '/signin') {
            setCurrentRole('login');
            setCustomerView('login');
          } else if (path.startsWith('/admin')) {
            const parts = path.split('/').filter(Boolean);
            const module = parts[1];
            setCurrentRole('admin');
            setCustomerView('home');
            setAdminModule(VALID_ADMIN_MODULES.includes(module) ? module : 'dashboard');
          } else if (path === '/delivery' || path === '/dispatch') {
            setCurrentRole('delivery');
            setCustomerView('home');
          } else if (path === '/driver') {
            setCurrentRole('driver');
            setCustomerView('home');
          } else if (path === '/shop' || path === '/store' || path === '/cuts' || path === '/products') {
            setCurrentRole('customer');
            setCustomerView('shop');
          } else if (path === '/tracking' || path === '/track') {
            setCurrentRole('customer');
            setCustomerView('tracking');
          } else if (path === '/about') {
            setCurrentRole('customer');
            setCustomerView('about');
          } else if (path === '/contact') {
            setCurrentRole('customer');
            setCustomerView('contact');
          } else if (path === '/checkout') {
            setCurrentRole('customer');
            setCustomerView('checkout');
          } else {
            // Default Landing Page / Home
            setCurrentRole('customer');
            setCustomerView('home');
          }
        }
      } catch (e) {
        console.warn('Error handling popstate:', e);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Business State (with persistence)
  const [orders, setOrders] = useState(() => getStorageItem(STORAGE_KEYS.ORDERS, INITIAL_ORDERS));
  const [products, setProducts] = useState(() => {
    const stored = getStorageItem(STORAGE_KEYS.PRODUCTS, null);
    if (
      !Array.isArray(stored) ||
      stored.length === 0 ||
      stored.some((p) => p.category === 'Biryani' || p.category === 'Snacks')
    ) {
      setStorageItem(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
      return INITIAL_PRODUCTS;
    }
    return stored;
  });
  const [batches, setBatches] = useState(() => getStorageItem(STORAGE_KEYS.BATCHES, INITIAL_BATCHES));
  const [inventory, setInventory] = useState(() => getStorageItem(STORAGE_KEYS.INVENTORY, INITIAL_INVENTORY));
  const [purchases, setPurchases] = useState(() => getStorageItem(STORAGE_KEYS.PURCHASES, INITIAL_PURCHASES));
  const [expenses, setExpenses] = useState(() => getStorageItem(STORAGE_KEYS.EXPENSES, INITIAL_EXPENSES));
  const [drivers, setDrivers] = useState(() => getStorageItem(STORAGE_KEYS.DRIVERS, INITIAL_DRIVERS));
  const [customers, setCustomers] = useState(() => getStorageItem(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS));
  const [categories, setCategories] = useState(() => {
    const stored = getStorageItem(STORAGE_KEYS.CATEGORIES, null);
    return Array.isArray(stored) && stored.length > 0 ? stored : STORE_CATEGORIES;
  });
  const [inventoryCategories, setInventoryCategories] = useState(() => {
    const stored = getStorageItem(STORAGE_KEYS.INVENTORY_CATEGORIES, null);
    return Array.isArray(stored) && stored.length > 0
      ? stored
      : ['Processed Meat', 'Feed & Nutrition', 'Packaging'];
  });
  const [settings, setSettings] = useState(() => getStorageItem(STORAGE_KEYS.SETTINGS, FARM_SETTINGS));
  const [cart, setCart] = useState(() => getStorageItem(STORAGE_KEYS.CART, [
    { product: INITIAL_PRODUCTS[0], quantity: 1 }
  ]));

  // UI State
  const [toasts, setToasts] = useState([]);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [selectedProductModal, setSelectedProductModal] = useState(null);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);

  // Sync to localStorage
  useEffect(() => { setStorageItem(STORAGE_KEYS.ORDERS, orders); }, [orders]);
  useEffect(() => { setStorageItem(STORAGE_KEYS.PRODUCTS, products); }, [products]);
  useEffect(() => { setStorageItem(STORAGE_KEYS.BATCHES, batches); }, [batches]);
  useEffect(() => { setStorageItem(STORAGE_KEYS.INVENTORY, inventory); }, [inventory]);
  useEffect(() => { setStorageItem(STORAGE_KEYS.PURCHASES, purchases); }, [purchases]);
  useEffect(() => { setStorageItem(STORAGE_KEYS.EXPENSES, expenses); }, [expenses]);
  useEffect(() => { setStorageItem(STORAGE_KEYS.DRIVERS, drivers); }, [drivers]);
  useEffect(() => { setStorageItem(STORAGE_KEYS.CUSTOMERS, customers); }, [customers]);
  useEffect(() => { setStorageItem(STORAGE_KEYS.CATEGORIES, categories); }, [categories]);
  useEffect(() => { setStorageItem(STORAGE_KEYS.INVENTORY_CATEGORIES, inventoryCategories); }, [inventoryCategories]);
  useEffect(() => { setStorageItem(STORAGE_KEYS.SETTINGS, settings); }, [settings]);
  useEffect(() => { setStorageItem(STORAGE_KEYS.AUTH_USER, authUser); }, [authUser]);
  useEffect(() => { setStorageItem(STORAGE_KEYS.CART, cart); }, [cart]);

  // Toast System
  const showToast = (message, type = 'success') => {
    const id = Date.now() + Math.random().toString();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Cart Functions
  const addToCart = (product, quantity = 1) => {
    if (!product.isAvailable || product.stock <= 0) {
      showToast(`Sorry, ${product.name} is currently out of stock.`, 'error');
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => (item.product?.id || item.id) === product.id);
      if (existing) {
        const newQty = existing.quantity + quantity;
        if (newQty > product.stock) {
          showToast(`Only ${product.stock} units available in stock.`, 'warning');
          return prev;
        }
        return prev.map((item) =>
          (item.product?.id || item.id) === product.id ? { ...item, quantity: newQty } : item
        );
      }
      return [...prev, { product, quantity }];
    });

    showToast(`Added ${quantity}x ${product.name} to your cart!`, 'success');
  };

  const updateCartQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    const product = products.find((p) => p.id === productId);
    if (product && quantity > product.stock) {
      showToast(`Cannot exceed available stock of ${product.stock} units.`, 'warning');
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        (item.product?.id || item.id) === productId ? { ...item, quantity } : item
      )
    );
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => (item.product?.id || item.id) !== productId));
    showToast('Item removed from cart', 'warning');
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartSubtotal = cart.reduce((sum, item) => sum + (item.product?.price || item.price || 0) * item.quantity, 0);
  const cartDeliveryFee = cartSubtotal === 0 || cartSubtotal >= settings.freeDeliveryThreshold ? 0 : settings.deliveryFee;
  const cartTotal = cartSubtotal + cartDeliveryFee;
  const cartItemsCount = cart.reduce((count, item) => count + item.quantity, 0);

  // Hydrate Customer Store products & settings from backend API on mount
  useEffect(() => {
    let isMounted = true;
    const loadStorefront = async () => {
      try {
        const [prodRes, setRes] = await Promise.all([
          fetch(`${API_BASE_URL}/store/products`),
          fetch(`${API_BASE_URL}/store/settings`)
        ]);
        if (prodRes.ok) {
          const prodData = await prodRes.json();
          if (isMounted && prodData.success && Array.isArray(prodData.products)) {
            setProducts(prodData.products);
          }
        }
        if (setRes.ok) {
          const setData = await setRes.json();
          if (isMounted && setData.success && setData.settings) {
            setSettings(setData.settings);
          }
        }
      } catch {
        // Fallback silently to localStorage/initialData if backend is offline
      }
    };
    loadStorefront();
    return () => {
      isMounted = false;
    };
  }, []);

  // Place Order Action (Backend API)
  const placeOrder = async (customerDetails) => {
    if (cart.length === 0) {
      showToast('Your cart is empty!', 'error');
      return null;
    }

    const orderItemsPayload = cart.map((item) => {
      const prod = item.product || item;
      return {
        productId: prod.id,
        quantity: item.quantity
      };
    });

    try {
      const res = await fetch(`${API_BASE_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...customerDetails,
          items: orderItemsPayload
        })
      });
      const data = await res.json();

      if (!res.ok || !data.success || !data.order) {
        showToast(data.message || 'Unable to place order', 'error');
        return null;
      }

      const createdOrder = data.order;

      // Refresh products stock from backend or decrement locally
      setProducts((prev) =>
        prev.map((prod) => {
          const cartItem = cart.find((ci) => (ci.product?.id || ci.id) === prod.id);
          if (cartItem) {
            const newStock = Math.max(0, prod.stock - cartItem.quantity);
            return { ...prod, stock: newStock, isAvailable: newStock > 0 };
          }
          return prod;
        })
      );

      setOrders((prev) => [createdOrder, ...prev.filter((o) => o.id !== createdOrder.id)]);
      clearCart();
      setTrackingOrderId(createdOrder.id);
      showToast(`Order #${createdOrder.id} placed successfully!`, 'success');
      return createdOrder;
    } catch {
      showToast('Unable to reach backend server to place order.', 'error');
      return null;
    }
  };

  // Track Order via Backend API
  const trackOrderByQuery = async (query) => {
    const cleanQuery = String(query || '').trim().replace(/^#/, '');
    if (!cleanQuery) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/orders/track?query=${encodeURIComponent(cleanQuery)}`);
      if (!res.ok) return null;
      const data = await res.json();
      if (data.success && data.order) {
        setOrders((prev) => [data.order, ...prev.filter((o) => o.id !== data.order.id)]);
        setTrackingOrderId(data.order.id);
        return data.order;
      }
      return null;
    } catch {
      return null;
    }
  };

  const hasAdminSession = () => Boolean(getAuthToken() && authUser?.role === 'admin');
  const hasDispatchSession = () =>
    Boolean(getAuthToken() && (authUser?.role === 'delivery' || authUser?.role === 'admin'));
  const hasDriverSession = () =>
    Boolean(getAuthToken() && (authUser?.role === 'driver' || authUser?.role === 'admin'));

  // Hydrate Admin ERP data when Admin is authenticated
  useEffect(() => {
    if (currentRole !== 'admin' || !hasAdminSession()) return;
    let isMounted = true;
    const loadAdminData = async () => {
      try {
        const [ordRes, prodRes, invRes, batRes, purRes, expRes, custRes, drvRes] =
          await Promise.all([
            apiRequest('/admin/orders'),
            apiRequest('/admin/products'),
            apiRequest('/admin/inventory'),
            apiRequest('/admin/batches'),
            apiRequest('/admin/purchases'),
            apiRequest('/admin/expenses'),
            apiRequest('/admin/customers'),
            apiRequest('/admin/drivers')
          ]);
        if (!isMounted) return;
        if (ordRes.orders) setOrders(ordRes.orders);
        if (prodRes.products) setProducts(prodRes.products);
        if (invRes.inventory) setInventory(invRes.inventory);
        if (batRes.batches) setBatches(batRes.batches);
        if (purRes.purchases) setPurchases(purRes.purchases);
        if (expRes.expenses) setExpenses(expRes.expenses);
        if (custRes.customers) setCustomers(custRes.customers);
        if (drvRes.drivers) setDrivers(drvRes.drivers);
      } catch {
        // Keep cached state if backend is unreachable
      }
    };
    loadAdminData();
    return () => {
      isMounted = false;
    };
  }, [currentRole, authUser]);

  // Hydrate Dispatch Hub data when Dispatch (or Admin) opens Delivery Dashboard
  useEffect(() => {
    if (currentRole !== 'delivery' || !hasDispatchSession()) return;
    let isMounted = true;
    const loadDispatchData = async () => {
      try {
        const data = await apiRequest('/dispatch/overview');
        if (!isMounted) return;
        if (data.orders) setOrders(data.orders);
        if (data.drivers) setDrivers(data.drivers);
      } catch {
        // Keep cached state if backend is unreachable
      }
    };
    loadDispatchData();
    return () => {
      isMounted = false;
    };
  }, [currentRole, authUser]);

  // Hydrate Driver Mobile Portal orders when Driver (or Admin) opens Driver Portal
  useEffect(() => {
    if (currentRole !== 'driver' || !hasDriverSession()) return;
    let isMounted = true;
    const loadDriverData = async () => {
      try {
        const query = authUser?.role === 'admin' ? `?driverId=${encodeURIComponent(activeDriverId)}` : '';
        const data = await apiRequest(`/driver/orders${query}`);
        if (!isMounted) return;
        if (data.driver) {
          setActiveDriverId(data.driver.id);
          setDrivers((prev) =>
            prev.some((d) => d.id === data.driver.id)
              ? prev.map((d) => (d.id === data.driver.id ? data.driver : d))
              : [data.driver, ...prev]
          );
        }
        if (Array.isArray(data.orders)) {
          setOrders((prev) => {
            const incomingIds = new Set(data.orders.map((o) => o.id));
            return [...data.orders, ...prev.filter((o) => !incomingIds.has(o.id))];
          });
        }
      } catch {
        // Keep cached state if backend is unreachable
      }
    };
    loadDriverData();
    return () => {
      isMounted = false;
    };
  }, [currentRole, authUser, activeDriverId]);

  // Order Actions (Admin & Driver)
  const updateOrderStatus = async (orderId, newStatus, note = '') => {
    const statusLabels = {
      pending: 'Pending',
      confirmed: 'Confirmed',
      processing: 'Packed',
      in_transit: 'Out for Delivery',
      delivered: 'Delivered',
      cancelled: 'Cancelled'
    };

    if (hasAdminSession() || (currentRole === 'delivery' && hasDispatchSession())) {
      try {
        const basePath =
          currentRole === 'delivery' && !hasAdminSession() ? '/dispatch' : '/admin';
        const data = await apiRequest(`${basePath}/orders/${orderId}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: newStatus, note })
        });
        if (data.order) {
          setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
          showToast(`Order ${orderId} updated to ${statusLabels[newStatus] || newStatus}`, 'success');
          return;
        }
      } catch (err) {
        showToast(err.message || 'Failed to update order status', 'error');
        return;
      }
    }

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id === orderId) {
          const newTimeline = [
            ...order.timeline,
            {
              status: statusLabels[newStatus] || newStatus,
              time: timeStr,
              note: note || `Order marked as ${statusLabels[newStatus] || newStatus}`
            }
          ];

          return {
            ...order,
            orderStatus: newStatus,
            deliveredAt: newStatus === 'delivered' ? timeStr : order.deliveredAt,
            paymentStatus: newStatus === 'delivered' ? 'Paid' : order.paymentStatus,
            timeline: newTimeline
          };
        }
        return order;
      })
    );

    showToast(`Order ${orderId} updated to ${statusLabels[newStatus] || newStatus}`, 'success');
  };

  const assignDriver = async (orderId, driverId) => {
    const driver = drivers.find((d) => d.id === driverId);
    if (!driver) return;

    if (hasAdminSession() || (currentRole === 'delivery' && hasDispatchSession())) {
      try {
        const basePath =
          currentRole === 'delivery' && !hasAdminSession() ? '/dispatch' : '/admin';
        const data = await apiRequest(`${basePath}/orders/${orderId}/assign-driver`, {
          method: 'PATCH',
          body: JSON.stringify({ driverId })
        });
        if (data.order) {
          setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
          setDrivers((prev) =>
            prev.map((d) => (d.id === driverId ? { ...d, activeDeliveries: d.activeDeliveries + 1 } : d))
          );
          showToast(`Assigned ${driver.name} to order ${orderId}`, 'success');
          return;
        }
      } catch (err) {
        showToast(err.message || 'Failed to assign driver', 'error');
        return;
      }
    }

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id === orderId) {
          const updatedTimeline = [
            ...order.timeline,
            {
              status: 'Driver Assigned',
              time: timeStr,
              note: `Assigned to ${driver.name} (${driver.vehicle})`
            }
          ];

          return {
            ...order,
            assignedDriverId: driver.id,
            assignedDriverName: driver.name,
            assignedDriverPhone: driver.phone,
            orderStatus: order.orderStatus === 'pending' ? 'confirmed' : order.orderStatus,
            timeline: updatedTimeline
          };
        }
        return order;
      })
    );

    setDrivers((prev) =>
      prev.map((d) => (d.id === driverId ? { ...d, activeDeliveries: d.activeDeliveries + 1 } : d))
    );

    showToast(`Assigned ${driver.name} to order ${orderId}`, 'success');
  };

  // Driver portal specific update
  const driverUpdateDelivery = async (orderId, newStatus, reason = '') => {
    const statusLabels = {
      in_transit: 'Out for Delivery',
      delivered: 'Delivered',
      cancelled: 'Cancelled'
    };

    if (hasDriverSession()) {
      try {
        const data = await apiRequest(`/driver/orders/${orderId}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: newStatus, note: reason })
        });
        if (data.order) {
          setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
        }
        if (data.driver) {
          setDrivers((prev) => prev.map((d) => (d.id === data.driver.id ? data.driver : d)));
        }
        showToast(`Order ${orderId} updated to ${statusLabels[newStatus] || newStatus}`, 'success');
        return;
      } catch (err) {
        showToast(err.message || 'Failed to update delivery status', 'error');
        return;
      }
    }

    updateOrderStatus(orderId, newStatus, reason);
    if (newStatus === 'delivered') {
      setDrivers((prev) =>
        prev.map((d) =>
          d.id === activeDriverId
            ? { ...d, activeDeliveries: Math.max(0, d.activeDeliveries - 1), completedToday: d.completedToday + 1 }
            : d
        )
      );
    }
  };

  // Product Management
  const addProduct = async (productData) => {
    if (hasAdminSession()) {
      try {
        const data = await apiRequest('/admin/products', {
          method: 'POST',
          body: JSON.stringify(productData)
        });
        if (data.product) {
          setProducts((prev) => [data.product, ...prev]);
          showToast(`Added product "${data.product.name}"`, 'success');
          return;
        }
      } catch (err) {
        showToast(err.message || 'Failed to add product', 'error');
        return;
      }
    }

    const newId = `prod-${Date.now().toString().slice(-4)}`;
    const newProd = {
      id: newId,
      image: '/images/whole_chicken.jpg',
      rating: 5.0,
      reviewsCount: 1,
      isPopular: false,
      isAvailable: true,
      ...productData
    };
    setProducts((prev) => [newProd, ...prev]);
    showToast(`Added product "${newProd.name}"`, 'success');
  };

  const updateProduct = async (id, updatedFields) => {
    if (hasAdminSession()) {
      try {
        const data = await apiRequest(`/admin/products/${id}`, {
          method: 'PATCH',
          body: JSON.stringify(updatedFields)
        });
        if (data.product) {
          setProducts((prev) => prev.map((p) => (p.id === id ? data.product : p)));
          showToast('Product updated successfully', 'success');
          return;
        }
      } catch (err) {
        showToast(err.message || 'Failed to update product', 'error');
        return;
      }
    }

    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updatedFields } : p))
    );
    showToast('Product updated successfully', 'success');
  };

  const deleteProduct = async (id) => {
    if (hasAdminSession()) {
      try {
        await apiRequest(`/admin/products/${id}`, { method: 'DELETE' });
        setProducts((prev) => prev.filter((p) => p.id !== id));
        showToast('Product deleted', 'warning');
        return;
      } catch (err) {
        showToast(err.message || 'Failed to delete product', 'error');
        return;
      }
    }

    setProducts((prev) => prev.filter((p) => p.id !== id));
    showToast('Product deleted', 'warning');
  };

  const toggleProductActive = async (id) => {
    const target = products.find((p) => p.id === id);
    if (!target) return;
    const nextState = !target.isAvailable;

    if (hasAdminSession()) {
      try {
        const data = await apiRequest(`/admin/products/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({ isAvailable: nextState })
        });
        if (data.product) {
          setProducts((prev) => prev.map((p) => (p.id === id ? data.product : p)));
          showToast(`${data.product.name} is now ${nextState ? 'Active' : 'Inactive'}`, 'warning');
          return;
        }
      } catch (err) {
        showToast(err.message || 'Failed to update status', 'error');
        return;
      }
    }

    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, isAvailable: nextState } : p))
    );
    showToast(`${target.name} is now ${nextState ? 'Active' : 'Inactive'}`, 'warning');
  };

  // Poultry Batch Management
  const addBatch = async (batchData) => {
    if (hasAdminSession()) {
      try {
        const data = await apiRequest('/admin/batches', {
          method: 'POST',
          body: JSON.stringify(batchData)
        });
        if (data.batch) {
          setBatches((prev) => [data.batch, ...prev]);
          showToast(`Flock batch ${data.batch.id} registered`, 'success');
          return;
        }
      } catch (err) {
        showToast(err.message || 'Failed to add batch', 'error');
        return;
      }
    }

    const newBatch = {
      id: `BATCH-2026-${String(batches.length + 5).padStart(2, '0')}`,
      mortality: 0,
      mortalityRate: '0.0%',
      feedConsumedKg: 50,
      healthStatus: 'Excellent',
      status: 'Brooding / Nursery',
      ...batchData
    };
    setBatches((prev) => [newBatch, ...prev]);
    showToast(`Flock batch ${newBatch.id} registered`, 'success');
  };

  const updateBatch = async (id, updatedFields) => {
    if (hasAdminSession()) {
      try {
        const data = await apiRequest(`/admin/batches/${id}`, {
          method: 'PATCH',
          body: JSON.stringify(updatedFields)
        });
        if (data.batch) {
          setBatches((prev) => prev.map((b) => (b.id === id ? data.batch : b)));
          showToast(`Batch ${id} records updated`, 'success');
          return;
        }
      } catch (err) {
        showToast(err.message || 'Failed to update batch', 'error');
        return;
      }
    }

    setBatches((prev) =>
      prev.map((b) => (b.id === id ? { ...b, ...updatedFields } : b))
    );
    showToast(`Batch ${id} records updated`, 'success');
  };

  // Inventory Management
  const updateInventoryStock = async (id, newQty, reason = 'Routine Stock Adjustment') => {
    if (hasAdminSession()) {
      try {
        const data = await apiRequest(`/admin/inventory/${id}/adjust`, {
          method: 'PATCH',
          body: JSON.stringify({ available: Number(newQty), reason })
        });
        if (data.item) {
          setInventory((prev) => prev.map((item) => (item.id === id ? data.item : item)));
          showToast(`Stock updated (${reason})`, 'success');
          return;
        }
      } catch (err) {
        showToast(err.message || 'Failed to update stock', 'error');
        return;
      }
    }

    setInventory((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const status = newQty <= item.minThreshold ? 'Low Stock' : 'Good';
          return { ...item, available: Number(newQty), status };
        }
        return item;
      })
    );
    showToast(`Stock updated (${reason})`, 'success');
  };

  const addInventoryItem = async (itemData) => {
    if (hasAdminSession()) {
      try {
        const data = await apiRequest('/admin/inventory', {
          method: 'POST',
          body: JSON.stringify(itemData)
        });
        if (data.item) {
          setInventory((prev) => [...prev, data.item]);
          showToast(`Added ${data.item.name} to inventory`, 'success');
          return;
        }
      } catch (err) {
        showToast(err.message || 'Failed to add inventory item', 'error');
        return;
      }
    }

    const newItem = {
      id: `inv-${Date.now().toString().slice(-4)}`,
      reserved: 0,
      status: itemData.available <= itemData.minThreshold ? 'Low Stock' : 'Good',
      ...itemData
    };
    setInventory((prev) => [...prev, newItem]);
    showToast(`Added ${newItem.name} to inventory`, 'success');
  };

  // Purchases & Expenses
  const addPurchase = async (purchaseData) => {
    if (hasAdminSession()) {
      try {
        const data = await apiRequest('/admin/purchases', {
          method: 'POST',
          body: JSON.stringify(purchaseData)
        });
        if (data.purchase) {
          setPurchases((prev) => [data.purchase, ...prev]);
          showToast(`Recorded purchase #${data.purchase.id}`, 'success');
          return;
        }
      } catch (err) {
        showToast(err.message || 'Failed to record purchase', 'error');
        return;
      }
    }

    const newPurchase = {
      id: `PUR-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toISOString().split('T')[0],
      paymentStatus: 'Paid',
      total: Number(purchaseData.quantity) * Number(purchaseData.unitCost),
      ...purchaseData
    };
    setPurchases((prev) => [newPurchase, ...prev]);
    showToast(`Recorded purchase #${newPurchase.id}`, 'success');
  };

  const addExpense = async (expenseData) => {
    if (hasAdminSession()) {
      try {
        const data = await apiRequest('/admin/expenses', {
          method: 'POST',
          body: JSON.stringify(expenseData)
        });
        if (data.expense) {
          setExpenses((prev) => [data.expense, ...prev]);
          showToast(`Expense recorded: ₹${data.expense.amount}`, 'success');
          return;
        }
      } catch (err) {
        showToast(err.message || 'Failed to record expense', 'error');
        return;
      }
    }

    const newExpense = {
      id: `EXP-${Math.floor(100 + Math.random() * 900)}`,
      date: new Date().toISOString().split('T')[0],
      ...expenseData
    };
    setExpenses((prev) => [newExpense, ...prev]);
    showToast(`Expense recorded: ₹${newExpense.amount}`, 'success');
  };

  // Drivers Management
  const addDriver = async (driverData) => {
    if (hasAdminSession()) {
      try {
        const data = await apiRequest('/admin/drivers', {
          method: 'POST',
          body: JSON.stringify(driverData)
        });
        if (data.driver) {
          setDrivers((prev) => [...prev, data.driver]);
          showToast(`Driver ${data.driver.name} added to fleet`, 'success');
          return;
        }
      } catch (err) {
        showToast(err.message || 'Failed to add driver', 'error');
        return;
      }
    }

    const newDriver = {
      id: `drv-${Date.now().toString().slice(-4)}`,
      status: 'Available',
      activeDeliveries: 0,
      completedToday: 0,
      rating: 5.0,
      currentLocation: 'Farm Hub',
      ...driverData
    };
    setDrivers((prev) => [...prev, newDriver]);
    showToast(`Driver ${newDriver.name} added to fleet`, 'success');
  };

  const updateSettings = async (newSettings) => {
    if (hasAdminSession()) {
      try {
        const data = await apiRequest('/admin/settings', {
          method: 'PUT',
          body: JSON.stringify(newSettings)
        });
        if (data.settings) {
          setSettings(data.settings);
          showToast('Farm settings saved successfully', 'success');
          return;
        }
      } catch (err) {
        showToast(err.message || 'Failed to save settings', 'error');
        return;
      }
    }

    setSettings((prev) => ({ ...prev, ...newSettings }));
    showToast('Farm settings saved successfully', 'success');
  };

  const logout = async () => {
    try {
      const token = getAuthToken();
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
    } catch {
      // Proceed with local sign out even if backend is unreachable
    }
    clearAuthToken();
    setAuthUser(null);
    setCurrentRole('login');
    setCustomerView('login');
    showToast('Signed out successfully', 'success');
  };

  // Dynamic Category Management
  const addCategory = ({ name, image = '/images/categories/cat_chicken.jpg', isComingSoon = false }) => {
    const cleanName = String(name || '').trim();
    if (!cleanName) return null;
    const exists = categories.some((c) => c.id.toLowerCase() === cleanName.toLowerCase());
    if (exists) {
      showToast(`Category "${cleanName}" already exists`, 'warning');
      return null;
    }
    const newCat = {
      id: cleanName,
      name: cleanName,
      image: image || '/images/categories/cat_chicken.jpg',
      isProminent: !isComingSoon,
      isComingSoon: Boolean(isComingSoon)
    };
    setCategories((prev) => [...prev, newCat]);
    showToast(`Category "${cleanName}" added`, 'success');
    return newCat;
  };

  const addInventoryCategory = (name) => {
    const cleanName = String(name || '').trim();
    if (!cleanName) return null;
    const exists = inventoryCategories.some((c) => c.toLowerCase() === cleanName.toLowerCase());
    if (exists) {
      showToast(`Inventory category "${cleanName}" already exists`, 'warning');
      return null;
    }
    setInventoryCategories((prev) => [...prev, cleanName]);
    showToast(`Inventory category "${cleanName}" added`, 'success');
    return cleanName;
  };

  // Reset to initial demo state
  const resetToDemoData = () => {
    localStorage.removeItem(STORAGE_KEYS.ORDERS);
    localStorage.removeItem(STORAGE_KEYS.PRODUCTS);
    localStorage.removeItem(STORAGE_KEYS.BATCHES);
    localStorage.removeItem(STORAGE_KEYS.INVENTORY);
    localStorage.removeItem(STORAGE_KEYS.PURCHASES);
    localStorage.removeItem(STORAGE_KEYS.EXPENSES);
    localStorage.removeItem(STORAGE_KEYS.DRIVERS);
    localStorage.removeItem(STORAGE_KEYS.CUSTOMERS);
    localStorage.removeItem(STORAGE_KEYS.CATEGORIES);
    localStorage.removeItem(STORAGE_KEYS.INVENTORY_CATEGORIES);
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);
    localStorage.removeItem(STORAGE_KEYS.CART);

    setOrders(INITIAL_ORDERS);
    setProducts(INITIAL_PRODUCTS);
    setBatches(INITIAL_BATCHES);
    setInventory(INITIAL_INVENTORY);
    setPurchases(INITIAL_PURCHASES);
    setExpenses(INITIAL_EXPENSES);
    setDrivers(INITIAL_DRIVERS);
    setCustomers(INITIAL_CUSTOMERS);
    setCategories(STORE_CATEGORIES);
    setInventoryCategories(['Processed Meat', 'Feed & Nutrition', 'Packaging']);
    setSettings(FARM_SETTINGS);
    setCart([{ product: INITIAL_PRODUCTS[0], quantity: 1 }]);
    setTrackingOrderId('TVF-84920');

    showToast('Demo data successfully reset to pristine state', 'success');
  };

  return (
    <FarmContext.Provider
      value={{
        // Role & Navigation
        currentRole,
        setCurrentRole,
        customerView,
        setCustomerView,
        adminModule,
        setAdminModule,
        activeDriverId,
        setActiveDriverId,
        trackingOrderId,
        setTrackingOrderId,
        driverSource,
        setDriverSource,
        authUser,
        setAuthUser,
        logout,

        // Data Models
        orders,
        products,
        batches,
        inventory,
        purchases,
        expenses,
        drivers,
        customers,
        categories,
        inventoryCategories,
        settings,

        // Cart
        cart,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        cartSubtotal,
        cartDeliveryFee,
        cartTotal,
        cartItemsCount,

        // Operations
        placeOrder,
        trackOrderByQuery,
        updateOrderStatus,
        assignDriver,
        driverUpdateDelivery,
        addProduct,
        updateProduct,
        deleteProduct,
        toggleProductActive,
        addBatch,
        updateBatch,
        updateInventoryStock,
        addInventoryItem,
        addPurchase,
        addExpense,
        addDriver,
        addCategory,
        addInventoryCategory,
        updateSettings,
        resetToDemoData,

        // UI Helpers
        toasts,
        showToast,
        removeToast,
        isCartDrawerOpen,
        setIsCartDrawerOpen,
        selectedProductModal,
        setSelectedProductModal,
        isQrModalOpen,
        setIsQrModalOpen
      }}
    >
      {children}
    </FarmContext.Provider>
  );
};

export const useFarm = () => {
  const context = useContext(FarmContext);
  if (!context) {
    throw new Error('useFarm must be used within a FarmProvider');
  }
  return context;
};
