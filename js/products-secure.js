// Products Secure JavaScript - FIXED VERSION
document.addEventListener('DOMContentLoaded', async function() {
    console.log('Products Module Initialized');
    
    // Configuration
    const CONFIG = {
        apiEndpoints: {
            products: '/api/products.php',
            cart: '/api/cart.php',
            health: '/api/health.php'
        },
        retryAttempts: 3,
        retryDelay: 1000,
        timeout: 10000,
        demoMode: false
    };
    
    // State Management
    const state = {
        products: [],
        filteredProducts: [],
        csrfToken: null,
        currentCategory: 'all',
        currentSearch: '',
        isLoading: false,
        cartCount: 0,
        cartData: null,
        apiHealth: 'unknown'
    };
    
    // DOM Elements
    const elements = {
        productsContainer: document.getElementById('products-container'),
        searchInput: document.getElementById('search-input'),
        searchButton: document.getElementById('search-button'),
        categoryFilter: document.getElementById('category-filter'),
        priceFilter: document.getElementById('price-filter'),
        sortBy: document.getElementById('sort-by'),
        clearFilters: document.getElementById('clear-filters'),
        cartCountBadge: document.querySelector('.cart-count')
    };
    
        // Initialize
    async function init() {
        console.log('Initializing products module...');
        
        if (!elements.productsContainer) {
            console.warn('Products container not found - this is normal if not on products page');
            return; // Exit gracefully instead of throwing error
        }
        
        // Check API health
        await checkApiHealth();
        
        // Load cart from storage
        loadCartFromStorage();
        
        // Setup event listeners
        setupEventListeners();
        
        // Load products
        await loadProducts();
        
        console.log('Products module initialized successfully');
    }
    
       // API Health Check - UPDATED
    async function checkApiHealth() {
        try {
            // Try to fetch health endpoint
            const response = await fetch('/api/health.php', {
                method: 'GET',
                headers: {
                    'Accept': 'application/json'
                }
            });
            
            // First check if we got any response
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            
            // Try to parse JSON
            const text = await response.text();
            let data;
            try {
                data = JSON.parse(text);
            } catch (parseError) {
                console.warn('Health check: Response not JSON:', text.substring(0, 100));
                throw new Error('Invalid JSON response');
            }
            
            state.apiHealth = data.status === 'healthy' ? 'healthy' : 'unhealthy';
            CONFIG.demoMode = state.apiHealth !== 'healthy';
            
            console.log(`API Health: ${state.apiHealth}, Demo Mode: ${CONFIG.demoMode}`);
            
            if (CONFIG.demoMode) {
                console.log('Running in offline/demo mode');
            }
        } catch (error) {
            console.warn('API health check failed, using demo mode:', error.message);
            state.apiHealth = 'unhealthy';
            CONFIG.demoMode = true;
            
            // Create a demo CSRF token
            state.csrfToken = 'demo_' + Math.random().toString(36).substr(2, 9);
        }
    }
    
    // Load Products
    async function loadProducts(category = 'all', search = '') {
        if (state.isLoading) return;
        
        state.isLoading = true;
        state.currentCategory = category;
        state.currentSearch = search;
        
        showLoadingState();
        
        try {
            let products = [];
            
            if (CONFIG.demoMode) {
                console.log('Loading demo products (offline mode)');
                products = getDemoProducts();
                state.csrfToken = generateLocalToken();
            } else {
                console.log('Loading products from API');
                const data = await fetchProductsFromAPI(category, search);
                products = data.products || [];
                state.csrfToken = data.csrf_token;
            }
            
            state.products = products;
            state.filteredProducts = [...products];
            
            renderProducts();
            updateFilters();
            
        } catch (error) {
            console.error('Failed to load products:', error);
            handleLoadError(error);
        } finally {
            state.isLoading = false;
            hideLoadingState();
        }
    }
    
    // Fetch Products from API with retry logic
    async function fetchProductsFromAPI(category, search) {
        let lastError;
        
        for (let attempt = 1; attempt <= CONFIG.retryAttempts; attempt++) {
            try {
                const url = new URL(CONFIG.apiEndpoints.products, window.location.origin);
                if (category && category !== 'all') url.searchParams.append('category', category);
                if (search) url.searchParams.append('search', search);
                
                const response = await fetchWithTimeout(url.toString(), {
                    method: 'GET',
                    headers: {
                        'Accept': 'application/json',
                        'Cache-Control': 'no-cache'
                    }
                }, CONFIG.timeout);
                
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
                
                const data = await response.json();
                
                if (!data.success || !data.data) {
                    throw new Error('Invalid response format');
                }
                
                return data.data;
                
            } catch (error) {
                lastError = error;
                console.warn(`API attempt ${attempt} failed:`, error.message);
                
                if (attempt < CONFIG.retryAttempts) {
                    await sleep(CONFIG.retryDelay * attempt);
                }
            }
        }
        
        throw lastError;
    }
    
    // Render Products
    function renderProducts() {
        if (!elements.productsContainer) return;
        
        elements.productsContainer.innerHTML = '';
        
        if (state.filteredProducts.length === 0) {
            renderNoProducts();
            return;
        }
        
        const fragment = document.createDocumentFragment();
        
        state.filteredProducts.forEach(product => {
            const productCard = createProductCard(product);
            fragment.appendChild(productCard);
        });
        
        elements.productsContainer.appendChild(fragment);
        attachCartEventListeners();
    }
    
    // Create Product Card Element
    function createProductCard(product) {
        const isInCart = isProductInCart(product.id);
        const currentCurrency = localStorage.getItem('preferred_currency') || 'USD';
        const displayPrice = formatPrice(product.price, currentCurrency);
        
        const card = document.createElement('div');
        card.className = 'product-card';
        card.dataset.productId = product.id;
        card.dataset.category = product.category || 'uncategorized';
        card.dataset.price = product.price || 0;
        
        card.innerHTML = `
            <div class="product-image">
                <img src="${validateImageUrl(product.image)}" 
                     alt="${escapeHtml(product.name || 'Product')}" 
                     loading="lazy"
                     onerror="this.src='https://via.placeholder.com/300x200/2d3748/ffffff?text=Product+Image'">
                ${product.category ? `<span class="product-badge">${escapeHtml(product.category)}</span>` : ''}
            </div>
            <div class="product-info">
                ${product.category ? `<span class="product-category">${escapeHtml(product.category)}</span>` : ''}
                <h3 class="product-title">${escapeHtml(product.name || 'Untitled Product')}</h3>
                <p class="product-description">${escapeHtml(product.description || 'No description available')}</p>
                <div class="product-price" data-price-usd="${product.price || 0}">
                    ${displayPrice}
                </div>
                <div class="product-actions">
                    <button class="btn ${isInCart ? 'btn-secondary in-cart' : 'btn-primary'} add-to-cart-btn" 
                            data-product-id="${product.id}"
                            ${isInCart ? 'disabled' : ''}
                            aria-label="${isInCart ? 'Already in cart' : 'Add to cart'}">
                        <i class="fas ${isInCart ? 'fa-check' : 'fa-cart-plus'}"></i> 
                        ${isInCart ? 'In Cart' : 'Add to Cart'}
                    </button>
                    <a href="product.html?id=${encodeURIComponent(product.id)}" class="btn btn-secondary">
                        <i class="fas fa-info-circle"></i> Details
                    </a>
                </div>
            </div>
        `;
        
        return card;
    }
    
    // Add to Cart
    async function addToCart(product) {
        if (!product || !product.id) {
            showNotification('Invalid product', 'error');
            return false;
        }
        
        const button = document.querySelector(`.add-to-cart-btn[data-product-id="${product.id}"]`);
        const originalContent = button?.innerHTML || '';
        
        // Update UI immediately
        if (button) {
            button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding...';
            button.disabled = true;
        }
        
        try {
            // Add to local storage first (instant feedback)
            const localSuccess = addToLocalCart(product);
            
            if (!localSuccess) {
                throw new Error('Failed to save to local cart');
            }
            
            // Try to sync with server if API is healthy
            if (!CONFIG.demoMode) {
                await syncCartWithServer(product);
            }
            
            // Update button state
            if (button) {
                button.classList.remove('btn-primary');
                button.classList.add('btn-secondary', 'in-cart');
                button.innerHTML = '<i class="fas fa-check"></i> In Cart';
                button.disabled = true;
            }
            
            // Update cart count
            updateCartCount();
            
            // Show success message
            const message = CONFIG.demoMode 
                ? `${product.name} added to local cart (offline mode)`
                : `${product.name} added to cart!`;
                
            showNotification(message, 'success');
            
            return true;
            
        } catch (error) {
            console.error('Add to cart failed:', error);
            
            // Revert button state
            if (button) {
                button.innerHTML = originalContent;
                button.disabled = false;
            }
            
            showNotification('Failed to add to cart. Please try again.', 'error');
            return false;
        }
    }
    
    // Add to Local Cart
    function addToLocalCart(product) {
        try {
            let cart = JSON.parse(localStorage.getItem('digitalStoreCart')) || {
                version: '1.0',
                items: [],
                total: 0,
                currency: 'USD',
                created_at: Date.now(),
                updated_at: Date.now(),
                is_demo: CONFIG.demoMode
            };
            
            // Check if product already exists
            const existingIndex = cart.items.findIndex(item => item.id === product.id);
            
            if (existingIndex >= 0) {
                // Update existing item
                cart.items[existingIndex].quantity += 1;
                cart.items[existingIndex].updated_at = Date.now();
            } else {
                // Add new item
                cart.items.push({
                    id: product.id,
                    name: product.name || 'Unknown Product',
                    price: product.price || 0,
                    image: product.image || '',
                    category: product.category || 'uncategorized',
                    quantity: 1,
                    added_at: Date.now(),
                    updated_at: Date.now(),
                    is_demo: product.id.startsWith('demo_') || CONFIG.demoMode
                });
            }
            
            // Recalculate total
            cart.total = cart.items.reduce((sum, item) => {
                return sum + (parseFloat(item.price) || 0) * (parseInt(item.quantity) || 1);
            }, 0);
            
            cart.updated_at = Date.now();
            cart.is_demo = CONFIG.demoMode;
            
            localStorage.setItem('digitalStoreCart', JSON.stringify(cart));
            state.cartData = cart;
            state.cartCount = cart.items.length;
            
            return true;
            
        } catch (error) {
            console.error('Local cart save error:', error);
            return false;
        }
    }
    
    // Sync Cart with Server
    async function syncCartWithServer(product) {
        try {
            const response = await fetch(CONFIG.apiEndpoints.cart, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-Token': state.csrfToken || ''
                },
                body: JSON.stringify({
                    action: 'add',
                    product_id: product.id,
                    product_name: product.name,
                    product_price: product.price,
                    product_image: product.image,
                    product_category: product.category,
                    csrf_token: state.csrfToken
                })
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            
            const data = await response.json();
            
            if (!data.success) {
                throw new Error(data.error || 'Server cart error');
            }
            
            // Update CSRF token if provided
            if (data.data?.csrf_token) {
                state.csrfToken = data.data.csrf_token;
            }
            
            return true;
            
        } catch (error) {
            console.warn('Cart sync failed:', error.message);
            // Don't throw - this is optional sync
            return false;
        }
    }
    
    // Check if Product is in Cart
    function isProductInCart(productId) {
        if (!state.cartData || !state.cartData.items) return false;
        return state.cartData.items.some(item => item.id === productId);
    }
    
    // Load Cart from Storage
    function loadCartFromStorage() {
        try {
            const cartJson = localStorage.getItem('digitalStoreCart');
            if (!cartJson) return;
            
            state.cartData = JSON.parse(cartJson);
            state.cartCount = state.cartData?.items?.length || 0;
            
            // Validate cart data structure
            if (!state.cartData.items || !Array.isArray(state.cartData.items)) {
                state.cartData = {
                    items: [],
                    total: 0,
                    currency: 'USD',
                    updated_at: Date.now()
                };
                localStorage.setItem('digitalStoreCart', JSON.stringify(state.cartData));
            }
            
        } catch (error) {
            console.error('Failed to load cart from storage:', error);
            state.cartData = {
                items: [],
                total: 0,
                currency: 'USD',
                updated_at: Date.now()
            };
        }
    }
    
    // Update Cart Count
    function updateCartCount() {
        try {
            // Prevent infinite recursion
            if (window._updatingCartCount) return;
            window._updatingCartCount = true;
            
            const cartCountElements = document.querySelectorAll('.cart-count');
            const count = state.cartCount || 0;
            
            cartCountElements.forEach(element => {
                element.textContent = count;
                element.style.display = count > 0 ? 'inline-block' : 'none';
            });
            
            // Dispatch event only once
            if (!window._cartEventDispatched) {
                window._cartEventDispatched = true;
                setTimeout(() => {
                    window.dispatchEvent(new CustomEvent('cartUpdated', {
                        detail: { count: count, data: state.cartData }
                    }));
                    window._cartEventDispatched = false;
                }, 100);
            }
            
            window._updatingCartCount = false;
            return count;
            
        } catch (e) {
            console.error('Error updating cart count:', e);
            window._updatingCartCount = false;
            return 0;
        }
    }
    
    // Filter and Sort Products
    function filterProducts() {
        const searchTerm = elements.searchInput ? elements.searchInput.value.toLowerCase().trim() : '';
        const category = elements.categoryFilter ? elements.categoryFilter.value : 'all';
        const priceRange = elements.priceFilter ? elements.priceFilter.value : 'all';
        const sortBy = elements.sortBy ? elements.sortBy.value : 'featured';
        
        let filtered = [...state.products];
        
        // Apply filters
        if (searchTerm) {
            filtered = filtered.filter(product => {
                const name = (product.name || '').toLowerCase();
                const desc = (product.description || '').toLowerCase();
                const category = (product.category || '').toLowerCase();
                return name.includes(searchTerm) || desc.includes(searchTerm) || category.includes(searchTerm);
            });
        }
        
        if (category !== 'all') {
            filtered = filtered.filter(product => product.category === category);
        }
        
        if (priceRange !== 'all') {
            filtered = filtered.filter(product => {
                const price = parseFloat(product.price) || 0;
                const [min, max] = priceRange.split('-').map(val => {
                    if (val.endsWith('+')) return parseFloat(val);
                    return parseFloat(val);
                });
                
                if (priceRange.endsWith('+')) {
                    return price >= min;
                } else {
                    return price >= min && price <= max;
                }
            });
        }
        
        // Apply sorting
        switch (sortBy) {
            case 'price-low':
                filtered.sort((a, b) => (parseFloat(a.price) || 0) - (parseFloat(b.price) || 0));
                break;
            case 'price-high':
                filtered.sort((a, b) => (parseFloat(b.price) || 0) - (parseFloat(a.price) || 0));
                break;
            case 'name':
                filtered.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
                break;
            case 'newest':
                filtered.sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
                break;
            // 'featured' - no sorting
        }
        
        state.filteredProducts = filtered;
        renderProducts();
    }
    
    // Update Filter UI
    function updateFilters() {
        // Update category filter options based on available products
        const categories = ['all', ...new Set(state.products.map(p => p.category).filter(Boolean))];
        
        if (elements.categoryFilter) {
            elements.categoryFilter.innerHTML = categories.map(cat => 
                `<option value="${escapeHtml(cat)}">${capitalizeFirst(cat)}</option>`
            ).join('');
            
            if (state.currentCategory) {
                elements.categoryFilter.value = state.currentCategory;
            }
        }
        
        if (elements.searchInput && state.currentSearch) {
            elements.searchInput.value = state.currentSearch;
        }
    }
    
    // Setup Event Listeners
    function setupEventListeners() {
        // Search with debounce
        if (elements.searchInput) {
            let searchTimeout;
            elements.searchInput.addEventListener('input', () => {
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => {
                    loadProducts(state.currentCategory, elements.searchInput.value.trim());
                }, 500);
            });
        }
        
        // Search button
        if (elements.searchButton) {
            elements.searchButton.addEventListener('click', () => {
                loadProducts(state.currentCategory, elements.searchInput?.value.trim() || '');
            });
        }
        
        // Category filter
        if (elements.categoryFilter) {
            elements.categoryFilter.addEventListener('change', () => {
                loadProducts(elements.categoryFilter.value, state.currentSearch);
            });
        }
        
        // Price filter (client-side)
        if (elements.priceFilter) {
            elements.priceFilter.addEventListener('change', filterProducts);
        }
        
        // Sort by
        if (elements.sortBy) {
            elements.sortBy.addEventListener('change', filterProducts);
        }
        
        // Clear filters
        if (elements.clearFilters) {
            elements.clearFilters.addEventListener('click', () => {
                if (elements.searchInput) elements.searchInput.value = '';
                if (elements.categoryFilter) elements.categoryFilter.value = 'all';
                if (elements.priceFilter) elements.priceFilter.value = 'all';
                if (elements.sortBy) elements.sortBy.value = 'featured';
                loadProducts('all', '');
            });
        }
        
        // Listen for cart updates from other pages
        window.addEventListener('cartUpdated', (event) => {
            state.cartData = event.detail.data;
            state.cartCount = event.detail.count;
            renderProducts(); // Update add-to-cart buttons
        });
        
        // Listen for currency changes
        window.addEventListener('currencyChanged', () => {
            renderProducts(); // Re-render with new currency
        });
    }
    
    // Attach Cart Event Listeners
    function attachCartEventListeners() {
        document.querySelectorAll('.add-to-cart-btn:not(:disabled)').forEach(button => {
            button.addEventListener('click', async () => {
                const productId = button.dataset.productId;
                const product = state.products.find(p => p.id === productId);
                
                if (product) {
                    await addToCart(product);
                }
            });
        });
    }
    
    // Error Handling
    function handleLoadError(error) {
        console.error('Products load error:', error);
        
        // Try to load from cache
        const cachedProducts = getCachedProducts();
        if (cachedProducts.length > 0) {
            state.products = cachedProducts;
            state.filteredProducts = [...cachedProducts];
            renderProducts();
            showNotification('Showing cached products', 'info');
            return;
        }
        
        // Fallback to demo products
        state.products = getDemoProducts();
        state.filteredProducts = [...state.products];
        state.csrfToken = generateLocalToken();
        CONFIG.demoMode = true;
        
        renderProducts();
        showNotification('Showing demo products (offline mode)', 'warning');
    }
    
    // Cache Management
    function getCachedProducts() {
        try {
            const cached = localStorage.getItem('cached_products');
            if (cached) {
                const data = JSON.parse(cached);
                // Check if cache is fresh (less than 1 hour old)
                if (Date.now() - (data.timestamp || 0) < 3600000) {
                    return data.products || [];
                }
            }
        } catch (error) {
            console.warn('Cache read error:', error);
        }
        return [];
    }
    
    function cacheProducts(products) {
        try {
            localStorage.setItem('cached_products', JSON.stringify({
                products: products,
                timestamp: Date.now()
            }));
        } catch (error) {
            console.warn('Cache write error:', error);
        }
    }
    
    // UI States
    function showLoadingState() {
        if (!elements.productsContainer) return;
        
        elements.productsContainer.innerHTML = `
            <div class="loading-state" style="grid-column: 1/-1; text-align: center; padding: 60px;">
                <div class="spinner" style="width: 50px; height: 50px; border: 4px solid rgba(0,0,0,0.1); border-top: 4px solid var(--primary-color); border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 20px;"></div>
                <p style="color: var(--text-secondary); font-size: 1.1rem;">Loading products...</p>
            </div>
        `;
    }
    
    function hideLoadingState() {
        // Loading state removed by renderProducts
    }
    
    function renderNoProducts() {
        if (!elements.productsContainer) return;
        
        elements.productsContainer.innerHTML = `
            <div class="no-products" style="grid-column: 1/-1; text-align: center; padding: 60px;">
                <i class="fas fa-search" style="font-size: 4rem; color: var(--text-secondary); margin-bottom: 20px;"></i>
                <h3 style="color: var(--text-color); margin-bottom: 10px;">No products found</h3>
                <p style="color: var(--text-secondary); margin-bottom: 30px;">Try adjusting your search or filters</p>
                <button class="btn btn-primary" onclick="location.reload()">
                    <i class="fas fa-redo"></i> Refresh Page
                </button>
            </div>
        `;
    }
    
    // Helper Functions
    function fetchWithTimeout(url, options, timeout) {
        return Promise.race([
            fetch(url, options),
            new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Request timeout')), timeout)
            )
        ]);
    }
    
    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    function capitalizeFirst(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }
    
    function formatPrice(price, currency) {
        const symbols = {
            'USD': '$', 'NGN': '₦', 'GHS': 'GH₵', 'KES': 'KSh',
            'ZAR': 'R', 'EUR': '€', 'GBP': '£', 'CAD': 'C$', 'AUD': 'A$'
        };
        
        const symbol = symbols[currency] || '$';
        const amount = parseFloat(price) || 0;
        return `${symbol}${amount.toFixed(2)}`;
    }
    
    function validateImageUrl(url) {
        if (!url || !url.startsWith('http')) {
            return 'https://via.placeholder.com/300x200/2d3748/ffffff?text=Product+Image';
        }
        return url;
    }
    
    function generateLocalToken() {
        return 'local_' + Math.random().toString(36).substr(2, 9);
    }
    
    // Demo Products
    function getDemoProducts() {
        return [
            {
                id: 'demo_001',
                name: 'Premium Business Template',
                description: 'Professional business template with modern design, fully responsive and customizable.',
                price: 49.99,
                category: 'templates',
                image: 'https://via.placeholder.com/300x200/4361ee/ffffff?text=Business+Template',
                created_at: Date.now() - 86400000
            },
            {
                id: 'demo_002',
                name: 'Modern UI Kit',
                description: 'Complete UI kit for modern web applications with 100+ components.',
                price: 29.99,
                category: 'graphics',
                image: 'https://via.placeholder.com/300x200/4cc9f0/ffffff?text=UI+Kit',
                created_at: Date.now() - 172800000
            },
            {
                id: 'demo_003',
                name: 'Web Development Course',
                description: 'Complete web development bootcamp from beginner to advanced levels.',
                price: 99.99,
                category: 'courses',
                image: 'https://via.placeholder.com/300x200/f72585/ffffff?text=Web+Course',
                created_at: Date.now() - 259200000
            }
        ];
    }
    
    // Notification System
    function showNotification(message, type = 'info', duration = 3000) {
        // Remove existing notifications
        document.querySelectorAll('.global-notification').forEach(n => n.remove());
        
        const notification = document.createElement('div');
        notification.className = `global-notification notification-${type}`;
        notification.setAttribute('role', 'alert');
        notification.setAttribute('aria-live', 'polite');
        
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle',
            info: 'info-circle'
        };
        
        notification.innerHTML = `
            <i class="fas fa-${icons[type] || 'info-circle'}"></i>
            <span>${escapeHtml(message)}</span>
        `;
        
        // Add styles if not present
        if (!document.querySelector('#notification-styles')) {
            const styles = document.createElement('style');
            styles.id = 'notification-styles';
            styles.textContent = `
                .global-notification {
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    padding: 16px 20px;
                    background: white;
                    border-left: 4px solid;
                    border-radius: 8px;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    z-index: 9999;
                    transform: translateX(400px);
                    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    max-width: 400px;
                    animation: slideIn 0.3s ease forwards;
                }
                @keyframes slideIn {
                    to { transform: translateX(0); }
                }
                .dark-mode .global-notification {
                    background: #2d3748;
                    color: white;
                }
                .notification-success { border-color: #10b981; }
                .notification-error { border-color: #ef4444; }
                .notification-warning { border-color: #f59e0b; }
                .notification-info { border-color: #3b82f6; }
                .notification-success i { color: #10b981; }
                .notification-error i { color: #ef4444; }
                .notification-warning i { color: #f59e0b; }
                .notification-info i { color: #3b82f6; }
                .notification-close {
                    background: none;
                    border: none;
                    color: #6b7280;
                    cursor: pointer;
                    padding: 4px;
                    margin-left: auto;
                }
                .notification-close:hover {
                    color: #374151;
                }
                .dark-mode .notification-close:hover {
                    color: #d1d5db;
                }
            `;
            document.head.appendChild(styles);
        }
        
        document.body.appendChild(notification);
        
        // Auto-remove
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease forwards';
            setTimeout(() => notification.remove(), 300);
        }, duration);
        
        // Add slideOut animation
        if (!document.querySelector('#notification-animations')) {
            const animStyles = document.createElement('style');
            animStyles.id = 'notification-animations';
            animStyles.textContent = `
                @keyframes slideOut {
                    from { transform: translateX(0); opacity: 1; }
                    to { transform: translateX(400px); opacity: 0; }
                }
            `;
            document.head.appendChild(animStyles);
        }
    }
    
    // Expose public API
    window.productsModule = {
        init,
        loadProducts,
        addToCart,
        updateCartCount,
        getState: () => ({ ...state }),
        showNotification,
        refresh: () => loadProducts(state.currentCategory, state.currentSearch)
    };
    
    // Initialize
    init();
});