// Cart functionality for digital products - FIXED VERSION
class Cart {
    constructor() {
        this.items = [];
        this.currentCurrency = localStorage.getItem('preferred_currency') || 'USD';
        this.loadCart();
        // Don't call updateCartCount in constructor to avoid recursion
    }
    
    // Load cart from localStorage - FIXED
    loadCart() {
        try {
            const cartData = localStorage.getItem('digitalStoreCart');
            const consent = localStorage.getItem('gdpr-cart-consent');
            
            // Only load cart if GDPR consent is given
            if (consent !== 'true') {
                this.items = [];
                this.saveCart();
                return;
            }
            
            if (cartData) {
                const parsed = JSON.parse(cartData);
                
                // FIX: Ensure items is always an array
                if (parsed && Array.isArray(parsed.items)) {
                    this.items = parsed.items;
                } else if (Array.isArray(parsed)) {
                    // Handle old format where cart was just an array
                    this.items = parsed;
                } else {
                    this.items = [];
                }
                
                // Validate each item
                this.items = this.items.filter(item => 
                    item && 
                    typeof item === 'object' && 
                    item.id !== undefined && 
                    item.name !== undefined
                );
                
            } else {
                this.items = [];
            }
            
        } catch (error) {
            console.error('Error loading cart:', error);
            this.items = [];
            this.saveCart();
        }
        
        // Update cart count after loading
        this.updateCartCount();
    }
    
    // Save cart to localStorage - FIXED
    saveCart() {
        try {
            const cartData = {
                items: this.items,
                currency: this.currentCurrency,
                total: this.getTotalUSD(),
                updated_at: Date.now(),
                version: '2.0' // Version marker
            };
            localStorage.setItem('digitalStoreCart', JSON.stringify(cartData));
            // FIXED: Don't call updateCartCount here to avoid recursion
        } catch (error) {
            console.error('Error saving cart:', error);
        }
    }
    
    // Check if product is already in cart
    isProductInCart(productId) {
        return this.items.some(item => String(item.id) === String(productId));
    }
    
    // Add item to cart (single quantity only) - FIXED
    addItem(productId, productData = {}) {
        // Check if product is already in cart
        if (this.isProductInCart(productId)) {
            this.showNotification('This product is already in your cart!', 'info');
            return false;
        }
        
        // Add product with quantity 1 (cannot add more for digital products)
        const newItem = {
            id: productId,
            name: productData.name || `Product ${productId}`,
            price: parseFloat(productData.price) || 0,
            originalPriceUSD: parseFloat(productData.price) || 0,
            quantity: 1, // Always 1 for digital products
            image: productData.image || 'https://via.placeholder.com/100',
            category: productData.category || 'uncategorized',
            addedAt: Date.now(),
            ...productData
        };
        
        this.items.push(newItem);
        this.saveCart();
        this.updateCartCount();
        this.updateCartDisplay();
        
        // Update product buttons on the page
        this.updateProductButtons();
        
        this.showNotification('Product added to cart!', 'success');
        return true;
    }
    
    // Remove item from cart - FIXED
    removeItem(productId) {
        const initialCount = this.items.length;
        this.items = this.items.filter(item => String(item.id) !== String(productId));
        
        if (this.items.length < initialCount) {
            this.saveCart();
            this.updateCartCount();
            this.updateCartDisplay();
            this.updateProductButtons();
            this.showNotification('Product removed from cart', 'info');
            return true;
        }
        return false;
    }
    
    // Clear cart - FIXED
    clearCart() {
        this.items = [];
        this.saveCart();
        this.updateCartCount();
        this.updateCartDisplay();
        this.updateProductButtons();
        this.showNotification('Cart cleared', 'info');
    }
    
    // Get cart total in USD - FIXED
    getTotalUSD() {
        if (!Array.isArray(this.items) || this.items.length === 0) {
            return 0;
        }
        
        return this.items.reduce((total, item) => {
            const price = parseFloat(item.price) || 0;
            return total + price;
        }, 0);
    }
    
    // Get cart total in current currency - FIXED
    getTotal() {
        const totalUSD = this.getTotalUSD();
        return this.convertPrice(totalUSD);
    }
    
    // SIMPLE EXCHANGE RATES (same as your site)
    getExchangeRates() {
        return {
            'USD': 1,
            'NGN': 1500,
            'GHS': 12,
            'KES': 150,
            'ZAR': 18,
            'EUR': 0.92,
            'GBP': 0.79,
            'CAD': 1.36,
            'AUD': 1.52
        };
    }
    
