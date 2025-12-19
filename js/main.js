//نربط الفرونت بالباك
const API_BASE_URL = 'http://localhost:5000/api';
// ===== Auth Init =====
let currentUser = null;
let authToken = null;

const savedToken = localStorage.getItem('token');
const savedUser = localStorage.getItem('user');

if (savedToken && savedUser) {
    authToken = savedToken;
    currentUser = JSON.parse(savedUser);
}

// Load products from API
async function loadProducts(category = null, search = null) {
    try {
        let url = `${API_BASE_URL}/products?`;
        if (category && category !== 'all') url += `category=${category}&`;
        if (search) url += `search=${search}&`;
        
        const response = await fetch(url);
        const data = await response.json();
        return data.data || [];
    } catch (error) {
        console.error('Error loading products:', error);
        return [];
    }
}
// Load single product
async function loadProduct(productId) {
    if (!productId || isNaN(productId)) {
        console.error('Invalid product id:', productId);
        return null;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/products/${productId}`);
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error loading product:', error);
        return null;
    }
}

// Map frontend category names to API category names
function mapCategoryToAPIName(frontendCategory) {
    const mapping = {
        'pain-relief': 'Pain Relief',
        'vitamins': 'Vitamins',
        'skincare': 'Skincare',
        'digestive': 'Digestive Health',
        'respiratory': 'Respiratory Care',
        'all': 'all'
    };
    return mapping[frontendCategory] || frontendCategory;
}

// Render products dynamically from API
async function renderProducts(category = 'all', search = null) {
    const productsGrid = document.getElementById('productsGrid');
    if (!productsGrid) return;

    // Map category name for API call
    const apiCategoryName = mapCategoryToAPIName(category);
    
    // Load products with category filter from API
    const products = await loadProducts(apiCategoryName === 'all' ? null : apiCategoryName, search);

    productsGrid.innerHTML = '';

    if (products.length === 0) {
        productsGrid.innerHTML = '<p style="text-align: center; grid-column: 1/-1; padding: 2rem; color: var(--text-light);">No products found.</p>';
        return;
    }

    products.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';
        const categoryName = product.category?.name || '';
        card.setAttribute('data-category', categoryName.toLowerCase().replace(/\s+/g, '-'));

        // Handle image path
        let imageSrc = '💊';
        const imagePath = product.image || '';
        if (imagePath) {
            if (imagePath.startsWith('/') || imagePath.startsWith('http')) {
                imageSrc = imagePath.startsWith('http') ? imagePath : `http://localhost:5000${imagePath}`;
            } else if (imagePath.startsWith('images/') || imagePath.startsWith('uploads/')) {
                imageSrc = `http://localhost:5000/${imagePath}`;
            } else {
                imageSrc = imagePath;
            }
        }

        const isInPages = window.location.pathname.includes('/pages/');
        const detailsPath = isInPages ? `product-details.html?id=${product.id}` : `pages/product-details.html?id=${product.id}`;

        card.innerHTML = `
            <div class="product-image">
                ${imageSrc.startsWith('http') || imageSrc.startsWith('/') 
                    ? `<img src="${imageSrc}" alt="${product.name}" style="width: 100%; height: 100%; object-fit: contain;">`
                    : imageSrc}
            </div>

            <div class="product-info">
                <h3 class="product-name">${product.name}</h3>
                <p class="product-description">${product.description || ''}</p>
                <div class="product-price">£${parseFloat(product.price || 0).toFixed(2)}</div>

                <a href="${detailsPath}" 
                   class="btn btn-secondary" 
                   style="margin-bottom: 0.5rem;">
                  View Details
                </a>

                <button class="btn btn-primary add-to-cart-btn"
                        data-id="${product.id}"
                        data-name="${product.name}"
                        data-price="${product.price}"
                        data-image="${product.image || ''}">
                    Add to Cart
                </button>
            </div>
        `;

        productsGrid.appendChild(card);
    });
    
    // Setup add to cart buttons - ensure they're not already bound
    productsGrid.querySelectorAll('.add-to-cart-btn:not([data-bound="true"])').forEach(button => setupAddToCartButton(button));
}

