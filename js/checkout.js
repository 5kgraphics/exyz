// Cart functionality for digital products (single quantity per product)
class CheckoutCart extends Cart {
    constructor() {
        super(); // Call parent constructor first
        this.items = this.loadCart();
        this.updateCartCount();
    }
    
    // Load cart from localStorage
    loadCart() {
        const cartData = localStorage.getItem('digitalStoreCart');
        const consent = localStorage.getItem('gdpr-cart-consent');
        
        // Only load cart if GDPR consent is given
        if (consent !== 'true') {
            return [];
        }
        
        try {
            return cartData ? JSON.parse(cartData) : [];
        } catch (e) {
            console.error('Error parsing cart data:', e);
            return [];
        }
    }
    
    // Save cart to localStorage
    saveCart() {
        localStorage.setItem('digitalStoreCart', JSON.stringify(this.items));
    }
    
    // Check if product is already in cart
    isProductInCart(productId) {
        return this.items.some(item => item.id === productId);
    }
    
    // Add item to cart (single quantity only)
    addItem(productId) {
        // Check if product is already in cart
        if (this.isProductInCart(productId)) {
            this.showNotification('This product is already in your cart!', 'info');
            return false;
        }
        
        const product = window.getProductById ? window.getProductById(productId) : null;
        if (!product) {
            console.error('Product not found:', productId);
            return false;
        }
        
        // Add product with quantity 1 (cannot add more)
        this.items.push({
            id: productId,
            name: product.name,
            price: product.price, // Store USD price
            originalPriceUSD: product.price, // Keep original USD price
            quantity: 1, // Always 1 for digital products
            image: product.image,
            category: product.category,
            addedAt: Date.now()
        });
        
        this.saveCart();
        this.updateCartCount();
        this.updateCartDisplay();
        
        // Update product buttons on the page
        this.updateProductButtons();
        
        this.showNotification('Product added to cart!', 'success');
        return true;
    }
    
    // Remove item from cart
    removeItem(productId) {
        this.items = this.items.filter(item => item.id !== productId);
        this.saveCart();
        this.updateCartCount();
        this.updateCartDisplay();
        
        // Update product buttons on the page
        this.updateProductButtons();
        
        this.showNotification('Product removed from cart', 'info');
    }
    
    // Clear cart
    clearCart() {
        this.items = [];
        this.saveCart();
        this.updateCartCount();
        this.updateCartDisplay();
        
        // Update product buttons on the page
        this.updateProductButtons();
        
        this.showNotification('Cart cleared', 'info');
    }
    
    // Get cart total in USD - FIXED
    getTotal() {
        // Ensure items is always an array
        if (!Array.isArray(this.items)) {
            this.items = [];
            return 0;
        }
        
        return this.items.reduce((total, item) => {
            const price = parseFloat(item.price) || 0;
            return total + price;
        }, 0);
    }
    
    // Get cart total in current currency
    getTotalInCurrentCurrency() {
        const totalUSD = this.getTotal();
        return this.convertPrice(totalUSD);
    }
    
    // Convert USD price to current currency
    convertPrice(priceUSD) {
        if (window.currencyManager && window.currencyManager.convertPrice) {
            return window.currencyManager.convertPrice(priceUSD);
        }
        return priceUSD;
    }
    
    // Format price with currency symbol
    formatPrice(amount) {
        if (window.currencyManager && window.currencyManager.formatPrice) {
            return window.currencyManager.formatPrice(amount);
        }
        return `$${amount.toFixed(2)}`;
    }
    
    // Get current currency symbol
    getCurrencySymbol() {
        if (window.currencyManager && window.currencyManager.getCurrencySymbol) {
            const currency = localStorage.getItem('preferred_currency') || 'USD';
            return window.currencyManager.getCurrencySymbol(currency);
        }
        return '$';
    }
    
    // Get item count (each product counts as 1)
    getItemCount() {
        return Array.isArray(this.items) ? this.items.length : 0;
    }
    
    // Update cart count display
    updateCartCount() {
        const cartCount = document.querySelector('.cart-count');
        if (cartCount) {
            const count = this.getItemCount();
            cartCount.textContent = count;
            cartCount.style.display = count > 0 ? 'flex' : 'none';
        }
    }
    
