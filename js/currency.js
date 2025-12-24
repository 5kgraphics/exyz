// Currency Manager - Handles currency conversion across the entire site
class CurrencyManager {
    constructor() {
        this.currentCurrency = localStorage.getItem('preferred_currency') || 'USD';
        this.exchangeRates = {};
        this.products = window.products || [];
        this.init();
    }
    
    async init() {
        // Load exchange rates
        await this.loadExchangeRates();
        
        // Set up currency selector
        this.setupCurrencySelector();
        
        // Update all prices on the page
        this.updateAllPrices();
        
        // Set up event listeners for dynamic content
        this.setupEventListeners();
    }
    
    async loadExchangeRates() {
        try {
            // In a real app, you'd fetch from your backend API
            // For now, using fixed rates (update these periodically)
            this.exchangeRates = {
                'USD': 1,
                'NGN': 1500,    // Nigerian Naira
                'GHS': 12,      // Ghanaian Cedi
                'KES': 150,     // Kenyan Shilling
                'ZAR': 18,      // South African Rand
                'EUR': 0.92,    // Euro
                'GBP': 0.79,    // British Pound
                'CAD': 1.36,    // Canadian Dollar
                'AUD': 1.52     // Australian Dollar
            };
            
            console.log('Exchange rates loaded:', this.exchangeRates);
        } catch (error) {
            console.error('Failed to load exchange rates:', error);
            // Fallback rates
            this.exchangeRates = { 'USD': 1 };
        }
    }
    
    setupCurrencySelector() {
        const selector = document.getElementById('currency-selector');
        if (!selector) return;
        
        // Set current currency
        selector.value = this.currentCurrency;
        
        // Add event listener
        selector.addEventListener('change', (e) => {
            this.setCurrency(e.target.value);
        });
    }
    
    async setCurrency(currency) {
        if (currency === this.currentCurrency) return;
        
        this.currentCurrency = currency;
        localStorage.setItem('preferred_currency', currency);
        
        // Update selector if it exists
        const selector = document.getElementById('currency-selector');
        if (selector) selector.value = currency;
        
        // Update all prices
        this.updateAllPrices();
        
        // Update cart if it exists and has getTotal method
        if (window.cart && typeof window.cart.getTotal === 'function') {
            try {
                window.cart.updateCartDisplay();
            } catch (error) {
                console.error('Error updating cart display:', error);
            }
        }
        
        // Show notification
        this.showNotification(`Currency changed to ${this.getCurrencySymbol(currency)} ${currency}`);
    }
    
    updateAllPrices() {
        // Update product cards
        this.updateProductCards();
        
        // Update product details page
        this.updateProductDetails();
        
        // Update cart prices
        this.updateCartPrices();
        
        // Update checkout page
        this.updateCheckoutPage();
    }
    
    updateProductCards() {
        // Update all product cards on the page
        document.querySelectorAll('.product-card').forEach(card => {
            const priceElement = card.querySelector('.product-price');
            const priceUSD = parseFloat(priceElement.dataset.priceUsd) || 
                           this.extractPriceFromText(priceElement.textContent);
            
            if (priceUSD && !isNaN(priceUSD)) {
                const convertedPrice = this.convertPrice(priceUSD);
                priceElement.textContent = this.formatPrice(convertedPrice);
                priceElement.dataset.priceUsd = priceUSD;
            }
        });
        
        // Update product grid items (if different structure)
        document.querySelectorAll('.product-price').forEach(priceElement => {
            if (!priceElement.closest('.product-card')) {
                const priceUSD = parseFloat(priceElement.dataset.priceUsd) || 
                               this.extractPriceFromText(priceElement.textContent);
                
                if (priceUSD && !isNaN(priceUSD)) {
                    const convertedPrice = this.convertPrice(priceUSD);
                    priceElement.textContent = this.formatPrice(convertedPrice);
                    priceElement.dataset.priceUsd = priceUSD;
                }
            }
        });
    }
    
    updateProductDetails() {
        // Check if we're on product details page
        const productPrice = document.getElementById('product-price') || 
                           document.querySelector('.product-price-large');
        
        if (productPrice) {
            const priceUSD = parseFloat(productPrice.dataset.priceUsd) || 
                           this.extractPriceFromText(productPrice.textContent);
            
            if (priceUSD && !isNaN(priceUSD)) {
                const convertedPrice = this.convertPrice(priceUSD);
                productPrice.textContent = this.formatPrice(convertedPrice);
                productPrice.dataset.priceUsd = priceUSD;
            }
        }
        
        // Update related products
        document.querySelectorAll('#related-products .product-price').forEach(priceElement => {
            const priceUSD = parseFloat(priceElement.dataset.priceUsd) || 
                           this.extractPriceFromText(priceElement.textContent);
            
            if (priceUSD && !isNaN(priceUSD)) {
                const convertedPrice = this.convertPrice(priceUSD);
                priceElement.textContent = this.formatPrice(convertedPrice);
                priceElement.dataset.priceUsd = priceUSD;
            }
        });
    }
    
