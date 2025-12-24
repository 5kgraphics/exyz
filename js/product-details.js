// Product Details Page - FIXED VERSION
document.addEventListener('DOMContentLoaded', function() {
    // Check if we're on product details page
    if (!window.location.pathname.includes('product.html')) return;
    
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');
    
    if (!productId) {
        window.location.href = 'index.html';
        return;
    }
    
    // Load product details
    loadProductDetails(productId);
});

// Load Product Details
async function loadProductDetails(productId) {
    try {
        // Show loading state
        const productDetails = document.querySelector('.product-details');
        if (productDetails) {
            productDetails.innerHTML = `
                <div class="loading-state" style="text-align: center; padding: 60px;">
                    <div class="spinner" style="width: 50px; height: 50px; border: 4px solid rgba(0,0,0,0.1); border-top: 4px solid var(--primary-color); border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 20px;"></div>
                    <p style="color: var(--text-secondary); font-size: 1.1rem;">Loading product details...</p>
                </div>
            `;
        }
        
        // Try to get product from API
        const response = await fetch(`/api/products.php?id=${productId}`);
        const data = await response.json();
        
        if (data.success && data.data) {
            displayProductDetails(data.data);
        } else {
            // Show error message
            if (productDetails) {
                productDetails.innerHTML = `
                    <div class="error-message" style="text-align: center; padding: 60px;">
                        <i class="fas fa-exclamation-circle" style="font-size: 3rem; color: #f56565; margin-bottom: 20px;"></i>
                        <h3>Product Not Found</h3>
                        <p>The product you're looking for doesn't exist or has been removed.</p>
                        <a href="index.html" class="btn btn-primary" style="margin-top: 20px;">
                            <i class="fas fa-arrow-left"></i> Continue Shopping
                        </a>
                    </div>
                `;
            }
        }
        
    } catch (error) {
        console.error('Error loading product:', error);
        
        // Show error message
        const productDetails = document.querySelector('.product-details');
        if (productDetails) {
            productDetails.innerHTML = `
                <div class="error-message" style="text-align: center; padding: 60px;">
                    <i class="fas fa-exclamation-circle" style="font-size: 3rem; color: #f56565; margin-bottom: 20px;"></i>
                    <h3>Error Loading Product</h3>
                    <p>We couldn't load the product details. Please try again later.</p>
                    <a href="index.html" class="btn btn-primary" style="margin-top: 20px;">
                        <i class="fas fa-arrow-left"></i> Continue Shopping
                        </a>
                </div>
            `;
        }
    }
}

// Display Product Details
function displayProductDetails(product) {
    // Update page title
    document.title = `${product.name} - Exyz Digital Store`;
    
    // Check if product is in cart
    const isInCart = window.cart && window.cart.isProductInCart ? window.cart.isProductInCart(product.id) : false;
    
    // Update product details
    const productDetails = document.querySelector('.product-details');
    if (productDetails) {
        const currentCurrency = localStorage.getItem('preferred_currency') || 'USD';
        
        productDetails.innerHTML = `
            <div class="product-gallery">
                <div class="main-image">
                    <img src="${validateImageUrl(product.image)}" alt="${product.name}">
                </div>
            </div>
            <div class="product-info-details">
                <h1 style="color: var(--text-color);">${product.name}</h1>
                <div class="product-meta">
                    <span class="product-category">${product.category}</span>
                    <span style="color: var(--primary-color); font-weight: 600;">$${formatPrice(product.price, currentCurrency)}</span>
                </div>
                <p class="product-description-full">${product.description}</p>
                
                <h3 style="color: var(--text-color);">Features:</h3>
                <ul class="features-list">
                    ${(product.features || []).map(feature => `<li><i class="fas fa-check" style="color: var(--primary-color);"></i> ${feature}</li>`).join('')}
                </ul>
                
                <div class="details-actions">
                    <button class="btn ${isInCart ? 'btn-secondary in-cart' : 'btn-primary'} add-to-cart-large" 
                            data-id="${product.id}"
                            ${isInCart ? 'disabled' : ''}>
                        <i class="fas ${isInCart ? 'fa-check' : 'fa-cart-plus'}"></i> 
                        ${isInCart ? 'Added to Cart' : 'Add to Cart'}
                    </button>
                    <a href="index.html" class="btn btn-outline">
                        <i class="fas fa-arrow-left"></i> Continue Shopping
                    </a>
                </div>
                
                <div class="product-meta" style="margin-top: 30px; padding-top: 20px; border-top: 1px solid var(--border-color);">
                    <p><i class="fas fa-shield-alt" style="color: var(--primary-color);"></i> 30-Day Money Back Guarantee</p>
                    <p><i class="fas fa-download" style="color: var(--primary-color);"></i> Instant Digital Download</p>
                    <p><i class="fas fa-life-ring" style="color: var(--primary-color);"></i> Free Lifetime Updates</p>
                </div>
            </div>
        `;
        
        // Add event listener to add to cart button
        const addToCartBtn = document.querySelector('.add-to-cart-large');
        if (addToCartBtn && !addToCartBtn.disabled) {
            addToCartBtn.addEventListener('click', async () => {
                if (window.cart && window.cart.addItem) {
                    if (window.cart.addItem(product.id)) {
                        addToCartBtn.classList.remove('btn-primary');
                        addToCartBtn.classList.add('btn-secondary', 'in-cart');
                        addToCartBtn.innerHTML = '<i class="fas fa-check"></i> Added to Cart';
                        addToCartBtn.disabled = true;
                    }
                }
            });
        }
    }
}

// Helper Functions
function validateImageUrl(url) {
    if (!url || !url.startsWith('http')) {
        return 'https://via.placeholder.com/300x200/2d3748/ffffff?text=Product+Image';
    }
    return url;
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