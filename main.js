// ---------- GLOBALS ----------
let products = [];        // will be loaded via fetch
let currentPage = 1;
const itemsPerPage = 4;
let cart = [];
let favorites = new Set();

// ---------- LOAD PRODUCTS USING FETCH ----------
async function loadProducts() {
    try {
        const response = await fetch('products.json');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        products = await response.json();
        // After loading, render the page
        renderProducts();
        renderPagination();
        setupEventDelegation();
    } catch (error) {
        console.error('Failed to load products:', error);
        document.getElementById('productsContainer').innerHTML = '<p style="text-align:center; color:red;">Не удалось загрузить товары. Проверьте соединение или наличие файла products.json.</p>';
    }
}

// Load favorites from localStorage
function loadFavorites() {
    try {
        const savedFavs = localStorage.getItem('dji_favorites');
        if (savedFavs) favorites = new Set(JSON.parse(savedFavs));
    } catch(e) {}
}
function saveFavorites() {
    localStorage.setItem('dji_favorites', JSON.stringify([...favorites]));
}

// ---------- RENDER PRODUCTS ----------
function renderProducts() {
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const pageProducts = products.slice(start, end);
    const container = document.getElementById('productsContainer');
    if (!container) return;

    if (pageProducts.length === 0) {
        container.innerHTML = '<p style="text-align:center;">Нет товаров.</p>';
        return;
    }

    container.innerHTML = pageProducts.map(product => {
        const price = product.prices[0];
        const isFav = favorites.has(product.id);
        return `
            <div class="product-card" data-id="${product.id}">
                <div class="favorite ${isFav ? 'active' : ''}" data-id="${product.id}">
                    ${isFav ? '❤️' : '🤍'}
                </div>
                <img src="img/products/${product.photo[0]}" alt="${product.model}" class="product-img">
                <div class="product-title">${product.model}</div>
                <div class="product-price">${price} ₽</div>
                <button class="buy-btn" data-id="${product.id}" data-title="${product.model}" data-price="${price}" data-img="${product.photo[0]}">В корзину</button>
            </div>
        `;
    }).join('');
}

// ---------- PAGINATION ----------
function renderPagination() {
    const totalPages = Math.ceil(products.length / itemsPerPage);
    const paginationDiv = document.getElementById('pagination');
    if (!paginationDiv) return;
    if (totalPages <= 1) {
        paginationDiv.innerHTML = '';
        return;
    }

    let paginationHtml = '';
    paginationHtml += `<button class="page-btn" data-page="prev" ${currentPage === 1 ? 'disabled' : ''}>&lt;</button>`;
    for (let i = 1; i <= totalPages; i++) {
        paginationHtml += `<button class="page-btn ${i === currentPage ? 'active' : ''}" data-page="${i}">${i}</button>`;
    }
    paginationHtml += `<button class="page-btn" data-page="next" ${currentPage === totalPages ? 'disabled' : ''}>&gt;</button>`;
    paginationDiv.innerHTML = paginationHtml;

    // Attach pagination listeners
    document.querySelectorAll('.page-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const page = btn.getAttribute('data-page');
            if (page === 'prev' && currentPage > 1) currentPage--;
            else if (page === 'next' && currentPage < totalPages) currentPage++;
            else if (!isNaN(page)) currentPage = parseInt(page);
            renderProducts();
            renderPagination();  // re-render pagination to update active/disabled states
        });
    });
}

// ---------- CART FUNCTIONS ----------
function saveCart() {
    localStorage.setItem('dji_cart', JSON.stringify(cart));
}

function loadCart() {
    const saved = localStorage.getItem('dji_cart');
    if (saved) {
        try {
            cart = JSON.parse(saved);
        } catch(e) {}
    }
    updateCartUI();
}

function addToCart(productId, title, price, img) {
    const existing = cart.find(item => item.id === productId);
    if (existing) {
        existing.quantity++;
    } else {
        cart.push({
            id: productId,
            title: title,
            price: parseInt(price.replace(/\s/g, '')),
            img: img,
            quantity: 1
        });
    }
    saveCart();
    updateCartUI();
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    updateCartUI();
}