    updateCartPrices() {
        // Update cart sidebar prices
        document.querySelectorAll('.cart-item-price').forEach(priceElement => {
            const priceUSD = parseFloat(priceElement.dataset.priceUsd) || 
                           this.extractPriceFromText(priceElement.textContent);
            
            if (priceUSD && !isNaN(priceUSD)) {
                const convertedPrice = this.convertPrice(priceUSD);
                priceElement.textContent = this.formatPrice(convertedPrice);
                priceElement.dataset.priceUsd = priceUSD;
            }
        });
        
        // Update cart total - FIXED: Check if cart exists and has getTotal method
        const cartTotalElement = document.getElementById('cart-total');
        if (cartTotalElement && window.cart && typeof window.cart.getTotal === 'function') {
            try {
                const totalUSD = window.cart.getTotal();
                const convertedTotal = this.convertPrice(totalUSD);
                cartTotalElement.textContent = this.formatPrice(convertedTotal);
            } catch (error) {
                console.error('Error calculating cart total:', error);
                cartTotalElement.textContent = this.formatPrice(0);
            }
        }
    }
    
    updateCheckoutPage() {
        // Update checkout page if we're on it
        const orderSubtotal = document.getElementById('order-subtotal');
        const orderTotal = document.getElementById('order-total');
        const serviceFee = document.getElementById('service-fee');
        
        if (orderSubtotal) {
            const subtotalUSD = parseFloat(orderSubtotal.dataset.usd) || 
                              this.extractPriceFromText(orderSubtotal.textContent);
            
            if (subtotalUSD && !isNaN(subtotalUSD)) {
                const converted = this.convertPrice(subtotalUSD);
                orderSubtotal.textContent = this.formatPrice(converted);
                orderSubtotal.dataset.usd = subtotalUSD;
            }
        }
        
        if (orderTotal) {
            const totalUSD = parseFloat(orderTotal.dataset.usd) || 
                           this.extractPriceFromText(orderTotal.textContent);
            
            if (totalUSD && !isNaN(totalUSD)) {
                const converted = this.convertPrice(totalUSD);
                orderTotal.textContent = this.formatPrice(converted);
                orderTotal.dataset.usd = totalUSD;
            }
        }
        
        if (serviceFee) {
            const feeUSD = parseFloat(serviceFee.dataset.usd) || 
                         this.extractPriceFromText(serviceFee.textContent);
            
            if (feeUSD && !isNaN(feeUSD)) {
                const converted = this.convertPrice(feeUSD);
                serviceFee.textContent = this.formatPrice(converted);
                serviceFee.dataset.usd = feeUSD;
            }
        }
    }
    
    convertPrice(priceUSD) {
        const rate = this.exchangeRates[this.currentCurrency] || 1;
        return priceUSD * rate;
    }
    
    formatPrice(amount) {
        const currency = this.currentCurrency;
        const symbol = this.getCurrencySymbol(currency);
        
        // Format with proper decimal places
        let formattedAmount;
        
        if (currency === 'NGN' || currency === 'KES') {
            // No decimal places for these currencies
            formattedAmount = Math.round(amount).toLocaleString();
        } else if (currency === 'GHS' || currency === 'ZAR') {
            // Two decimal places
            formattedAmount = amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        } else {
            // Standard formatting
            formattedAmount = amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        }
        
        return `${symbol}${formattedAmount}`;
    }
    
    getCurrencySymbol(currency) {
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
        
        return symbols[currency] || '$';
    }
    
    extractPriceFromText(text) {
        // Extract numeric price from text like "$29.99" or "€25.50"
        const match = text.replace(/[^0-9.-]+/g, '');
        return parseFloat(match) || null;
    }
    
    setupEventListeners() {
        // Listen for dynamic content changes (like filtered products)
        const observer = new MutationObserver(() => {
            // Wait a bit for DOM to settle
            setTimeout(() => {
                this.updateProductCards();
                this.updateProductDetails();
            }, 100);
        });
        
        // Observe the products container
        const productsContainer = document.getElementById('products-container');
        if (productsContainer) {
            observer.observe(productsContainer, { childList: true, subtree: true });
        }
        
        // Also observe related products
        const relatedProducts = document.getElementById('related-products');
        if (relatedProducts) {
            observer.observe(relatedProducts, { childList: true, subtree: true });
        }
    }
    
    showNotification(message) {
        // Use existing notification system if available
        if (typeof showNotification === 'function') {
            showNotification(message, 'success');
        } else if (window.cart && window.cart.showNotification) {
            window.cart.showNotification(message, 'success');
        } else {
            // Fallback to simple alert
            console.log(message);
        }
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.currencyManager = new CurrencyManager();
});