    // Convert USD price to current currency - FIXED
    convertPrice(priceUSD) {
        const rates = this.getExchangeRates();
        const rate = rates[this.currentCurrency] || 1;
        const converted = priceUSD * rate;
        
        // Round based on currency
        if (this.currentCurrency === 'NGN' || this.currentCurrency === 'KES') {
            return Math.round(converted);
        }
        return Math.round(converted * 100) / 100; // 2 decimal places
    }
    
    // Format price with currency symbol - FIXED
    formatPrice(amount) {
        const symbols = {
            'USD': '$',
            'NGN': '₦',
            'GHS': 'GH₵',
            'KES': 'KSh',
            'ZAR': 'R',
            'EUR': '€',
            'GBP': '£',
            'CAD': 'C$',
            'AUD': 'A$'
        };
        
        const symbol = symbols[this.currentCurrency] || '$';
        const amountNum = parseFloat(amount) || 0;
        
        // Format number
        let formattedAmount;
        if (this.currentCurrency === 'NGN' || this.currentCurrency === 'KES') {
            formattedAmount = amountNum.toLocaleString('en-US', {
                maximumFractionDigits: 0,
                minimumFractionDigits: 0
            });
        } else {
            formattedAmount = amountNum.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
        }
        
        return `${symbol}${formattedAmount}`;
    }
    
    // Get current currency symbol
    getCurrencySymbol() {
        const symbols = {
            'USD': '$',
            'NGN': '₦',
            'GHS': 'GH₵',
            'KES': 'KSh',
            'ZAR': 'R',
            'EUR': '€',
            'GBP': '£',
            'CAD': 'C$',
            'AUD': 'A$'
        };
        return symbols[this.currentCurrency] || '$';
    }
    
    // Update currency - FIXED
    setCurrency(currency) {
        if (currency !== this.currentCurrency) {
            this.currentCurrency = currency;
            localStorage.setItem('preferred_currency', currency);
            this.saveCart();
            this.updateCartDisplay();
            return true;
        }
        return false;
    }
    
    // Get item count (each product counts as 1) - FIXED
    getItemCount() {
        return Array.isArray(this.items) ? this.items.length : 0;
    }
    
    // Update cart count display - FIXED (no recursion)
    updateCartCount() {
        try {
            // Prevent infinite recursion
            if (window._updatingCartCount) return;
            window._updatingCartCount = true;
            
            const cartCountElements = document.querySelectorAll('.cart-count');
            const count = this.getItemCount();
            
            cartCountElements.forEach(element => {
                element.textContent = count;
                element.style.display = count > 0 ? 'flex' : 'none';
            });
            
            // FIXED: Only dispatch event, don't call updateCartCount again
            window.dispatchEvent(new CustomEvent('cartUpdated', {
                detail: { 
                    count: count, 
                    items: this.items,
                    total: this.getTotalUSD()
                }
            }));
            
            window._updatingCartCount = false;
            return count;
            
        } catch (error) {
            console.error('Error updating cart count:', error);
            window._updatingCartCount = false;
            return 0;
        }
    }
    