// Filter products by category - now uses renderProducts
// Make it globally accessible for onclick handlers
window.filterProducts = async function filterProducts(category = 'all') {
    const productsGrid = document.getElementById('productsGrid');
    
    // If productsGrid exists, it means we should dynamically render from API
    if (productsGrid) {
        const urlParams = new URLSearchParams(window.location.search);
        const searchTerm = urlParams.get('search') || urlParams.get('q');
        
        // Update URL to reflect selected category (but don't reload page)
        if (category !== 'all') {
            urlParams.set('category', category);
        } else {
            urlParams.delete('category');
        }
        window.history.replaceState({}, '', `${window.location.pathname}${urlParams.toString() ? '?' + urlParams.toString() : ''}`);
        
        await renderProducts(category, searchTerm);
        return;
    }
    
    // Fallback to old DOM-based filtering for static HTML products
    const normalizedCategory = category || 'all';
    const products = document.querySelectorAll('.product-card');
    products.forEach(product => {
        const productCategory = product.getAttribute('data-category');
        const matchesCategory = normalizedCategory === 'all' || productCategory === normalizedCategory;
        product.dataset.categoryMatch = matchesCategory ? 'true' : 'false';
        if (!product.dataset.searchMatch) {
            product.dataset.searchMatch = 'true';
        }
        updateProductVisibility(product);
    });
};
async function filterProductsBySearch(searchTerm = '') {
    const productsGrid = document.getElementById('productsGrid');
    
    // If productsGrid exists, use API-based search
    if (productsGrid) {
        const urlParams = new URLSearchParams(window.location.search);
        const category = urlParams.get('category') || 'all';
        await renderProducts(category, searchTerm);
        return;
    }
    
    // Fallback to DOM-based search for static products
    const normalizedTerm = searchTerm.trim().toLowerCase();
    const products = document.querySelectorAll('.product-card');
    products.forEach(product => {
        let matchesSearch = true;
        if (normalizedTerm) {
            const name = (product.querySelector('.product-name')?.textContent || '').toLowerCase();
            const description = (product.querySelector('.product-description')?.textContent || '').toLowerCase();
            matchesSearch = name.includes(normalizedTerm) || description.includes(normalizedTerm);
        }
        product.dataset.searchMatch = matchesSearch ? 'true' : 'false';
        if (!product.dataset.categoryMatch) {
            product.dataset.categoryMatch = 'true';
        }
        updateProductVisibility(product);
    });
}
// Load featured products for homepage
async function loadHomepageProducts() {
    const productsGrid = document.getElementById('productsGrid');
    if (!productsGrid) return;
    
    // Check if we're on homepage (index.html)
    const isHomepage = !window.location.pathname.includes('/pages/');
    if (!isHomepage) return;
    
    // Load first 4 products from API
    const products = await loadProducts();
    const featuredProducts = products.slice(0, 4);
    
    if (featuredProducts.length === 0) return; // Keep existing HTML if no products
    
    productsGrid.innerHTML = '';
    
    featuredProducts.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.setAttribute('data-category', (product.category?.name || '').toLowerCase().replace(/\s+/g, '-'));
        
        let imageSrc = '💊';
        const imagePath = product.image || '';
        if (imagePath) {
            if (imagePath.startsWith('/') || imagePath.startsWith('http')) {
                imageSrc = imagePath.startsWith('http') ? imagePath : `http://localhost:5000${imagePath}`;
            } else if (imagePath.startsWith('images/') || imagePath.startsWith('uploads/')) {
                imageSrc = `http://localhost:5000/${imagePath}`;
            } else {
                imageSrc = imagePath;
            }
        }
        
        card.innerHTML = `
            <div class="product-image">
                ${imageSrc.startsWith('http') || imageSrc.startsWith('/') 
                    ? `<img src="${imageSrc}" alt="${product.name}" style="width: 100%; height: 100%; object-fit: contain;">`
                    : imageSrc}
            </div>
            <div class="product-info">
                <h3 class="product-name">${product.name}</h3>
                <p class="product-description">${product.description || ''}</p>
                <div class="product-price">£${parseFloat(product.price || 0).toFixed(2)}</div>
                <a href="pages/product-details.html?id=${product.id}" class="btn btn-secondary" style="margin-bottom: 0.5rem;">View Details</a>
                <button class="btn btn-primary add-to-cart-btn"
                        data-id="${product.id}"
                        data-name="${product.name}"
                        data-price="${product.price}"
                        data-image="${product.image || ''}">
                    Add to Cart
                </button>
            </div>
        `;
        
        productsGrid.appendChild(card);
    });
    
    // Setup add to cart buttons - ensure they're not already bound
    productsGrid.querySelectorAll('.add-to-cart-btn:not([data-bound="true"])').forEach(button => setupAddToCartButton(button));
}