    // Update cart display with current currency
    updateCartDisplay() {
        const cartItemsContainer = document.getElementById('cart-items');
        const cartTotalElement = document.getElementById('cart-total');
        
        if (!cartItemsContainer || !cartTotalElement) return;
        
        // Ensure items is an array
        if (!Array.isArray(this.items)) {
            this.items = [];
            this.saveCart();
        }
        
        if (this.items.length === 0) {
            cartItemsContainer.innerHTML = `
                <div class="empty-cart">
                    <i class="fas fa-shopping-cart"></i>
                    <p>Your cart is empty</p>
                </div>
            `;
            cartTotalElement.textContent = this.formatPrice(0);
            return;
        }
        
        // Get current currency
        const currentCurrency = localStorage.getItem('preferred_currency') || 'USD';
        const currencySymbol = this.getCurrencySymbol();
        
        // Add warning message for digital products
        let cartHTML = `
            <div class="cart-warning">
                <i class="fas fa-info-circle"></i>
                Digital products: Only one quantity per item allowed
            </div>
        `;
        
        // Add currency indicator
        cartHTML += `
            <div class="cart-currency-indicator">
                <i class="fas fa-money-bill-wave"></i>
                Prices in ${currentCurrency} (${currencySymbol})
            </div>
        `;
        
        // Use for loop instead of forEach to avoid potential issues
        for (let i = 0; i < this.items.length; i++) {
            const item = this.items[i];
            if (!item || typeof item !== 'object') continue;
            
            // Convert price to current currency
            const displayPrice = this.formatPrice(item.price);
            
            cartHTML += `
                <div class="cart-item" data-id="${item.id}">
                    <div class="cart-item-image">
                        <img src="${item.image}" alt="${item.name}">
                    </div>
                    <div class="cart-item-info">
                        <div class="cart-item-title">${item.name}</div>
                        <div class="cart-item-price" data-price-usd="${item.price}">
                            ${displayPrice}
                        </div>
                        <div class="cart-item-category">
                            <small>${item.category}</small>
                        </div>
                        <div class="cart-item-actions">
                            <button class="remove-item" data-id="${item.id}" title="Remove from cart">
                                <i class="fas fa-trash"></i> Remove
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }
        
        cartItemsContainer.innerHTML = cartHTML;
        
        // Update cart total in current currency
        const totalInCurrentCurrency = this.getTotalInCurrentCurrency();
        cartTotalElement.textContent = this.formatPrice(totalInCurrentCurrency);
        
        // Add event listeners to remove buttons
        const removeButtons = cartItemsContainer.querySelectorAll('.remove-item');
        for (let i = 0; i < removeButtons.length; i++) {
            removeButtons[i].addEventListener('click', (e) => {
                const button = e.target.closest('.remove-item');
                if (!button) return;
                const id = parseInt(button.getAttribute('data-id'));
                this.removeItem(id);
            });
        }
    }
    
    // Update cart prices when currency changes
    updateCartCurrency() {
        // Update all cart item prices
        document.querySelectorAll('.cart-item-price').forEach(priceElement => {
            const priceUSD = parseFloat(priceElement.dataset.priceUsd);
            if (!isNaN(priceUSD)) {
                priceElement.textContent = this.formatPrice(priceUSD);
            }
        });
        
        // Update cart total
        const cartTotalElement = document.getElementById('cart-total');
        if (cartTotalElement) {
            const totalInCurrentCurrency = this.getTotalInCurrentCurrency();
            cartTotalElement.textContent = this.formatPrice(totalInCurrentCurrency);
        }
    }
    
    // Update add to cart buttons on product cards
    updateProductButtons() {
        document.querySelectorAll('.add-to-cart').forEach(button => {
            const productId = parseInt(button.getAttribute('data-id'));
            if (isNaN(productId)) return;
            
            const isInCart = this.isProductInCart(productId);
            
            if (isInCart) {
                button.classList.remove('btn-primary');
                button.classList.add('btn-secondary', 'in-cart');
                button.innerHTML = '<i class="fas fa-check"></i> In Cart';
                button.disabled = true;
            } else {
                button.classList.remove('btn-secondary', 'in-cart');
                button.classList.add('btn-primary');
                button.innerHTML = '<i class="fas fa-cart-plus"></i> Add to Cart';
                button.disabled = false;
            }
        });
    }
    
    // Show notification
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.classList.add('show');
        }, 10);
        
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                notification.remove();
            }, 300);
        }, 3000);
    }
}

// Initialize cart - Check if it already exists
if (!window.cart) {
    window.cart = new CheckoutCart();
} else {
    console.warn('Cart already initialized');
}

// Cart UI functionality
document.addEventListener('DOMContentLoaded', function() {
    const cartIcon = document.getElementById('cart-icon');
    const closeCart = document.getElementById('close-cart');
    const cartSidebar = document.getElementById('cart-sidebar');
    const cartOverlay = document.getElementById('cart-overlay');
    const clearCartBtn = document.getElementById('clear-cart');
    const checkoutBtn = document.getElementById('checkout-btn');
    const currencySelector = document.getElementById('currency-selector');
    
    // Open cart
    if (cartIcon) {
        cartIcon.addEventListener('click', () => {
            cartSidebar.classList.add('open');
            cartOverlay.classList.add('show');
            window.cart.updateCartDisplay();
            
            // Update currency selector in cart if it exists
            if (currencySelector) {
                const currentCurrency = localStorage.getItem('preferred_currency') || 'USD';
                currencySelector.value = currentCurrency;
            }
        });
    }
    
    // Close cart
    if (closeCart) {
        closeCart.addEventListener('click', () => {
            cartSidebar.classList.remove('open');
            cartOverlay.classList.remove('show');
        });
    }
    
    // Close cart on overlay click
    if (cartOverlay) {
        cartOverlay.addEventListener('click', () => {
            cartSidebar.classList.remove('open');
            cartOverlay.classList.remove('show');
        });
    }
    
    // Clear cart
    if (clearCartBtn) {
        clearCartBtn.addEventListener('click', () => {
            if (confirm('Are you sure you want to clear your cart?')) {
                window.cart.clearCart();
            }
        });
    }
    
    // Checkout - REDIRECT TO CHECKOUT PAGE
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', () => {
            if (window.cart.items.length === 0) {
                window.cart.showNotification('Your cart is empty!', 'error');
                return;
            }
            
            // Close cart sidebar
            cartSidebar.classList.remove('open');
            cartOverlay.classList.remove('show');
            
            // Show notification
            window.cart.showNotification('Redirecting to checkout...', 'success');
            
            // Redirect to checkout page after short delay
            setTimeout(() => {
                window.location.href = 'checkout.html';
            }, 800);
        });
    }
    
    // Currency selector change (if exists in cart sidebar)
    if (currencySelector) {
        currencySelector.addEventListener('change', function(e) {
            const newCurrency = e.target.value;
            localStorage.setItem('preferred_currency', newCurrency);
            
            // Update cart prices
            window.cart.updateCartCurrency();
            
            // Dispatch event for other components
            const event = new Event('cartCurrencyChanged');
            document.dispatchEvent(event);
            
            // Show notification
            window.cart.showNotification(`Currency changed to ${newCurrency}`, 'info');
        });
    }
    
    // Listen for currency changes from header selector
    document.addEventListener('currencyChanged', function() {
        // Update cart display with new currency
        if (cartSidebar && cartSidebar.classList.contains('open')) {
            window.cart.updateCartDisplay();
        }
        
        // Update currency selector in cart
        if (currencySelector) {
            const currentCurrency = localStorage.getItem('preferred_currency') || 'USD';
            currencySelector.value = currentCurrency;
        }
    });
    
    // Initialize cart display
    if (window.cart) {
        window.cart.updateCartDisplay();
    }
});

// Add to cart function (called from products.js)
function addToCart(productId) {
    if (window.cart) {
        return window.cart.addItem(productId);
    }
    console.error('Cart not initialized');
    return false;
}

// Expose cart functions for currency manager
if (window.currencyManager) {
    // Update cart when currency changes
    const originalSetCurrency = window.currencyManager.setCurrency;
    window.currencyManager.setCurrency = function(currency) {
        originalSetCurrency.call(this, currency);
        
        // Update cart if it's open
        if (window.cart) {
            window.cart.updateCartCurrency();
        }
        
        // Dispatch event
        const event = new Event('currencyChanged');
        document.dispatchEvent(event);
    };
}

// Make cart available globally
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { addToCart, CheckoutCart };
}