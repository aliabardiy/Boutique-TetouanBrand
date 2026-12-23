(function () {
  const CART_KEY = "tb_cart";
  const PRODUCTS_KEY = "tb_products";
  const ORDERS_KEY = "tb_orders";
  const AUTH_KEY = "tb_manager";

  const firebaseReady = Boolean(window.TB_CONFIG?.firebase?.apiKey);
  let db = null;
  let auth = null;
  let firebaseApi = null;

  function cloneCatalog() {
    return window.TB_CATALOG.map((p) => ({ ...p }));
  }

  function readLocal(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeLocal(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function ensureLocalCatalog() {
    const current = readLocal(PRODUCTS_KEY, null);
    if (!current || !current.length) {
      writeLocal(PRODUCTS_KEY, cloneCatalog());
    }
  }

  async function loadFirebase() {
    if (!firebaseReady) return false;
    const appMod = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js");
    const fsMod = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js");
    const authMod = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js");
    const app = appMod.initializeApp(window.TB_CONFIG.firebase);
    db = fsMod.getFirestore(app);
    auth = authMod.getAuth(app);
    firebaseApi = { ...fsMod, ...authMod };
    return true;
  }

  async function init() {
    ensureLocalCatalog();
    if (firebaseReady) {
      try {
        await loadFirebase();
      } catch (err) {
        console.warn("Firebase indisponible, bascule en mode démo.", err);
        db = null;
      }
    }
  }

  function isFirebase() {
    return Boolean(db);
  }

  function getCart() {
    return readLocal(CART_KEY, []);
  }

  function saveCart(cart) {
    writeLocal(CART_KEY, cart);
    window.dispatchEvent(new Event("tb:cart"));
  }

  function cartCount() {
    return getCart().reduce((sum, item) => sum + item.qty, 0);
  }

  function addToCart(productId, qty = 1) {
    const cart = getCart();
    const found = cart.find((item) => item.id === productId);
    if (found) found.qty += qty;
    else cart.push({ id: productId, qty });
    saveCart(cart);
  }

  function updateCartQty(productId, qty) {
    let cart = getCart();
    if (qty <= 0) cart = cart.filter((item) => item.id !== productId);
    else {
      const found = cart.find((item) => item.id === productId);
      if (found) found.qty = qty;
    }
    saveCart(cart);
  }

  function clearCart() {
    saveCart([]);
  }

  function withCatalogMedia(products) {
    return products.map((product) => {
      const base = window.TB_CATALOG.find((item) => item.id === product.id);
      return base ? { ...product, image: base.image, alt: base.alt, slug: base.slug } : product;
    });
  }

  async function getProducts() {
    if (isFirebase()) {
      const snap = await firebaseApi.getDocs(firebaseApi.collection(db, "produits"));
      if (snap.empty) return cloneCatalog();
      return withCatalogMedia(snap.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() })));
    }
    ensureLocalCatalog();
    return withCatalogMedia(readLocal(PRODUCTS_KEY, cloneCatalog()));
  }

  async function getProduct(idOrSlug) {
    const products = await getProducts();
    return products.find((p) => p.id === idOrSlug || p.slug === idOrSlug) || null;
  }

  async function ensureSeeded() {
    if (!isFirebase()) {
      ensureLocalCatalog();
      return;
    }
    const snap = await firebaseApi.getDocs(firebaseApi.collection(db, "produits"));
    if (snap.empty) await seedProducts();
  }

  async function seedProducts() {
    const catalog = cloneCatalog();
    if (isFirebase()) {
      await Promise.all(
        catalog.map((product) =>
          firebaseApi.setDoc(firebaseApi.doc(db, "produits", product.id), product)
        )
      );
    }
    writeLocal(PRODUCTS_KEY, catalog);
    return catalog;
  }

  async function getOrders() {
    if (isFirebase()) {
      const snap = await firebaseApi.getDocs(
        firebaseApi.query(firebaseApi.collection(db, "commandes"), firebaseApi.orderBy("createdAt", "desc"))
      );
      return snap.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
    }
    return readLocal(ORDERS_KEY, []);
  }

  function detectAnomaly(order) {
    const hour = new Date(order.createdAt).getHours();
    const night = hour >= 23 || hour < 6;
    return order.total >= 400 || night;
  }

  async function createOrder(payload) {
    const products = await getProducts();
    const items = [];
    let total = 0;

    for (const line of payload.items) {
      const product = products.find((p) => p.id === line.id);
      if (!product) throw new Error("Produit introuvable.");
      if (product.stock < line.qty) {
        throw new Error(`Stock insuffisant pour ${product.nom}.`);
      }
      items.push({
        id: product.id,
        nom: product.nom,
        prix: product.prix,
        qty: line.qty,
      });
      total += product.prix * line.qty;
    }

    const order = {
      client: payload.client,
      telephone: payload.telephone,
      ville: payload.ville,
      adresse: payload.adresse,
      email: payload.email || "",
      articles: items,
      total,
      statut: "En attente",
      createdAt: new Date().toISOString(),
    };

    order.anomalie = detectAnomaly(order);
    if (order.anomalie) order.statut = "À vérifier";

    if (isFirebase()) {
      await firebaseApi.runTransaction(db, async (tx) => {
        for (const line of items) {
          const ref = firebaseApi.doc(db, "produits", line.id);
          const snap = await tx.get(ref);
          const stock = snap.exists() ? snap.data().stock : 0;
          if (stock < line.qty) throw new Error(`Stock insuffisant pour ${line.nom}.`);
          tx.update(ref, { stock: stock - line.qty });
        }
        const orderRef = firebaseApi.doc(firebaseApi.collection(db, "commandes"));
        tx.set(orderRef, order);
        order.id = orderRef.id;
      });
    } else {
      const nextProducts = products.map((product) => {
        const line = items.find((item) => item.id === product.id);
        return line ? { ...product, stock: product.stock - line.qty } : product;
      });
      writeLocal(PRODUCTS_KEY, nextProducts);
      const orders = readLocal(ORDERS_KEY, []);
      order.id = "CMD-" + Date.now().toString().slice(-6);
      orders.unshift(order);
      writeLocal(ORDERS_KEY, orders);
    }

    const lowStock = (await getProducts()).filter(
      (p) => items.some((item) => item.id === p.id) && p.stock < window.TB_CONFIG.lowStockThreshold
    );
    clearCart();
    return { order, lowStock };
  }

  async function updateOrderStatus(orderId, statut) {
    if (isFirebase()) {
      await firebaseApi.updateDoc(firebaseApi.doc(db, "commandes", orderId), { statut });
      return;
    }
    const orders = readLocal(ORDERS_KEY, []).map((order) =>
      order.id === orderId ? { ...order, statut } : order
    );
    writeLocal(ORDERS_KEY, orders);
  }

  async function updateStock(productId, stock) {
    const value = Math.max(0, Number(stock) || 0);
    if (isFirebase()) {
      await firebaseApi.updateDoc(firebaseApi.doc(db, "produits", productId), { stock: value });
      return;
    }
    const products = readLocal(PRODUCTS_KEY, cloneCatalog()).map((product) =>
      product.id === productId ? { ...product, stock: value } : product
    );
    writeLocal(PRODUCTS_KEY, products);
  }

  async function login(email, password) {
    if (isFirebase() && auth) {
      await firebaseApi.signInWithEmailAndPassword(auth, email, password);
      return true;
    }
    if (password === window.TB_CONFIG.demoManagerPassword) {
      sessionStorage.setItem(AUTH_KEY, "1");
      return true;
    }
    throw new Error("Mot de passe incorrect.");
  }

  async function logout() {
    if (isFirebase() && auth) await firebaseApi.signOut(auth);
    sessionStorage.removeItem(AUTH_KEY);
  }

  function isManager() {
    if (isFirebase() && auth) return Boolean(auth.currentUser);
    return sessionStorage.getItem(AUTH_KEY) === "1";
  }

  function formatPrice(value) {
    return new Intl.NumberFormat("fr-MA", {
      style: "currency",
      currency: "MAD",
      maximumFractionDigits: 0,
    }).format(value);
  }

  window.TBStore = {
    init,
    isFirebase,
    getCart,
    cartCount,
    addToCart,
    updateCartQty,
    clearCart,
    getProducts,
    getProduct,
    seedProducts,
    ensureSeeded,
    getOrders,
    createOrder,
    updateOrderStatus,
    updateStock,
    login,
    logout,
    isManager,
    formatPrice,
  };
})();