// Get cart from API
async function getCart() {
    if (!currentUser) return [];
    try {
        const response = await fetch(`${API_BASE_URL}/cart/${currentUser.id}`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const data = await response.json();
        return data.items || [];
    } catch (error) {
        console.error('Error loading cart:', error);
        return [];
    }
}
function saveCart(cartData) {
    localStorage.setItem('cart', JSON.stringify(cartData));
}

let cart = [];

let orders = JSON.parse(localStorage.getItem('orders')) || [];

// Helper function to get correct image path based on current location
//image api
function getImagePath(imagePath) {
    if (!imagePath) return '';
    if (!imagePath.startsWith('images/') && !imagePath.startsWith('uploads/')) {
        return imagePath; // emoji
    }
    // If path starts with /, it's already absolute
    if (imagePath.startsWith('/')) {
        return `http://localhost:5000${imagePath}`;
    }
    // Otherwise prepend API base
    return `http://localhost:5000/${imagePath}`;
}
// Helper function to create image element or return emoji
function createImageElement(imagePath, className = '') {
    if (!imagePath.startsWith('images/')) {
        // It's an emoji, return as text
        return imagePath;
    }
    const img = document.createElement('img');
    img.src = getImagePath(imagePath);
    img.alt = 'Product image';
    if (className) {
        img.className = className;
    }
    img.style.maxWidth = '100%';
    img.style.height = 'auto';
    return img;
}

const productsData = {
    prod1: {
        id: 'prod1',
        name: 'Paracetamol 500mg',
        price: 5.99,
        image: 'images/Paracetamol 500 mg.jpg',
        category: 'pain-relief',
        categoryLabel: 'Pain Relief',
        shortDescription: 'Fast-acting pain relief and fever reducer.',
        longDescription: `<p>Paracetamol 500mg offers reliable relief from fever, headaches, and body aches without upsetting the stomach. Each tablet dissolves quickly, delivering relief within 15 to 30 minutes.</p>
        <p>Ideal for cold and flu season, the formula is suitable for adults and teenagers over 12 who need gentle, everyday pain management.</p>`,
        benefits: [
            'Reduces fever and mild pain quickly',
            'Gentle on the stomach with no aspirin',
            'Trusted option for cold and flu symptoms',
            'Suitable for regular use when dosed correctly'
        ],
        dosage: 'Adults & children 12+: Take 1-2 tablets every 4-6 hours as needed. Do not exceed 8 tablets in 24 hours.',
        precautions: 'Avoid combining with other paracetamol products. Consult a doctor if you have liver disease or need to use for more than 3 days.',
        related: ['prod5', 'prod6', 'prod7']
    },
    prod2: {
        id: 'prod2',
        name: 'Ibuprofen 200mg',
        price: 6.99,
        image: 'images/Ibuprofen Tablets 200 mg.jpg',
        category: 'pain-relief',
        categoryLabel: 'Pain Relief',
        shortDescription: 'Anti-inflammatory relief for muscle and joint pain.',
        longDescription: `<p>Ibuprofen 200mg targets inflammation to ease sore muscles, back pain, and headaches fast. It is ideal for post-workout recovery or long work days.</p>
        <p>The coated tablet is gentle on the stomach when taken with food.</p>`,
        benefits: [
            'Reduces inflammation at the source',
            'Relieves tension headaches and cramps',
            'Fast-acting formula for active lifestyles',
            'Each tablet lasts up to 6 hours'
        ],
        dosage: 'Adults: Take 1 tablet every 4-6 hours as needed. Do not exceed 6 tablets in 24 hours.',
        precautions: 'Take with food or milk to avoid stomach upset. Not recommended for individuals with ulcers or kidney issues.',
        related: ['prod1', 'prod5', 'prod4']
    },
    prod3: {
        id: 'prod3',
        name: 'Vitamin D3 1000IU',
        price: 12.99,
        image: 'images/Vitamin D3 1000IU.jpg',
        category: 'vitamins',
        categoryLabel: 'Vitamins',
        shortDescription: 'Essential vitamin D supplement for bone and immune health.',
        longDescription: `<p>Vitamin D3 1000IU helps the body absorb calcium more efficiently, supporting strong bones and immune resilience. It is ideal for individuals with limited sun exposure.</p>
        <p>The once-daily softgel is easy to swallow and free from common allergens.</p>`,
        benefits: [
            'Supports strong bones and teeth',
            'Promotes immune system balance',
            'Maintains healthy vitamin D levels year-round',
            'Free from gluten, dairy, and artificial colors'
        ],
        dosage: 'Adults: Take one softgel daily with food, preferably in the morning.',
        precautions: 'Consult your doctor before use if pregnant, nursing, or taking other supplements with vitamin D.',
        related: ['prod6', 'prod8', 'prod2']
    },
    prod4: {
        id: 'prod4',
        name: 'Multivitamin Complex',
        price: 18.99,
        image: 'images/Multivitamin.jpg',
        category: 'vitamins',
        categoryLabel: 'Vitamins',
        shortDescription: 'Complete daily multivitamin with essential nutrients.',
        longDescription: `<p>Multivitamin Complex covers nutritional gaps with a balanced blend of vitamins, minerals, and antioxidants to support energy and immune health.</p>
        <p>The once-daily tablet is crafted without artificial colors or preservatives.</p>`,
        benefits: [
            'Supports daily energy metabolism',
            'Contains B-complex, vitamin C, and zinc',
            'Enhances immune resilience year-round',
            'Suitable for vegetarians'
        ],
        dosage: 'Take one tablet with breakfast each day.',
        precautions: 'Do not exceed recommended dose. Consult a healthcare provider if you are pregnant or taking medication.',
        related: ['prod5', 'prod9', 'prod3']
    },
    prod5: {
        id: 'prod5',
        name: 'Moisturizing Lotion',
        price: 8.99,
        image: 'images/Moisturizing Lotion     .jpg',
        category: 'skincare',
        categoryLabel: 'Skincare',
        shortDescription: 'Hydrating lotion for dry and sensitive skin.',
        longDescription: `<p>This dermatologist-approved moisturizing lotion provides 24-hour hydration without clogging pores. The lightweight texture absorbs quickly so skin feels soft, not greasy.</p>
        <p>It is fragrance-free and enriched with ceramides to restore the skin barrier.</p>`,
        benefits: [
            'Locks in moisture for 24 hours',
            'Fragrance-free and hypoallergenic',
            'Infused with ceramides and vitamin E',
            'Safe for face and body use'
        ],
        dosage: 'Apply generously to clean skin twice daily, or whenever dryness appears.',
        precautions: 'For external use only. Discontinue if irritation occurs.',
        related: ['prod7', 'prod2', 'prod4']
    },
    prod6: {
        id: 'prod6',
        name: 'Sunscreen SPF 50',
        price: 14.99,
        image: 'images/Eucerin Sun.jpg',
        category: 'skincare',
        categoryLabel: 'Skincare',
        shortDescription: 'Broad-spectrum sunscreen with lightweight feel.',
        longDescription: `<p>This SPF 50 sunscreen shields skin from UVA and UVB rays while remaining lightweight and non-greasy. Water-resistant protection lasts up to 80 minutes.</p>
        <p>It layers well under makeup and is suitable for sensitive skin.</p>`,
        benefits: [
            'High SPF 50 broad-spectrum coverage',
            'Water and sweat resistant for 80 minutes',
            'Non-comedogenic and fragrance-free',
            'Infused with aloe to calm the skin'
        ],
        dosage: 'Apply a generous layer 15 minutes before sun exposure. Reapply every 2 hours or after swimming.',
        precautions: 'For external use only. Avoid contact with eyes.',
        related: ['prod3', 'prod7', 'prod2']
    },
    prod7: {
        id: 'prod7',
        name: 'Probiotic Capsules',
        price: 15.99,
        image: 'images/Produto Internacional.jpg',
        category: 'digestive',
        categoryLabel: 'Digestive Health',
        shortDescription: 'Daily digestive health support with 10 billion CFU.',
        longDescription: `<p>Each Probiotic Capsule contains 10 billion CFU of carefully selected strains to support gut balance, reduce bloating, and aid nutrient absorption.</p>
        <p>The delayed-release capsules protect live cultures until they reach the intestines.</p>`,
        benefits: [
            'Supports digestive balance and comfort',
            'Helps replenish beneficial bacteria after antibiotics',
            'Reduces occasional bloating and gas',
            'Shelf-stable with no refrigeration required'
        ],
        dosage: 'Take one capsule daily with water. For intensive support, take two capsules.',
        precautions: 'Consult your doctor if you are immunocompromised or taking antifungal medication.',
        related: ['prod8', 'prod2', 'prod1']
    },
    prod8: {
        id: 'prod8',
        name: 'Antacid Tablets',
        price: 7.99,
        image: 'images/Antacid Tablets.jpg',
        category: 'digestive',
        categoryLabel: 'Digestive Health',
        shortDescription: 'Fast relief from heartburn and acid indigestion.',
        longDescription: `<p>Chewable Antacid Tablets neutralize stomach acid within minutes, calming burning sensations and sour stomach discomfort.</p>
        <p>The mint flavor leaves your mouth feeling fresh.</p>`,
        benefits: [
            'Neutralizes excess stomach acid',
            'Chewable tablets work in under 5 minutes',
            'Sugar-free formula',
            'Convenient on-the-go relief'
        ],
        dosage: 'Chew 1-2 tablets when symptoms occur. Do not exceed 6 tablets in 24 hours.',
        precautions: 'Do not use for more than 14 consecutive days unless directed by a doctor.',
        related: ['prod4', 'prod1', 'prod5']
    },
    prod9: {
        id: 'prod9',
        name: 'Inhaler Device',
        price: 24.99,
        image: 'images/Inhaler Device.jpg',
        category: 'respiratory',
        categoryLabel: 'Respiratory Care',
        shortDescription: 'Portable inhaler for asthma and breathing relief.',
        longDescription: `<p>This compact inhaler delivers a fine mist to open airways and ease breathing within minutes. It is perfect for travel or everyday symptom management.</p>
        <p>The ergonomic mouthpiece ensures comfortable, consistent dosing.</p>`,
        benefits: [
            'Provides rapid relief during flare-ups',
            'Pocket-sized design for portability',
            'Easy-to-read dose counter',
            'Compatible with most nebulized solutions'
        ],
        dosage: 'Use as prescribed by your healthcare provider. Typically 1-2 inhalations as needed.',
        precautions: 'Rinse mouth after each use. Not intended as a rescue inhaler unless advised by a physician.',
        related: ['prod1', 'prod5', 'prod2']
    },
    prod10: {
        id: 'prod10',
        name: 'Aspirin 100mg',
        price: 4.99,
        image: '💊',
        category: 'pain-relief',
        categoryLabel: 'Pain Relief',
        shortDescription: 'Low-dose aspirin for cardiovascular support.',
        longDescription: `<p>Aspirin 100mg supports heart health by helping to keep blood flowing freely. It may also be used for mild pain when recommended by a doctor.</p>
        <p>The enteric coating dissolves in the intestine to minimize stomach upset.</p>`,
        benefits: [
            'Doctor-recommended low-dose formula',
            'Enteric-coated for gentle digestion',
            'Supports healthy circulation',
            'Can ease mild muscle aches'
        ],
        dosage: 'Take one tablet daily with food, or as directed by your physician.',
        precautions: 'Not suitable for children or teens with viral infections. Avoid if you have bleeding disorders unless prescribed.',
        related: ['prod1', 'prod5', 'prod11']
    },
    prod11: {
        id: 'prod11',
        name: 'Vitamin C 1000mg',
        price: 9.99,
        image: '🧪',
        category: 'vitamins',
        categoryLabel: 'Vitamins',
        shortDescription: 'High-potency vitamin C for immune defense.',
        longDescription: `<p>Vitamin C 1000mg delivers antioxidant support to protect cells from oxidative stress while helping the immune system respond quickly.</p>
        <p>The time-release tablet maintains vitamin C levels throughout the day.</p>`,
        benefits: [
            'Boosts immune readiness',
            'Supports collagen formation for skin health',
            'Acts as a powerful antioxidant',
            'Time-release formula for steady absorption'
        ],
        dosage: 'Take one tablet daily with a glass of water.',
        precautions: 'Large doses may cause mild stomach upset. Consult your doctor if you have kidney stones.',
        related: ['prod2', 'prod6', 'prod1']
    }
};

// Initialize cart count on page load
// Removed duplicate DOMContentLoaded - using the one at end of file
// Update cart count in header
async function updateCartCount() {
    const cartCount = document.getElementById('cart-count');
    if (!cartCount) return;
    
    // Reload cart from API if user is logged in
    if (currentUser) {
        cart = await getCart();
    }
    
    if (!Array.isArray(cart)) {
        cartCount.style.display = 'none';
        return;
    }

    const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 0), 0);
    cartCount.textContent = totalItems;
    cartCount.style.display = totalItems > 0 ? 'flex' : 'none';
}