function updateQuantity(productId, delta) {
    const item = cart.find(i => i.id === productId);
    if (item) {
        item.quantity += delta;
        if (item.quantity <= 0) {
            removeFromCart(productId);
        } else {
            saveCart();
            updateCartUI();
        }
    }
}

function updateCartUI() {
    const cartContainer = document.getElementById('cartItemsContainer');
    const cartFooter = document.getElementById('cartFooter');
    const cartCountSpan = document.getElementById('cartCount');
    if (!cartContainer) return;

    if (cart.length === 0) {
        cartContainer.innerHTML = '<div class="empty-cart">Ваша корзина пуста</div>';
        cartFooter.classList.add('hidden');
        cartCountSpan.textContent = '0';
        return;
    }

    cartFooter.classList.remove('hidden');
    let totalItems = 0;
    let totalPrice = 0;
    let itemsHtml = '';

    cart.forEach(item => {
        totalItems += item.quantity;
        totalPrice += item.price * item.quantity;
        itemsHtml += `
            <div class="cart-item" data-id="${item.id}">
                <img src="img/products/${item.img}" class="cart-item-img">
                <div class="cart-item-info">
                    <div class="cart-item-title">${item.title}</div>
                    <div class="cart-item-price">${item.price.toLocaleString()} ₽</div>
                    <div class="cart-item-actions">
                        <button class="qty-btn minus-btn" data-id="${item.id}">-</button>
                        <span class="item-qty">${item.quantity}</span>
                        <button class="qty-btn plus-btn" data-id="${item.id}">+</button>
                        <span class="remove-item" data-id="${item.id}">✕</span>
                    </div>
                </div>
            </div>
        `;
    });

    cartContainer.innerHTML = itemsHtml;
    cartCountSpan.textContent = totalItems;
    document.getElementById('cartTotalPrice').textContent = totalPrice.toLocaleString() + ' ₽';

    // Attach cart item events
    document.querySelectorAll('.minus-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = btn.getAttribute('data-id');
            updateQuantity(id, -1);
        });
    });
    document.querySelectorAll('.plus-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = btn.getAttribute('data-id');
            updateQuantity(id, 1);
        });
    });
    document.querySelectorAll('.remove-item').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = btn.getAttribute('data-id');
            removeFromCart(id);
        });
    });
}

// ---------- FAVORITES ----------
function toggleFavorite(productId) {
    if (favorites.has(productId)) {
        favorites.delete(productId);
    } else {
        favorites.add(productId);
    }
    saveFavorites();
    renderProducts(); // re-render to update heart icons
}

// ---------- EVENT DELEGATION ----------
function setupEventDelegation() {
    const container = document.getElementById('productsContainer');
    if (!container) return;

    container.addEventListener('click', (e) => {
        const buyBtn = e.target.closest('.buy-btn');
        const favBtn = e.target.closest('.favorite');

        if (buyBtn) {
            const id = buyBtn.getAttribute('data-id');
            const title = buyBtn.getAttribute('data-title');
            const price = buyBtn.getAttribute('data-price');
            const img = buyBtn.getAttribute('data-img');
            addToCart(id, title, price, img);
            // Visual feedback
            const originalText = buyBtn.textContent;
            buyBtn.textContent = '✓ Добавлено';
            setTimeout(() => { buyBtn.textContent = originalText; }, 1000);
            return;
        }

        if (favBtn) {
            const id = favBtn.getAttribute('data-id');
            toggleFavorite(id);
        }
    });
}

// ---------- CART SIDEBAR ----------
function initCartSidebar() {
    const cartIcon = document.getElementById('cartIcon');
    const cartSidebar = document.getElementById('cartSidebar');
    const overlay = document.getElementById('cartOverlay');
    const closeCart = document.getElementById('closeCartBtn');

    function openCart() {
        cartSidebar.classList.add('active');
        overlay.classList.add('active');
    }
    function closeCartSidebar() {
        cartSidebar.classList.remove('active');
        overlay.classList.remove('active');
    }

    cartIcon.addEventListener('click', openCart);
    closeCart.addEventListener('click', closeCartSidebar);
    overlay.addEventListener('click', closeCartSidebar);
}

// ---------- INITIALIZATION ----------
async function init() {
    loadFavorites();
    loadCart();
    initCartSidebar();
    await loadProducts();   // wait for products to load, then render
}

init();
