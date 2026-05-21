import { MOCK_PRODUCTS, authService, ventaService } from './mockData.js';

// --- State ---
let currentUser = null;
let cart = [];
let filteredProducts = [...MOCK_PRODUCTS];

// --- DOM Elements ---
const loginView = document.getElementById('login-view');
const posView = document.getElementById('pos-view');
const loginForm = document.getElementById('login-form');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const loginBtn = document.getElementById('login-btn');
const loginError = document.getElementById('login-error');

const currentUserName = document.getElementById('current-user-name');
const logoutBtn = document.getElementById('logout-btn');
const productsGrid = document.getElementById('products-grid');
const searchProduct = document.getElementById('search-product');

const cartItemsContainer = document.getElementById('cart-items');
const cartSubtotalEl = document.getElementById('cart-subtotal');
const cartTotalEl = document.getElementById('cart-total');
const checkoutBtn = document.getElementById('checkout-btn');

const toast = document.getElementById('toast-notification');
const toastMessage = document.getElementById('toast-message');

// --- Initialization ---
function init() {
    // Check if user is logged in (localStorage simulation)
    const storedUser = localStorage.getItem('a1click_user');
    if (storedUser) {
        currentUser = JSON.parse(storedUser);
        showPOS();
    } else {
        showLogin();
    }

    setupEventListeners();
}

function setupEventListeners() {
    // Login
    loginForm.addEventListener('submit', handleLogin);
    
    // Logout
    logoutBtn.addEventListener('click', handleLogout);

    // POS Search
    searchProduct.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        filteredProducts = MOCK_PRODUCTS.filter(p => p.name.toLowerCase().includes(term));
        renderProducts();
    });

    // Checkout
    checkoutBtn.addEventListener('click', handleCheckout);
}

// --- Navigation ---
function showLogin() {
    posView.classList.remove('active');
    loginView.classList.add('active');
}

function showPOS() {
    loginView.classList.remove('active');
    posView.classList.add('active');
    currentUserName.textContent = `Hola, ${currentUser.name}`;
    renderProducts();
    renderCart();
}

// --- Handlers ---
async function handleLogin(e) {
    e.preventDefault();
    loginError.textContent = '';
    
    const user = usernameInput.value.trim();
    const pass = passwordInput.value;

    if (!user || !pass) return;

    loginBtn.classList.add('loading');
    loginBtn.disabled = true;

    try {
        const userData = await authService.login(user, pass);
        currentUser = userData;
        localStorage.setItem('a1click_user', JSON.stringify(userData));
        showPOS();
        // Clear form
        usernameInput.value = '';
        passwordInput.value = '';
    } catch (err) {
        loginError.textContent = err.message;
    } finally {
        loginBtn.classList.remove('loading');
        loginBtn.disabled = false;
    }
}

function handleLogout() {
    currentUser = null;
    cart = [];
    localStorage.removeItem('a1click_user');
    showLogin();
}

// --- Products Rendering ---
function renderProducts() {
    productsGrid.innerHTML = '';
    
    if (filteredProducts.length === 0) {
        productsGrid.innerHTML = '<p style="color: var(--text-muted); grid-column: 1/-1;">No se encontraron productos.</p>';
        return;
    }

    filteredProducts.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
            <h4>${product.name}</h4>
            <span class="price">${formatCurrency(product.price)}</span>
            <span class="stock">Stock: ${product.stock}</span>
        `;
        
        card.addEventListener('click', () => addToCart(product));
        productsGrid.appendChild(card);
    });
}

// --- Cart Logic ---
function addToCart(product) {
    const existingItem = cart.find(item => item.product.id === product.id);
    if (existingItem) {
        // Enforce mock stock limit
        if (existingItem.quantity < product.stock) {
            existingItem.quantity += 1;
        } else {
            showToast('Stock insuficiente', true);
            return;
        }
    } else {
        cart.push({ product, quantity: 1 });
    }
    renderCart();
}

function updateQuantity(productId, change) {
    const itemIndex = cart.findIndex(item => item.product.id === productId);
    if (itemIndex > -1) {
        const newQty = cart[itemIndex].quantity + change;
        if (newQty <= 0) {
            cart.splice(itemIndex, 1);
        } else if (newQty > cart[itemIndex].product.stock) {
            showToast('Stock insuficiente', true);
        } else {
            cart[itemIndex].quantity = newQty;
        }
        renderCart();
    }
}

function renderCart() {
    cartItemsContainer.innerHTML = '';
    
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<div class="empty-cart-message">El carrito está vacío</div>';
        checkoutBtn.disabled = true;
        cartSubtotalEl.textContent = '$0';
        cartTotalEl.textContent = '$0';
        return;
    }

    checkoutBtn.disabled = false;
    let total = 0;

    cart.forEach(item => {
        const subtotal = item.product.price * item.quantity;
        total += subtotal;

        const itemEl = document.createElement('div');
        itemEl.className = 'cart-item';
        
        const info = document.createElement('div');
        info.className = 'item-info';
        info.innerHTML = `
            <h4>${item.product.name}</h4>
            <p>${formatCurrency(item.product.price)} c/u</p>
        `;

        const actions = document.createElement('div');
        actions.className = 'item-actions';
        
        const btnMinus = document.createElement('button');
        btnMinus.className = 'qty-btn';
        btnMinus.textContent = '-';
        btnMinus.onclick = () => updateQuantity(item.product.id, -1);
        
        const qtySpan = document.createElement('span');
        qtySpan.textContent = item.quantity;
        
        const btnPlus = document.createElement('button');
        btnPlus.className = 'qty-btn';
        btnPlus.textContent = '+';
        btnPlus.onclick = () => updateQuantity(item.product.id, 1);
        
        actions.appendChild(btnMinus);
        actions.appendChild(qtySpan);
        actions.appendChild(btnPlus);

        itemEl.appendChild(info);
        itemEl.appendChild(actions);
        cartItemsContainer.appendChild(itemEl);
    });

    const formattedTotal = formatCurrency(total);
    cartSubtotalEl.textContent = formattedTotal;
    cartTotalEl.textContent = formattedTotal;
}

// --- Checkout ---
async function handleCheckout() {
    if (cart.length === 0) return;

    checkoutBtn.disabled = true;
    checkoutBtn.textContent = 'Procesando...';

    const total = cart.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);

    try {
        const response = await ventaService.procesarVenta(cart, total, currentUser.username);
        if (response.success) {
            showToast(`Venta #${response.orden.id} procesada con éxito`);
            cart = [];
            renderCart();
        }
    } catch (err) {
        showToast('Error al procesar la venta', true);
    } finally {
        checkoutBtn.textContent = 'Procesar Venta';
        checkoutBtn.disabled = cart.length === 0;
    }
}

// --- Utils ---
function formatCurrency(amount) {
    return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(amount);
}

function showToast(message, isError = false) {
    toastMessage.textContent = message;
    toast.style.background = isError ? '#ef4444' : 'var(--success)';
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Run app
init();