console.log('currentUser:', currentUser);
console.log('token:', authToken);

//api add to cart
async function addToCart(productId, quantity = 1) {
    if (!currentUser) {
        alert('Please login to add items to cart');
        return;
    }
    try {
        const response = await fetch(`${API_BASE_URL}/cart/add`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({
                userId: currentUser.id,
                productId: productId,
                quantity: quantity
            })
        });
        const data = await response.json();
        if (response.ok) {
            showNotification('Product added to cart!');
            await loadCartItems();
            await updateCartCount();
        }
    } catch (error) {
        console.error('Error adding to cart:', error);
    }
}

function setupAddToCartButton(button) {
    if (button.dataset.bound === 'true') return;
    button.dataset.bound = 'true';

    button.addEventListener('click', async () => {
        const productId = Number(button.dataset.id); 

        if (!productId) {
            console.error('Invalid product ID');
            return;
        }
 console.log('CLICKED ADD TO CART');
        console.log('Product ID:', productId);
        console.log('User:', currentUser);
        console.log('Token:', authToken);
        await addToCart(productId, 1);
    });
}

// Remove from cart api
async function removeFromCart(productId) {
    if (!currentUser) {
        alert('Please login to remove items from cart');
        return;
    }
    try {
        const response = await fetch(`${API_BASE_URL}/cart/remove`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({
                userId: currentUser.id,
                productId: Number(productId)
            })
        });
        if (response.ok) {
            await loadCartItems();
            updateCartCount();
            showNotification('Product removed from cart!');
        }
    } catch (error) {
        console.error('Error removing from cart:', error);
    }
}

// Update quantity api
async function updateCartQuantity(productId, quantity) {
    if (!currentUser) {
        alert('Please login to update cart');
        return;
    }
    if (quantity <= 0) {
        await removeFromCart(productId);
        return;
    }
    try {
        const response = await fetch(`${API_BASE_URL}/cart/update`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({
                userId: currentUser.id,
                productId: productId,
                quantity: quantity
            })
        });
        if (response.ok) {
            await loadCartItems();
            updateCartCount();
        }
    } catch (error) {
        console.error('Error updating cart:', error);
    }
}