    // Update cart display with current currency - FIXED (no forEach errors)
    updateCartDisplay() {
        const cartItemsContainer = document.getElementById('cart-items');
        const cartTotalElement = document.getElementById('cart-total');
        
        if (!cartItemsContainer || !cartTotalElement) return;
        
        // Update current currency from localStorage
        const storedCurrency = localStorage.getItem('preferred_currency');
        if (storedCurrency && storedCurrency !== this.currentCurrency) {
            this.currentCurrency = storedCurrency;
        }
        
        // FIX: Check if items is an array before using it
        if (!Array.isArray(this.items)) {
            console.warn('Cart items is not an array, resetting');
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
        
        const currencySymbol = this.getCurrencySymbol();
        
        // Build cart HTML
        let cartHTML = `
            <div class="cart-warning">
                <i class="fas fa-info-circle"></i>
                Digital products: Only one quantity per item allowed
            </div>
            <div class="cart-currency-info">
                <i class="fas fa-money-bill-wave"></i>
                Showing prices in <strong>${this.currentCurrency}</strong> (${currencySymbol})
            </div>
        `;
        
        // FIX: Use for loop instead of forEach to ensure it works
        for (let i = 0; i < this.items.length; i++) {
            const item = this.items[i];
            if (!item || typeof item !== 'object') continue;
            
            const displayPrice = this.formatPrice(this.convertPrice(item.price || 0));
            
            cartHTML += `
                <div class="cart-item" data-id="${item.id}">
                    <div class="cart-item-image">
                        <img src="${item.image || 'https://via.placeholder.com/100'}" alt="${item.name || 'Product'}" 
                             onerror="this.src='https://via.placeholder.com/100'">
                    </div>
                    <div class="cart-item-info">
                        <div class="cart-item-title">${item.name || 'Product'}</div>
                        <div class="cart-item-price" data-price-usd="${item.price || 0}">
                            ${displayPrice}
                        </div>
                        <div class="cart-item-original">
                            <small>($${(item.price || 0).toFixed(2)} USD)</small>
                        </div>
                        <div class="cart-item-category">
                            <small>${item.category || 'uncategorized'}</small>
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
        
        // Update cart total
        const total = this.getTotal();
        cartTotalElement.textContent = this.formatPrice(total);
        
        // Add event listeners to remove buttons - FIXED
        const removeButtons = cartItemsContainer.querySelectorAll('.remove-item');
        for (let i = 0; i < removeButtons.length; i++) {
            removeButtons[i].addEventListener('click', (e) => {
                const id = e.target.closest('.remove-item').getAttribute('data-id');
                this.removeItem(id);
            });
        }
        
        // Update currency selector in cart if it exists
        const cartCurrencySelector = document.getElementById('cart-currency-selector');
        if (cartCurrencySelector) {
            cartCurrencySelector.value = this.currentCurrency;
        }
    }
    
    // Update add to cart buttons on product cards - FIXED
    updateProductButtons() {
        const addToCartButtons = document.querySelectorAll('.add-to-cart');
        
        for (let i = 0; i < addToCartButtons.length; i++) {
            const button = addToCartButtons[i];
            const productId = button.getAttribute('data-id');
            
            if (!productId) continue;
            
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
        }
    }
    
    // Show notification - FIXED
    showNotification(message, type = 'info') {
        try {
            // Remove existing notifications
            const existingNotifications = document.querySelectorAll('.cart-notification');
            existingNotifications.forEach(n => n.remove());
            
            const notification = document.createElement('div');
            notification.className = `cart-notification notification ${type}`;
            notification.innerHTML = `
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
                <span>${message}</span>
            `;
            
            // Add styles if not present
            if (!document.querySelector('#cart-notification-styles')) {
                const style = document.createElement('style');
                style.id = 'cart-notification-styles';
                style.textContent = `
                    .cart-notification {
                        position: fixed;
                        top: 80px;
                        right: 20px;
                        padding: 12px 20px;
                        background: white;
                        border-left: 4px solid;
                        border-radius: 6px;
                        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                        display: flex;
                        align-items: center;
                        gap: 10px;
                        z-index: 9999;
                        animation: slideInRight 0.3s ease;
                    }
                    @keyframes slideInRight {
                        from { transform: translateX(100%); opacity: 0; }
                        to { transform: translateX(0); opacity: 1; }
                    }
                    .cart-notification.success { border-color: #4CAF50; }
                    .cart-notification.error { border-color: #f44336; }
                    .cart-notification.info { border-color: #2196F3; }
                    .cart-notification i {
                        font-size: 1.2em;
                    }
                `;
                document.head.appendChild(style);
            }
            
            document.body.appendChild(notification);
            
            // Auto-remove after 3 seconds
            setTimeout(() => {
                notification.style.animation = 'slideOutRight 0.3s ease forwards';
                setTimeout(() => notification.remove(), 300);
            }, 3000);
            
            // Add slideOut animation
            if (!document.querySelector('#cart-notification-animations')) {
                const animStyle = document.createElement('style');
                animStyle.id = 'cart-notification-animations';
                animStyle.textContent = `
                    @keyframes slideOutRight {
                        from { transform: translateX(0); opacity: 1; }
                        to { transform: translateX(100%); opacity: 0; }
                    }
                `;
                document.head.appendChild(animStyle);
            }
            
        } catch (error) {
            console.error('Error showing notification:', error);
        }
    }
}

// Initialize cart globally
const cart = new Cart();

// Cart UI functionality - FIXED
document.addEventListener('DOMContentLoaded', function() {
    // FIX: Check if elements exist before adding event listeners
    const cartIcon = document.getElementById('cart-icon');
    const closeCart = document.getElementById('close-cart');
    const cartSidebar = document.getElementById('cart-sidebar');
    const cartOverlay = document.getElementById('cart-overlay');
    const clearCartBtn = document.getElementById('clear-cart');
    const checkoutBtn = document.getElementById('checkout-btn');
    
    // Open cart
    if (cartIcon && cartSidebar && cartOverlay) {
        cartIcon.addEventListener('click', () => {
            cartSidebar.classList.add('open');
            cartOverlay.classList.add('show');
            
            // Update cart display when opening
            setTimeout(() => {
                cart.updateCartDisplay();
            }, 50);
        });
    }
    
    // Close cart
    if (closeCart && cartSidebar && cartOverlay) {
        closeCart.addEventListener('click', () => {
            cartSidebar.classList.remove('open');
            cartOverlay.classList.remove('show');
        });
    }
    
    // Close cart on overlay click
    if (cartOverlay && cartSidebar) {
        cartOverlay.addEventListener('click', () => {
            cartSidebar.classList.remove('open');
            cartOverlay.classList.remove('show');
        });
    }
    
    // Clear cart
    if (clearCartBtn) {
        clearCartBtn.addEventListener('click', () => {
            if (cart.items.length === 0) {
                cart.showNotification('Cart is already empty', 'info');
                return;
            }
            
            if (confirm('Are you sure you want to clear your cart?')) {
                cart.clearCart();
            }
        });
    }
    
    // Checkout - REDIRECT TO CHECKOUT PAGE
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', () => {
            if (cart.items.length === 0) {
                cart.showNotification('Your cart is empty!', 'error');
                return;
            }
            
            // Close cart sidebar
            if (cartSidebar) cartSidebar.classList.remove('open');
            if (cartOverlay) cartOverlay.classList.remove('show');
            
            // Redirect to checkout page
            window.location.href = 'checkout.html';
        });
    }
    
    // Add currency selector to cart if it doesn't exist
    setTimeout(() => {
        const cartHeader = document.querySelector('.cart-header');
        if (cartHeader && !document.getElementById('cart-currency-selector')) {
            const currencyHTML = `
                <div class="cart-currency-selector" style="margin: 10px 20px 0; padding: 10px; background: rgba(0,0,0,0.02); border-radius: 4px;">
                    <label style="display: block; margin-bottom: 5px; font-size: 0.9em; color: #666;">Currency:</label>
                    <select id="cart-currency-selector" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; background: white; color: #333;">
                        <option value="USD">USD ($)</option>
                        <option value="NGN">NGN (₦)</option>
                        <option value="GHS">GHS (GH₵)</option>
                        <option value="KES">KES (KSh)</option>
                        <option value="ZAR">ZAR (R)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="GBP">GBP (£)</option>
                        <option value="CAD">CAD (C$)</option>
                        <option value="AUD">AUD (A$)</option>
                    </select>
                </div>
            `;
            
            cartHeader.insertAdjacentHTML('afterend', currencyHTML);
            
            // Set current currency
            document.getElementById('cart-currency-selector').value = cart.currentCurrency;
            
            // Add event listener
            document.getElementById('cart-currency-selector').addEventListener('change', function(e) {
                const newCurrency = e.target.value;
                cart.setCurrency(newCurrency);
                
                // Update header selector
                const headerSelector = document.getElementById('currency-selector');
                if (headerSelector) {
                    headerSelector.value = newCurrency;
                }
                
                cart.showNotification(`Cart currency changed to ${newCurrency}`, 'info');
            });
        }
    }, 500);
    
    // Listen for currency changes from header
    const headerCurrencySelector = document.getElementById('currency-selector');
    if (headerCurrencySelector) {
        headerCurrencySelector.addEventListener('change', function(e) {
            const newCurrency = e.target.value;
            cart.setCurrency(newCurrency);
            
            // Update cart selector if it exists
            const cartSelector = document.getElementById('cart-currency-selector');
            if (cartSelector) {
                cartSelector.value = newCurrency;
            }
        });
    }
    
    // Initialize cart display
    setTimeout(() => {
        cart.updateCartDisplay();
        cart.updateCartCount();
    }, 100);
    
    // Listen for cart updates from other components
    window.addEventListener('cartUpdated', () => {
        cart.updateCartDisplay();
        cart.updateCartCount();
    });
});

// Global add to cart function
window.addToCart = function(productId, productData = {}) {
    return cart.addItem(productId, productData);
};

// FIX: Clean up cart structure on page load
(function() {
    // Run once when page loads
    setTimeout(() => {
        try {
            // Validate cart structure
            const cartData = localStorage.getItem('digitalStoreCart');
            if (cartData) {
                const parsed = JSON.parse(cartData);
                
                // If it's an array (old format), convert to new format
                if (Array.isArray(parsed) && !parsed.items) {
                    console.log('Converting old cart format to new format');
                    const newCart = {
                        items: parsed,
                        currency: 'USD',
                        total: parsed.reduce((sum, item) => sum + (item.price || 0), 0),
                        updated_at: Date.now(),
                        version: '2.0'
                    };
                    localStorage.setItem('digitalStoreCart', JSON.stringify(newCart));
                }
            }
        } catch (error) {
            console.error('Error cleaning up cart:', error);
            // Create fresh cart if corrupted
            localStorage.setItem('digitalStoreCart', JSON.stringify({
                items: [],
                currency: 'USD',
                total: 0,
                updated_at: Date.now(),
                version: '2.0'
            }));
        }
    }, 500);
})();