(function () {
  function qs(sel, root = document) {
    return root.querySelector(sel);
  }

  function qsa(sel, root = document) {
    return [...root.querySelectorAll(sel)];
  }

  function toast(message) {
    let el = qs(".toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 2200);
  }

  function headerHtml(active) {
    return `
      <header class="site-header">
        <div class="wrap nav">
          <a class="brand" href="index.html">
            <img class="brand-mark" src="images/logo.svg" alt="Logo TetouanBrand, marque de cosmétiques naturels à Tétouan">
            <div class="brand-name">Tetouan<span>Brand</span></div>
          </a>
          <button class="menu-btn" type="button" aria-label="Ouvrir le menu">Menu</button>
          <nav class="nav-links">
            <a href="index.html" class="${active === "home" ? "active" : ""}">Accueil</a>
            <a href="boutique.html" class="${active === "shop" ? "active" : ""}">Boutique</a>
            <a href="a-propos.html" class="${active === "about" ? "active" : ""}">La marque</a>
            <a href="gerant.html" class="${active === "admin" ? "active" : ""}">Espace gérant</a>
            <a class="cart-link" href="panier.html">Panier <span class="cart-count">0</span></a>
          </nav>
        </div>
      </header>
    `;
  }

  function footerHtml() {
    return `
      <footer class="site-footer">
        <div class="wrap footer-grid">
          <div>
            <strong>TetouanBrand</strong>
            <p>Cosmétiques naturels et rituels de hammam, préparés à Tétouan.</p>
          </div>
          <div>
            <strong>Boutique</strong>
            <p><a href="boutique.html">Catalogue</a><br><a href="panier.html">Panier</a></p>
          </div>
          <div>
            <strong>Contact</strong>
            <p>Tétouan, Maroc<br>Commandes suivies dans l'espace gérant</p>
          </div>
        </div>
      </footer>
    `;
  }

  function refreshCartCount() {
    qsa(".cart-count").forEach((el) => {
      el.textContent = String(window.TBStore.cartCount());
    });
  }

  function mountChrome(active) {
    const headerMount = qs("#header");
    const footerMount = qs("#footer");
    if (headerMount) headerMount.innerHTML = headerHtml(active);
    if (footerMount) footerMount.innerHTML = footerHtml();
    const btn = qs(".menu-btn");
    const links = qs(".nav-links");
    if (btn && links) btn.addEventListener("click", () => links.classList.toggle("open"));
    refreshCartCount();
    window.addEventListener("tb:cart", refreshCartCount);
  }

  function productCard(product) {
    const low = product.stock < window.TB_CONFIG.lowStockThreshold;
    return `
      <article class="card">
        <a href="${product.slug}.html">
          <img src="${product.image}" alt="${product.alt}">
        </a>
        <div class="card-body">
          <div class="meta">${product.categorie}</div>
          <h3><a href="${product.slug}.html">${product.nom}</a></h3>
          <div class="price">${window.TBStore.formatPrice(product.prix)}</div>
          <div class="${low ? "stock-low" : "stock-ok"}">${
            product.stock > 0 ? `Stock : ${product.stock}` : "Rupture de stock"
          }</div>
          <button class="btn btn-primary" data-add="${product.id}" ${product.stock < 1 ? "disabled" : ""}>
            Ajouter au panier
          </button>
        </div>
      </article>
    `;
  }

  function bindAddButtons(root = document) {
    qsa("[data-add]", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        window.TBStore.addToCart(btn.dataset.add, 1);
        toast("Produit ajouté au panier");
      });
    });
  }

  async function renderHome() {
    const grid = qs("#featured-grid");
    if (!grid) return;
    const products = await window.TBStore.getProducts();
    grid.innerHTML = products.slice(0, 4).map(productCard).join("");
    bindAddButtons(grid);
  }

  async function renderShop() {
    const grid = qs("#shop-grid");
    const filters = qs("#filters");
    if (!grid || !filters) return;
    const products = await window.TBStore.getProducts();
    let current = "Tous";

    function draw() {
      const list = current === "Tous" ? products : products.filter((p) => p.categorie === current);
      grid.innerHTML = list.map(productCard).join("") || `<div class="empty">Aucun produit dans cette catégorie.</div>`;
      bindAddButtons(grid);
    }

    filters.innerHTML = window.TB_CATEGORIES.map(
      (cat) => `<button class="chip ${cat === current ? "active" : ""}" data-cat="${cat}">${cat}</button>`
    ).join("");

    filters.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-cat]");
      if (!btn) return;
      current = btn.dataset.cat;
      qsa(".chip", filters).forEach((chip) => chip.classList.toggle("active", chip.dataset.cat === current));
      draw();
    });

    draw();
  }

  async function renderProduct() {
    const mount = qs("#product-page");
    if (!mount) return;
    const slug = document.body.dataset.slug || new URLSearchParams(location.search).get("p");
    const product = await window.TBStore.getProduct(slug);
    if (!product) {
      mount.innerHTML = `<div class="empty">Produit introuvable. <a href="boutique.html">Retour boutique</a></div>`;
      return;
    }

    document.title = `${product.nom} | TetouanBrand Tétouan`;
    const desc = qs('meta[name="description"]');
    if (desc) desc.setAttribute("content", product.descriptionSeo);
    const canonical = qs('link[rel="canonical"]');
    if (canonical) canonical.setAttribute("href", `${window.TB_CONFIG.siteUrl}/${product.slug}.html`);

    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.nom,
      image: `${window.TB_CONFIG.siteUrl}/${product.image}`,
      description: product.descriptionSeo,
      brand: { "@type": "Brand", name: "TetouanBrand" },
      offers: {
        "@type": "Offer",
        priceCurrency: "MAD",
        price: product.prix,
        availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        url: `${window.TB_CONFIG.siteUrl}/${product.slug}.html`,
      },
    };
    let script = qs("#product-jsonld");
    if (!script) {
      script = document.createElement("script");
      script.type = "application/ld+json";
      script.id = "product-jsonld";
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(jsonLd);

    let qty = 1;
    mount.innerHTML = `
      <div class="product-layout">
        <div class="product-visual">
          <img src="${product.image}" alt="${product.alt}">
        </div>
        <div class="panel">
          <div class="eyebrow">${product.categorie}</div>
          <h1>${product.nom}</h1>
          <p class="price">${window.TBStore.formatPrice(product.prix)}</p>
          <p>${product.description}</p>
          <p class="${product.stock < 5 ? "stock-low" : "stock-ok"}">
            ${product.stock > 0 ? `${product.stock} unités disponibles` : "Rupture de stock"}
          </p>
          <div class="row-actions">
            <div class="qty">
              <button type="button" id="minus">−</button>
              <span id="qty">1</span>
              <button type="button" id="plus">+</button>
            </div>
            <button class="btn btn-primary" id="add-product" ${product.stock < 1 ? "disabled" : ""}>Ajouter au panier</button>
          </div>
        </div>
      </div>
    `;

    qs("#minus").onclick = () => {
      qty = Math.max(1, qty - 1);
      qs("#qty").textContent = qty;
    };
    qs("#plus").onclick = () => {
      qty = Math.min(product.stock, qty + 1);
      qs("#qty").textContent = qty;
    };
    qs("#add-product").onclick = () => {
      window.TBStore.addToCart(product.id, qty);
      toast("Produit ajouté au panier");
    };
  }

  async function renderCart() {
    const mount = qs("#cart-page");
    if (!mount) return;
    const products = await window.TBStore.getProducts();
    const cart = window.TBStore.getCart();
    if (!cart.length) {
      mount.innerHTML = `<div class="empty">Votre panier est vide. <a href="boutique.html">Voir la boutique</a></div>`;
      return;
    }

    let total = 0;
    const rows = cart
      .map((line) => {
        const product = products.find((p) => p.id === line.id);
        if (!product) return "";
        total += product.prix * line.qty;
        return `
          <div class="cart-item">
            <img src="${product.image}" alt="${product.alt}">
            <div>
              <strong>${product.nom}</strong>
              <div class="meta">${window.TBStore.formatPrice(product.prix)} · stock ${product.stock}</div>
              <div class="qty">
                <button type="button" data-qty="${product.id}" data-dir="-1">−</button>
                <span>${line.qty}</span>
                <button type="button" data-qty="${product.id}" data-dir="1">+</button>
              </div>
            </div>
            <div>
              <div class="price">${window.TBStore.formatPrice(product.prix * line.qty)}</div>
              <button class="btn btn-ghost" data-remove="${product.id}">Retirer</button>
            </div>
          </div>
        `;
      })
      .join("");

    mount.innerHTML = `
      <div class="panel">
        ${rows}
        <div class="row-actions" style="justify-content:space-between;align-items:center">
          <strong>Total : ${window.TBStore.formatPrice(total)}</strong>
          <a class="btn btn-primary" href="commande.html">Passer commande</a>
        </div>
      </div>
    `;

    qsa("[data-qty]").forEach((btn) => {
      btn.onclick = () => {
        const line = window.TBStore.getCart().find((item) => item.id === btn.dataset.qty);
        window.TBStore.updateCartQty(btn.dataset.qty, line.qty + Number(btn.dataset.dir));
        renderCart();
      };
    });
    qsa("[data-remove]").forEach((btn) => {
      btn.onclick = () => {
        window.TBStore.updateCartQty(btn.dataset.remove, 0);
        renderCart();
      };
    });
  }

  async function renderCheckout() {
    const form = qs("#checkout-form");
    if (!form) return;
    if (!window.TBStore.getCart().length) {
      form.innerHTML = `<div class="empty">Ajoutez d'abord un produit au panier.</div>`;
      return;
    }
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      const errorBox = qs("#checkout-error");
      errorBox.hidden = true;
      try {
        const result = await window.TBStore.createOrder({
          client: data.client,
          telephone: data.telephone,
          ville: data.ville,
          adresse: data.adresse,
          email: data.email,
          items: window.TBStore.getCart(),
        });
        sessionStorage.setItem("tb_last_order", JSON.stringify(result.order));
        location.href = "merci.html";
      } catch (err) {
        errorBox.hidden = false;
        errorBox.textContent = err.message;
      }
    });
  }

  function renderThanks() {
    const mount = qs("#thanks-page");
    if (!mount) return;
    const order = JSON.parse(sessionStorage.getItem("tb_last_order") || "null");
    if (!order) {
      mount.innerHTML = `<div class="empty">Aucune commande récente. <a href="boutique.html">Retour boutique</a></div>`;
      return;
    }
    mount.innerHTML = `
      <div class="panel">
        <div class="eyebrow">Commande enregistrée</div>
        <h1>Merci ${order.client}</h1>
        <p>Votre commande <strong>${order.id}</strong> d'un montant de <strong>${window.TBStore.formatPrice(
          order.total
        )}</strong> est au statut <strong>${order.statut}</strong>.</p>
        <p>Délai estimé : 2 à 4 jours ouvrés. Un récapitulatif de votre commande vous sera envoyé.</p>
        <a class="btn btn-primary" href="boutique.html">Continuer mes achats</a>
      </div>
    `;
  }

  async function renderAdmin() {
    const mount = qs("#admin-page");
    if (!mount) return;

    if (!window.TBStore.isManager()) {
      mount.innerHTML = `
        <div class="admin-login">
          <aside class="admin-login-aside">
            <div class="eyebrow">TetouanBrand</div>
            <h2>Pilotage des commandes et des stocks</h2>
            <p>Suivez les ventes, confirmez les commandes et repérez les produits sous 5 unités avant la rupture.</p>
          </aside>
          <form class="form-card" id="login-form">
            <div class="eyebrow">Accès privé</div>
            <h1>Espace gérant</h1>
            <p class="meta">${
              window.TBStore.isFirebase()
                ? "Connectez-vous avec votre compte gérant."
                : "Saisissez le mot de passe gérant pour accéder au tableau de bord."
            }</p>
            ${window.TBStore.isFirebase() ? `<label>E-mail</label><input name="email" type="email" required>` : ""}
            <label>Mot de passe</label>
            <input name="password" type="password" required>
            <div class="row-actions"><button class="btn btn-primary" type="submit">Entrer</button></div>
            <p class="error" id="login-error" hidden></p>
          </form>
        </div>
      `;
      qs("#login-form").onsubmit = async (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.target).entries());
        try {
          await window.TBStore.login(data.email || "gerant@tetouanbrand.local", data.password);
          renderAdmin();
        } catch (err) {
          const box = qs("#login-error");
          box.hidden = false;
          box.textContent = err.message;
        }
      };
      return;
    }

    await window.TBStore.ensureSeeded();
    const [products, orders] = await Promise.all([window.TBStore.getProducts(), window.TBStore.getOrders()]);
    const revenue = orders.reduce((sum, order) => sum + (order.total || 0), 0);
    const pending = orders.filter((order) => order.statut === "En attente" || order.statut === "À vérifier").length;
    const low = products.filter((p) => p.stock < window.TB_CONFIG.lowStockThreshold);

    mount.innerHTML = `
      <div class="admin-top">
        <div>
          <div class="eyebrow">Tableau de bord</div>
          <h1>Espace gérant</h1>
          <p class="lead">Commandes, chiffre d'affaires et stocks de TetouanBrand.</p>
        </div>
        <div class="row-actions" style="margin-top:0">
          <button class="btn btn-gold" id="seed-btn">Réinitialiser le catalogue</button>
          <button class="btn btn-ghost" id="logout-btn">Déconnexion</button>
        </div>
      </div>
      ${
        window.TBStore.isFirebase()
          ? `<div class="notice">Les commandes et les stocks sont synchronisés en temps réel.</div>`
          : ""
      }
      <div class="kpi-grid">
        <div class="kpi"><span class="meta">Commandes</span><strong>${orders.length}</strong></div>
        <div class="kpi ok"><span class="meta">Chiffre d'affaires</span><strong>${window.TBStore.formatPrice(revenue)}</strong></div>
        <div class="kpi ${pending ? "warn" : ""}"><span class="meta">À traiter</span><strong>${pending}</strong></div>
        <div class="kpi ${low.length ? "warn" : "ok"}"><span class="meta">Stocks bas</span><strong>${low.length}</strong></div>
      </div>
      ${
        low.length
          ? `<div class="alert-strip">${low
              .map((product) => `<span class="badge warn">${product.nom} · ${product.stock} restant(s)</span>`)
              .join("")}</div>`
          : ""
      }
      <div class="admin-panel">
        <h2>Commandes</h2>
        ${
          orders.length
            ? `<table>
                <thead><tr><th>N°</th><th>Client</th><th>Total</th><th>Statut</th><th>Action</th></tr></thead>
                <tbody>
                  ${orders
                    .map(
                      (order) => `
                    <tr>
                      <td>${order.id}<div class="meta">${new Date(order.createdAt).toLocaleString("fr-FR")}</div></td>
                      <td>${order.client}<div class="meta">${order.telephone} · ${order.ville}</div></td>
                      <td>${window.TBStore.formatPrice(order.total)}</td>
                      <td><span class="badge ${order.statut === "À vérifier" ? "warn" : "ok"}">${order.statut}</span></td>
                      <td>
                        <select data-status="${order.id}">
                          ${["En attente", "À vérifier", "Confirmée", "Expédiée", "Livrée"]
                            .map((s) => `<option ${s === order.statut ? "selected" : ""}>${s}</option>`)
                            .join("")}
                        </select>
                      </td>
                    </tr>`
                    )
                    .join("")}
                </tbody>
              </table>`
            : `<div class="empty">Aucune commande pour le moment.</div>`
        }
      </div>
      <div class="admin-panel">
        <h2>Stocks</h2>
        <table>
          <thead><tr><th>Produit</th><th>Prix</th><th>Stock</th><th>Alerte</th></tr></thead>
          <tbody>
            ${products
              .map(
                (product) => `
              <tr>
                <td>
                  <div class="stock-product">
                    <img src="${product.image}" alt="${product.alt}">
                    <span>${product.nom}</span>
                  </div>
                </td>
                <td>${window.TBStore.formatPrice(product.prix)}</td>
                <td><input class="stock-input" data-stock="${product.id}" type="number" min="0" value="${product.stock}"></td>
                <td>${
                  product.stock < window.TB_CONFIG.lowStockThreshold
                    ? `<span class="badge warn">Réapprovisionner</span>`
                    : `<span class="badge ok">OK</span>`
                }</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;

    qs("#logout-btn").onclick = async () => {
      await window.TBStore.logout();
      renderAdmin();
    };
    qs("#seed-btn").onclick = async () => {
      await window.TBStore.seedProducts();
      toast("Catalogue initialisé");
      renderAdmin();
    };
    qsa("[data-status]").forEach((select) => {
      select.onchange = async () => {
        await window.TBStore.updateOrderStatus(select.dataset.status, select.value);
        toast("Statut mis à jour");
      };
    });
    qsa("[data-stock]").forEach((input) => {
      input.onchange = async () => {
        await window.TBStore.updateStock(input.dataset.stock, input.value);
        toast("Stock mis à jour");
        renderAdmin();
      };
    });
  }

  async function boot() {
    await window.TBStore.init();
    const page = document.body.dataset.page;
    mountChrome(page);
    if (page === "home") await renderHome();
    if (page === "shop") await renderShop();
    if (page === "product") await renderProduct();
    if (page === "cart") await renderCart();
    if (page === "checkout") await renderCheckout();
    if (page === "thanks") renderThanks();
    if (page === "admin") await renderAdmin();
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