// Wrapper for onclick handlers
async function updateQuantity(productId, quantity) {
    await updateCartQuantity(productId, quantity);
}
// Load cart items on cart page
async function loadCartItems() {
    const cartItemsContainer = document.getElementById('cart-items');
    if (!cartItemsContainer) return;

    // Reload cart from localStorage
       cart = await getCart();

    if (cart.length === 0) {
        const isInPages = window.location.pathname.includes('/pages/');
        const homePath = isInPages ? '../index.html' : 'index.html';
        cartItemsContainer.innerHTML = `
            <div class="empty-cart">
                <div class="empty-cart-icon">🛒</div>
                <h2>Your cart is empty</h2>
                <p>Add some products to get started!</p>
                <a href="${homePath}" class="btn btn-primary" style="margin-top: 1rem;">Continue Shopping</a>
            </div>
        `;
        return;
    }

    let total = 0;
    let cartHTML = `
        <table class="cart-table">
            <thead>
                <tr>
                    <th>Product</th>
                    <th>Price</th>
                    <th>Quantity</th>
                    <th>Total</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody>
    `;

    cart.forEach(item => {
        // Ensure price and quantity are numbers
        const price = parseFloat(item.price) || 0;
        const quantity = parseInt(item.quantity) || 0;
        const itemTotal = price * quantity;
        total += itemTotal; // Accumulate total
        
        let imageDisplay;
        // Check if image exists and is an image path (not an emoji)
        const imagePath = item.image || '';
        if (imagePath && (imagePath.startsWith('images/') || imagePath.startsWith('uploads/') || imagePath.startsWith('/') || imagePath.startsWith('http'))) {
            // It's an image path - create img tag
            const fullImagePath = imagePath.startsWith('http') ? imagePath : getImagePath(imagePath);
            imageDisplay = `<img src="${fullImagePath}" alt="${item.name || 'Product'}" style="width: 100%; height: 100%; object-fit: contain; border-radius: 5px;">`;
        } else {
            // It's an emoji or empty - display as text
            imageDisplay = imagePath || '💊';
        }
        cartHTML += `
            <tr>
                <td>
                    <div style="display: flex; align-items: center; gap: 1rem;">
                        <div class="cart-item-image">${imageDisplay}</div>
                        <span>${item.name}</span>
                    </div>
                </td>
                <td>£${price.toFixed(2)}</td>
                <td>
                    <div class="quantity-controls">
                        <button class="quantity-btn" onclick="updateQuantity(${item.productId || item.id}, ${quantity - 1})">-</button>
                        <span class="quantity">${quantity}</span>
                        <button class="quantity-btn" onclick="updateQuantity(${item.productId || item.id}, ${quantity + 1})">+</button>
                    </div>
                </td>
                <td>£${itemTotal.toFixed(2)}</td>
                <td>
                    <button class="remove-btn" onclick="removeFromCart(${item.productId || item.id})">Remove</button>
                </td>
            </tr>
        `;
    });

    const shipping = 5.00;
    const grandTotal = total + shipping;
    const isInPages = window.location.pathname.includes('/pages/');
    const checkoutPath = isInPages ? 'checkout.html' : 'pages/checkout.html';
    
    cartHTML += `
            </tbody>
        </table>
        <div class="cart-summary">
            <h2>Order Summary</h2>
            <div class="summary-row">
                <span>Subtotal:</span>
                <span>£${total.toFixed(2)}</span>
            </div>
            <div class="summary-row">
                <span>Shipping:</span>
                <span>£${shipping.toFixed(2)}</span>
            </div>
            <div class="summary-row total">
                <span>Total:</span>
                <span>£${grandTotal.toFixed(2)}</span>
            </div>
            <a href="${checkoutPath}" class="btn btn-success" style="width: 100%; margin-top: 1rem; display: block; text-align: center;">Proceed to Checkout</a>
        </div>
    `;

    cartItemsContainer.innerHTML = cartHTML;
}
async function initializeEventListeners() {
    // Handle URL parameters for category filtering (do this first for products page)
    const urlParams = new URLSearchParams(window.location.search);
    const category = urlParams.get('category');
    const searchTerm = urlParams.get('search') || urlParams.get('q');
    const productsPage = document.getElementById('products-page');
    
    if (productsPage) {
        // Render products with category and search filters
        await renderProducts(category || 'all', searchTerm);
    }
    
    // Load homepage products (after products page handling to avoid conflicts)
    await loadHomepageProducts();

    // Add to cart buttons for all products (static and dynamic)
    // Use setTimeout to ensure DOM is fully updated
    setTimeout(() => {
        const addToCartButtons = document.querySelectorAll('.add-to-cart-btn:not([data-bound="true"])');
        addToCartButtons.forEach(button => setupAddToCartButton(button));
    }, 100);
// Show notification
function showNotification(message) {
    // Create notification element
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: var(--success);
        color: white;
        padding: 1rem 2rem;
        border-radius: 5px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.2);
        z-index: 10000;
        animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

// Add CSS animations for notifications
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

/*
    // Form validation
   /* const checkoutForm = document.getElementById('checkout-form');
    if (checkoutForm) {
        checkoutForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const fullNameField = document.getElementById('full-name');
            const addressField = document.getElementById('address');
            const fullName = fullNameField ? fullNameField.value.trim() : '';
            const address = addressField ? addressField.value.trim() : '';
            if (validateCheckoutForm()) {
                createOrder(fullName, address);
                // Clear cart
                cart = [];
                saveCart(cart);
                updateCartCount();
                // Redirect to success page
                // Determine correct path based on current location
                const isInPagesFolder = window.location.pathname.includes('/pages/');
                window.location.href = isInPagesFolder ? 'order-success.html' : 'pages/order-success.html';
            }
        });
    }
  //api
    checkoutForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        const address = document.getElementById('address').value;
        
        if (!currentUser) {
            alert('Please login to checkout');
            return;
        }
        
        const order = await createOrder(address);
        if (order) {
            showNotification('Order placed successfully!');
            setTimeout(() => {
                window.location.href = 'order-success.html';
            }, 1000);
        } else {
            showNotification('Failed to place order');
        }
    });
    // Login form
   const loginForm = document.getElementById('loginForm');
    /*if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            showNotification('Login successful! (Demo mode)');
            setTimeout(() => {
                // Login page is always in pages/ folder, so redirect to parent
                window.location.href = '../index.html';
            }, 1000);
        });
    }
  // Login form api
loginForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    const result = await loginUser(email, password);
    if (result.success) {
        showNotification('Login successful!');
        setTimeout(() => {
            window.location.href = '../index.html';
        }, 1000);
    } else {
        showNotification(result.error || 'Login failed');
    }
 });
    // Register form
    const registerForm = document.getElementById('registerForm');
   /* if (registerForm) {
        registerForm.addEventListener('submit', function(e) {
            e.preventDefault();
            if (validateRegisterForm()) {
                showNotification('Registration successful! (Demo mode)');
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 1000);
            }
        });
    }
   // Register form api
registerForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    const username = document.getElementById('reg-full-name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const confirmPassword = document.getElementById('reg-confirm-password').value;
    
    const result = await registerUser(username, email, password, confirmPassword);
    console.log('regrater result:',result)
    if (result.success) {
        showNotification('Registration successful!');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1000);
    } else {
        showNotification(result.error || 'Registration failed');
    }
 });
 }
  //api loginuser
  async function loginUser(email, password) {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await response.json();
        if (response.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            currentUser = data.user;
            authToken = data.token;
            return { success: true, data };
        }
        return { success: false, error: data.message };
    } catch (error) {
        return { success: false, error: error.message };
    }
 }
 //api registeruser
 async function registerUser(username, email, password, confirmPassword) {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password, confirmPassword })
        });
        const data = await response.json();
        if (response.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            currentUser = data.user;
            authToken = data.token;
            return { success: true, data };
        }
        return { success: false, error: data.message };
    } catch (error) {
        return { success: false, error: error.message };
    }*/
}

/*INITIALIZE EVENTS*/
async function initializeEventListeners() {

    /* ================================
       REGISTER FORM
    ================================ */
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            const username = document.getElementById('reg-full-name').value;
            const email = document.getElementById('reg-email').value;
            const password = document.getElementById('reg-password').value;
            const confirmPassword = document.getElementById('reg-confirm-password').value;

            const result = await registerUser(username, email, password, confirmPassword);
            console.log('Register Result:', result);

            if (result.success) {
                showNotification('Registration successful!');
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 1000);
            } else {
                showNotification(result.error || 'Registration failed');
            }
        });
    }

    /* ================================
       LOGIN FORM
    ================================ */
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;

            const result = await loginUser(email, password);
            console.log('Login Result:', result);

            if (result.success) {
                showNotification('Login successful!');
                setTimeout(() => {
                    window.location.href = '../index.html';
                }, 1000);
            } else {
                showNotification(result.error || 'Login failed');
            }
        });
    }

    /* ================================
       CHECKOUT FORM
    ================================ */
    const checkoutForm = document.getElementById('checkout-form');
    if (checkoutForm) {
        checkoutForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            if (!currentUser) {
                alert('Please login first');
                return;
            }

            const address = document.getElementById('address').value;
            const order = await createOrder(address);

            if (order) {
                showNotification('Order placed successfully!');
                setTimeout(() => {
                    window.location.href = 'order-success.html';
                }, 1000);
            } else {
                showNotification('Failed to place order');
            }
        });
    }
}

/* AUTH FUNCTIONS*/
// LOGIN
async function loginUser(email, password) {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            currentUser = data.user;
            authToken = data.token;
            return { success: true, data };
        }

        return { success: false, error: data.message };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// REGISTER
async function registerUser(username, email, password, confirmPassword) {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                username,
                email,
                password,
                confirmPassword
            })
        });

        const data = await response.json();

        if (response.ok) {
            return { success: true, data };
        }

        return { success: false, error: data.message };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/* NOTIFICATION (SIMPLE)*/
function showNotification(message) {
    alert(message);
}
// Validate checkout form
function validateCheckoutForm() {
    const fullName = document.getElementById('full-name').value.trim();
    const address = document.getElementById('address').value.trim();
    const cardNumber = document.getElementById('card-number').value.trim();
    const expiryDate = document.getElementById('expiry-date').value.trim();
    const cvv = document.getElementById('cvv').value.trim();

    let isValid = true;

    // Validate full name
    if (fullName.length < 3) {
        showFieldError('full-name', 'Name must be at least 3 characters');
        isValid = false;
    } else {
        clearFieldError('full-name');
    }

    // Validate address
    if (address.length < 10) {
        showFieldError('address', 'Please enter a valid address');
        isValid = false;
    } else {
        clearFieldError('address');
    }

    // Validate card number
    const cardRegex = /^\d{16}$/;
    if (!cardRegex.test(cardNumber.replace(/\s/g, ''))) {
        showFieldError('card-number', 'Please enter a valid 16-digit card number');
        isValid = false;
    } else {
        clearFieldError('card-number');
    }

    // Validate expiry date
    const expiryRegex = /^(0[1-9]|1[0-2])\/\d{2}$/;
    if (!expiryRegex.test(expiryDate)) {
        showFieldError('expiry-date', 'Please enter a valid expiry date (MM/YY)');
        isValid = false;
    } else {
        clearFieldError('expiry-date');
    }

    // Validate CVV
    const cvvRegex = /^\d{3,4}$/;
    if (!cvvRegex.test(cvv)) {
        showFieldError('cvv', 'Please enter a valid CVV');
        isValid = false;
    } else {
        clearFieldError('cvv');
    }

    return isValid;
}

// Validate register form
function validateRegisterForm() {
    const fullName = document.getElementById('reg-full-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const confirmPassword = document.getElementById('reg-confirm-password').value;

    let isValid = true;

    if (fullName.length < 3) {
        showFieldError('reg-full-name', 'Name must be at least 3 characters');
        isValid = false;
    } else {
        clearFieldError('reg-full-name');
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showFieldError('reg-email', 'Please enter a valid email');
        isValid = false;
    } else {
        clearFieldError('reg-email');
    }

    if (password.length < 6) {
        showFieldError('reg-password', 'Password must be at least 6 characters');
        isValid = false;
    } else {
        clearFieldError('reg-password');
    }

    if (password !== confirmPassword) {
        showFieldError('reg-confirm-password', 'Passwords do not match');
        isValid = false;
    } else {
        clearFieldError('reg-confirm-password');
    }

    return isValid;
}

// Show field error
function showFieldError(fieldId, message) {
    const field = document.getElementById(fieldId);
    field.classList.add('error');
    
    let errorMsg = field.parentElement.querySelector('.error-message');
    if (!errorMsg) {
        errorMsg = document.createElement('div');
        errorMsg.className = 'error-message';
        field.parentElement.appendChild(errorMsg);
    }
    errorMsg.textContent = message;
}

// Clear field error
function clearFieldError(fieldId) {
    const field = document.getElementById(fieldId);
    field.classList.remove('error');
    const errorMsg = field.parentElement.querySelector('.error-message');
    if (errorMsg) {
        errorMsg.remove();
    }
}

function updateProductVisibility(product) {
    const matchesCategory = product.dataset.categoryMatch !== 'false';
    const matchesSearch = product.dataset.searchMatch !== 'false';
    product.style.display = matchesCategory && matchesSearch ? 'block' : 'none';
}

// Initialize Mobile Menu
function initializeMobileMenu() {
    const menuToggle = document.getElementById('menu-toggle');
    const mainNav = document.getElementById('main-nav');
    const sidebarOverlay = document.getElementById('sidebar-overlay');

    if (!menuToggle || !mainNav) return;

    // Toggle menu
    menuToggle.addEventListener('click', function() {
        menuToggle.classList.toggle('active');
        mainNav.classList.toggle('active');
        if (sidebarOverlay) {
            sidebarOverlay.classList.toggle('active');
        }
        // Prevent body scroll when menu is open
        document.body.style.overflow = mainNav.classList.contains('active') ? 'hidden' : '';
    });

    // Close menu when clicking overlay
    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', function() {
            menuToggle.classList.remove('active');
            mainNav.classList.remove('active');
            sidebarOverlay.classList.remove('active');
            document.body.style.overflow = '';
        });
    }

    // Close menu when clicking a link
    const navLinks = mainNav.querySelectorAll('a');
    navLinks.forEach(link => {
        link.addEventListener('click', function() {
            menuToggle.classList.remove('active');
            mainNav.classList.remove('active');
            if (sidebarOverlay) {
                sidebarOverlay.classList.remove('active');
            }
            document.body.style.overflow = '';
        });
    });

    // Close menu on window resize if it's larger than mobile
    window.addEventListener('resize', function() {
        if (window.innerWidth > 768) {
            menuToggle.classList.remove('active');
            mainNav.classList.remove('active');
            if (sidebarOverlay) {
                sidebarOverlay.classList.remove('active');
            }
            document.body.style.overflow = '';
        }
    });
}

async function initializeSearch() {
    const searchForms = document.querySelectorAll('.nav-search-form');
    if (!searchForms.length) return;

    searchForms.forEach(form => {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            const input = form.querySelector('.nav-search-input');
            if (!input) return;
            const query = input.value.trim();
            if (!query) {
                // If empty, clear search and show all products
                const isInPages = window.location.pathname.includes('/pages/');
                const productsPath = isInPages ? 'products.html' : 'pages/products.html';
                window.location.href = productsPath;
                return;
            }
            const isInPages = window.location.pathname.includes('/pages/');
            const productsPath = isInPages ? 'products.html' : 'pages/products.html';
            window.location.href = `${productsPath}?search=${encodeURIComponent(query)}`;
        });
    });

    // Handle both 'search' and 'q' parameters for compatibility
    const urlParams = new URLSearchParams(window.location.search);
    const searchTerm = urlParams.get('search') || urlParams.get('q');
    if (searchTerm) {
        searchForms.forEach(form => {
            const input = form.querySelector('.nav-search-input');
            if (input) {
                input.value = searchTerm;
            }
        });
        // Apply search filter if on products page
        const productsPage = document.getElementById('products-page');
        if (productsPage) {
            await filterProductsBySearch(searchTerm);
        }
    }
}

async function loadProductDetailsPage() {
    const detailsSection = document.getElementById('product-details-page');
    const notFoundSection = document.getElementById('product-not-found');
    if (!detailsSection) return;

    const params = new URLSearchParams(window.location.search);
    const productId = Number(params.get('id'));

    console.log('Product ID from URL:', productId);

    // Try to load from API first
    let product = await loadProduct(productId);
    
    // If API fails, fallback to static data
    if (!product) {
        // Try both formats: prod1, prod2, etc. and direct numeric ID
        const prodKey = `prod${productId}`;
        product = productsData[prodKey] || productsData[productId] || productsData[String(productId)];
        
        // If still not found, try searching all productsData for matching ID
        if (!product) {
            for (const key in productsData) {
                const prod = productsData[key];
                if (prod && (prod.id === productId || prod.id === String(productId) || prod.id === prodKey)) {
                    product = prod;
                    break;
                }
            }
        }
    }

    if (!product) {
        detailsSection.style.display = 'none';
        if (notFoundSection) {
            notFoundSection.style.display = 'block';
        }
        return;
    }

    detailsSection.style.display = 'block';
    if (notFoundSection) {
        notFoundSection.style.display = 'none';
    }

    if (typeof document !== 'undefined') {
        document.title = `${product.name} - MediShop`;
    }

    const imageEl = document.getElementById('product-main-image');
    const titleEl = document.getElementById('product-title');
    const breadcrumbName = document.getElementById('product-name');
    const priceEl = document.getElementById('product-price');
    const shortDescEl = document.getElementById('product-short-description');
    const descEl = document.getElementById('product-description');
    const benefitsList = document.getElementById('product-benefits');
    const dosageEl = document.getElementById('product-dosage');
    const precautionsEl = document.getElementById('product-precautions');
    const categoryLink = document.getElementById('product-category-link');
    const addToCartBtn = document.getElementById('product-add-to-cart');

    if (imageEl) {
        const imagePath = product.image || '';
        if (imagePath && (imagePath.startsWith('images/') || imagePath.startsWith('uploads/') || imagePath.startsWith('/'))) {
            imageEl.innerHTML = '';
            const img = document.createElement('img');
            img.src = getImagePath(imagePath);
            img.alt = product.name;
            img.style.width = '100%';
            img.style.height = '100%';
            img.style.objectFit = 'contain';
            imageEl.appendChild(img);
        } else if (imagePath && !imagePath.startsWith('http')) {
            imageEl.textContent = imagePath || '💊';
        } else if (imagePath) {
            imageEl.innerHTML = '';
            const img = document.createElement('img');
            img.src = imagePath;
            img.alt = product.name;
            img.style.width = '100%';
            img.style.height = '100%';
            img.style.objectFit = 'contain';
            imageEl.appendChild(img);
        } else {
            imageEl.textContent = '💊';
        }
    }
    if (titleEl) titleEl.textContent = product.name;
    if (breadcrumbName) breadcrumbName.textContent = product.name;
    if (priceEl) priceEl.textContent = `£${parseFloat(product.price || 0).toFixed(2)}`;
    if (shortDescEl) shortDescEl.textContent = product.shortDescription || product.description || '';
    if (descEl) descEl.innerHTML = product.longDescription || product.description || `<p>${product.shortDescription || product.description || ''}</p>`;
    if (benefitsList) {
        benefitsList.innerHTML = (product.benefits && product.benefits.length)
            ? product.benefits.map(benefit => `<li>${benefit}</li>`).join('')
            : '<li>Consult your healthcare provider for personalized advice.</li>';
    }
    if (dosageEl) dosageEl.textContent = product.dosage || 'Refer to packaging for detailed dosage instructions.';
    if (precautionsEl) precautionsEl.textContent = product.precautions || 'Please consult your healthcare provider before use.';
    if (categoryLink) {
        const categoryName = product.category?.name || product.categoryLabel || 'Products';
        const categorySlug = product.category?.name?.toLowerCase().replace(/\s+/g, '-') || product.category || 'all';
        categoryLink.textContent = categoryName;
        categoryLink.href = `products.html?category=${categorySlug}`;
    }

    if (addToCartBtn) {
        addToCartBtn.setAttribute('data-id', product.id);
        addToCartBtn.setAttribute('data-name', product.name);
        addToCartBtn.setAttribute('data-price', product.price);
        addToCartBtn.setAttribute('data-image', product.image || '');
        setupAddToCartButton(addToCartBtn);
    }

    const relatedContainer = document.getElementById('related-products-list');
    if (relatedContainer) {
        const relatedIds = (product.related && product.related.length)
            ? product.related
            : Object.keys(productsData).filter(id => id !== product.id).slice(0, 3);

        const relatedHTML = relatedIds.map(id => {
            const relatedProduct = productsData[id];
            if (!relatedProduct) return '';
            const imageDisplay = relatedProduct.image.startsWith('images/')
                ? `<img src="${getImagePath(relatedProduct.image)}" alt="${relatedProduct.name}" style="max-width: 100%; height: auto;">`
                : relatedProduct.image;
            return `
                <div class="product-card" data-category="${relatedProduct.category}">
                    <div class="product-image">${imageDisplay}</div>
                    <div class="product-info">
                        <h3 class="product-name">${relatedProduct.name}</h3>
                        <p class="product-description">${relatedProduct.shortDescription}</p>
                        <div class="product-price">£${relatedProduct.price.toFixed(2)}</div>
                        <a href="product-details.html?id=${relatedProduct.id}" class="btn btn-secondary" style="margin-bottom: 0.5rem;">View Details</a>
                        <button class="btn btn-primary add-to-cart-btn"
                                data-id="${relatedProduct.id}"
                                data-name="${relatedProduct.name}"
                                data-price="${relatedProduct.price}"
                                data-image="${relatedProduct.image}">
                            Add to Cart
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        relatedContainer.innerHTML = relatedHTML || '<p>No related products available.</p>';
        relatedContainer.querySelectorAll('.add-to-cart-btn').forEach(button => setupAddToCartButton(button));
    }
}

// Create order api
async function createOrder(shippingAddress) {
    if (!currentUser) return null;
    
    try {
        const cartData = await getCart();
        const items = cartData.map(item => ({
            productId: item.productId,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            subtotal: item.subtotal
        }));
        
        const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
        const shipping = 5.00;
        const total = subtotal + shipping;
        
        const response = await fetch(`${API_BASE_URL}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({
                userId: currentUser.id,
                items: items,
                subtotal: subtotal,
                total: total,
                shipping_address: shippingAddress,
                payment_method: 'Fake Card'
            })
        });
        
        const data = await response.json();
        if (response.ok) {
            return data;
        }
        return null;
    } catch (error) {
        console.error('Error creating order:', error);
        return null;
    }
}

// Load order history api
async function loadOrderHistory() {
    const historyContainer = document.getElementById('order-history-list');
    if (!historyContainer) return;
    
    if (!currentUser) {
        historyContainer.innerHTML = `
            <div class="order-empty">
                <div class="empty-cart-icon">📭</div>
                <h3>Please login to view your order history</h3>
                <a href="login.html" class="btn btn-primary" style="margin-top: 1rem;">Login</a>
            </div>
        `;
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/orders/user/${currentUser.id}`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const data = await response.json();
        const orders = data.orders || [];
        
        if (orders.length === 0) {
            const isInPages = window.location.pathname.includes('/pages/');
            const homePath = isInPages ? '../index.html' : 'index.html';
            historyContainer.innerHTML = `
                <div class="order-empty">
                    <div class="empty-cart-icon">📭</div>
                    <h3>No orders yet</h3>
                    <p>Start shopping to see your purchases here.</p>
                    <a href="${homePath}" class="btn btn-primary" style="margin-top: 1rem;">Shop Medicines</a>
                </div>
            `;
            return;
        }
        
        // Display orders
        const isInPages = window.location.pathname.includes('/pages/');
        const homePath = isInPages ? '../index.html' : 'index.html';
        
        const historyHTML = orders.reverse().map(order => {
            const orderDate = new Date(order.createdAt || order.date).toLocaleString();
            const subtotalAmount = parseFloat(order.subtotal || 0);
            const shippingAmount = 5.00; // Fixed shipping
            const totalAmount = parseFloat(order.total || subtotalAmount + shippingAmount);
            
            // Get order items (might need to fetch full order details)
            const itemsHTML = (order.items && order.items.length > 0) 
                ? order.items.map(item => `
                    <div class="order-item">
                        <div class="order-item-name">
                            <strong>${item.productName || item.name || 'Product'}</strong>
                            <span class="order-item-qty">Qty: ${item.quantity} • £${parseFloat(item.productPrice || item.price || 0).toFixed(2)}</span>
                        </div>
                        <div>£${parseFloat(item.subtotal || (item.productPrice || item.price || 0) * item.quantity).toFixed(2)}</div>
                    </div>
                `).join('')
                : '<div class="order-item"><div>No items found</div></div>';
            
            return `
                <div class="order-card">
                    <div class="order-card-header">
                        <span>Order #${order.id}</span>
                        <span>${orderDate}</span>
                    </div>
                    <div class="order-items">
                        ${itemsHTML}
                    </div>
                    <div class="order-card-footer">
                        <div>Customer: ${currentUser.username || currentUser.email}</div>
                        <div>Shipping to: ${order.shipping_address || 'N/A'}</div>
                        <div>Subtotal: £${subtotalAmount.toFixed(2)}</div>
                        <div>Shipping: £${shippingAmount.toFixed(2)}</div>
                        <strong>Total: £${totalAmount.toFixed(2)}</strong>
                        <div style="margin-top: 0.5rem;">Status: <strong>${order.status || 'pending'}</strong></div>
                    </div>
                </div>
            `;
        }).join('');
        
        historyContainer.innerHTML = historyHTML;
    } catch (error) {
        console.error('Error loading order history:', error);
        historyContainer.innerHTML = `
            <div class="order-empty">
                <div class="empty-cart-icon">❌</div>
                <h3>Error loading orders</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', async () => {
    // Initialize mobile menu
    initializeMobileMenu();
    
    // Load cart and update count
    cart = await getCart();
    updateCartCount();
    loadCartItems();
    
    // Load page-specific content
    await loadProductDetailsPage();
    await loadOrderHistory();
    
    // Initialize search
    await initializeSearch();
    
    // Initialize event listeners (forms, etc.)
    await initializeEventListeners();
});


