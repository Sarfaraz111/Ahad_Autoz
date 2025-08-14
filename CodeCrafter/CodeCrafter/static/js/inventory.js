// Inventory Module JavaScript

let currentProductId = null;

// Initialize inventory module
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('/inventory')) {
        initializeInventoryModule();
    }
});

function initializeInventoryModule() {
    loadProducts();
    loadCategories();
    setupInventorySearch();
    setupInventoryKeyboardShortcuts();
}

// Load products with pagination and filters
function loadProducts(page = 1) {
    const search = document.getElementById('search-products').value;
    const categoryId = document.getElementById('category-filter').value;
    const stockFilter = document.getElementById('stock-filter').value;
    
    let url = `/inventory/api/products?page=${page}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (categoryId) url += `&category_id=${categoryId}`;
    if (stockFilter) url += `&stock_filter=${stockFilter}`;
    
    showLoading();
    
    fetch(url)
        .then(response => response.json())
        .then(data => {
            displayProducts(data.products);
            updatePagination(data.current_page, data.pages, loadProducts);
            hideLoading();
        })
        .catch(error => {
            console.error('Error loading products:', error);
            showToast('Error loading products', 'error');
            hideLoading();
        });
}

function displayProducts(products) {
    const tbody = document.getElementById('products-tbody');
    tbody.innerHTML = '';
    
    if (products.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" class="text-center text-muted">No products found</td>
            </tr>
        `;
        return;
    }
    
    products.forEach(product => {
        const row = document.createElement('tr');
        row.className = product.low_stock ? 'table-warning' : '';
        
        row.innerHTML = `
            <td>${product.sku}</td>
            <td>${product.name}</td>
            <td>${product.category}</td>
            <td>PKR ${product.cost_price.toFixed(2)}</td>
            <td>PKR ${product.selling_price.toFixed(2)}</td>
            <td class="${product.low_stock ? 'text-danger fw-bold' : ''}">
                ${product.stock_quantity} ${product.unit}
            </td>
            <td>${product.min_stock_level}</td>
            <td>
                <span class="badge bg-${product.low_stock ? 'danger' : 'success'}">
                    ${product.low_stock ? 'Low Stock' : 'In Stock'}
                </span>
            </td>
            <td>
                <div class="btn-group" role="group">
                    <button class="btn btn-sm btn-outline-primary" onclick="editProduct(${product.id})" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-warning" onclick="showStockAdjustment(${product.id}, '${product.name}', ${product.stock_quantity})" title="Adjust Stock">
                        <i class="fas fa-exchange-alt"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-info" onclick="viewStockMovements(${product.id})" title="Stock History">
                        <i class="fas fa-history"></i>
                    </button>
                </div>
            </td>
        `;
        
        tbody.appendChild(row);
    });
}

// Product modal functions
function showProductModal(id = null) {
    currentProductId = id;
    const modal = new bootstrap.Modal(document.getElementById('productModal'));
    const title = document.getElementById('productModalTitle');
    
    if (id) {
        title.textContent = 'Edit Product';
        loadProductData(id);
    } else {
        title.textContent = 'Add New Product';
        document.getElementById('product-form').reset();
        document.getElementById('product-id').value = '';
        generateSKU();
    }
    
    modal.show();
}

function loadProductData(id) {
    showLoading();
    
    fetch(`/inventory/api/product/${id}`)
        .then(response => response.json())
        .then(product => {
            document.getElementById('product-id').value = product.id;
            document.getElementById('product-name').value = product.name;
            document.getElementById('product-sku').value = product.sku;
            document.getElementById('product-category').value = product.category_id || '';
            document.getElementById('product-unit').value = product.unit;
            document.getElementById('product-cost-price').value = product.cost_price;
            document.getElementById('product-selling-price').value = product.selling_price;
            document.getElementById('product-min-stock').value = product.min_stock_level;
            document.getElementById('product-description').value = product.description || '';
            
            hideLoading();
        })
        .catch(error => {
            console.error('Error loading product:', error);
            showToast('Error loading product data', 'error');
            hideLoading();
        });
}

function saveProduct() {
    const formData = {
        id: document.getElementById('product-id').value || null,
        name: document.getElementById('product-name').value,
        sku: document.getElementById('product-sku').value,
        category_id: document.getElementById('product-category').value || null,
        unit: document.getElementById('product-unit').value,
        cost_price: parseFloat(document.getElementById('product-cost-price').value),
        selling_price: parseFloat(document.getElementById('product-selling-price').value),
        min_stock_level: parseInt(document.getElementById('product-min-stock').value),
        description: document.getElementById('product-description').value
    };
    
    // Validation
    if (!formData.name || !formData.sku || !formData.cost_price || !formData.selling_price) {
        showToast('Please fill in all required fields', 'error');
        return;
    }
    
    if (formData.cost_price < 0 || formData.selling_price < 0) {
        showToast('Prices cannot be negative', 'error');
        return;
    }
    
    if (formData.selling_price < formData.cost_price) {
        if (!confirm('Selling price is less than cost price. Continue?')) {
            return;
        }
    }
    
    showLoading();
    
    fetch('/inventory/api/save-product', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showToast(data.message, 'success');
            bootstrap.Modal.getInstance(document.getElementById('productModal')).hide();
            loadProducts();
        } else {
            showToast(data.error || 'Error saving product', 'error');
        }
        hideLoading();
    })
    .catch(error => {
        console.error('Error saving product:', error);
        showToast('Error saving product', 'error');
        hideLoading();
    });
}

function editProduct(id) {
    showProductModal(id);
}

function generateSKU() {
    // Generate a simple SKU based on timestamp
    const timestamp = Date.now().toString().slice(-6);
    document.getElementById('product-sku').value = 'SKU' + timestamp;
}

// Stock adjustment functions
function showStockAdjustment(productId, productName, currentStock) {
    document.getElementById('adjustment-product-id').value = productId;
    document.getElementById('adjustment-product-name').value = productName;
    document.getElementById('adjustment-current-stock').value = currentStock;
    document.getElementById('adjustment-quantity').value = '';
    document.getElementById('adjustment-notes').value = '';
    
    const modal = new bootstrap.Modal(document.getElementById('stockAdjustmentModal'));
    modal.show();
}

function adjustStock() {
    const productId = document.getElementById('adjustment-product-id').value;
    const adjustmentQuantity = parseInt(document.getElementById('adjustment-quantity').value);
    const notes = document.getElementById('adjustment-notes').value;
    
    if (!adjustmentQuantity || adjustmentQuantity === 0) {
        showToast('Please enter a valid adjustment quantity', 'error');
        return;
    }
    
    const adjustmentData = {
        product_id: parseInt(productId),
        adjustment_quantity: adjustmentQuantity,
        notes: notes
    };
    
    showLoading();
    
    fetch('/inventory/api/adjust-stock', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(adjustmentData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showToast(data.message, 'success');
            bootstrap.Modal.getInstance(document.getElementById('stockAdjustmentModal')).hide();
            loadProducts(); // Refresh the products list
        } else {
            showToast(data.error || 'Error adjusting stock', 'error');
        }
        hideLoading();
    })
    .catch(error => {
        console.error('Error adjusting stock:', error);
        showToast('Error adjusting stock', 'error');
        hideLoading();
    });
}

// Stock movements history
function viewStockMovements(productId) {
    fetch(`/inventory/api/stock-movements/${productId}`)
        .then(response => response.json())
        .then(movements => {
            displayStockMovements(movements);
        })
        .catch(error => {
            console.error('Error loading stock movements:', error);
            showToast('Error loading stock movements', 'error');
        });
}

function displayStockMovements(movements) {
    let modalHTML = `
        <div class="modal fade" id="stockMovementsModal" tabindex="-1">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Stock Movement History</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="table-responsive">
                            <table class="table table-sm">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Type</th>
                                        <th>Quantity</th>
                                        <th>Reference</th>
                                        <th>User</th>
                                        <th>Notes</th>
                                    </tr>
                                </thead>
                                <tbody>
    `;
    
    if (movements.length === 0) {
        modalHTML += '<tr><td colspan="6" class="text-center text-muted">No movements found</td></tr>';
    } else {
        movements.forEach(movement => {
            const typeClass = movement.movement_type === 'in' ? 'text-success' : 
                             movement.movement_type === 'out' ? 'text-danger' : 'text-warning';
            
            modalHTML += `
                <tr>
                    <td>${formatDateTime(movement.created_at)}</td>
                    <td><span class="${typeClass}">${movement.movement_type.toUpperCase()}</span></td>
                    <td>${movement.quantity}</td>
                    <td>${movement.reference_type || '-'}</td>
                    <td>${movement.user}</td>
                    <td>${movement.notes || '-'}</td>
                </tr>
            `;
        });
    }
    
    modalHTML += `
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal if any
    const existingModal = document.getElementById('stockMovementsModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Add new modal to body
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('stockMovementsModal'));
    modal.show();
    
    // Remove modal from DOM when hidden
    document.getElementById('stockMovementsModal').addEventListener('hidden.bs.modal', function() {
        this.remove();
    });
}

// Low stock alerts
function showLowStockAlert() {
    fetch('/inventory/api/low-stock-alerts')
        .then(response => response.json())
        .then(alerts => {
            displayLowStockAlerts(alerts);
        })
        .catch(error => {
            console.error('Error loading low stock alerts:', error);
            showToast('Error loading low stock alerts', 'error');
        });
}

function displayLowStockAlerts(alerts) {
    const tbody = document.getElementById('low-stock-tbody');
    tbody.innerHTML = '';
    
    if (alerts.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-success">
                    <i class="fas fa-check-circle"></i> All products are well stocked!
                </td>
            </tr>
        `;
    } else {
        alerts.forEach(product => {
            const shortfall = product.min_stock_level - product.current_stock;
            const row = `
                <tr>
                    <td>${product.name}</td>
                    <td>${product.sku}</td>
                    <td class="text-danger fw-bold">${product.current_stock} ${product.unit}</td>
                    <td>${product.min_stock_level} ${product.unit}</td>
                    <td class="text-warning fw-bold">${shortfall} ${product.unit}</td>
                </tr>
            `;
            tbody.innerHTML += row;
        });
    }
    
    const modal = new bootstrap.Modal(document.getElementById('lowStockModal'));
    modal.show();
}

// Categories management
function loadCategories() {
    fetch('/inventory/api/categories')
        .then(response => response.json())
        .then(categories => {
            const categorySelect = document.getElementById('product-category');
            const categoryFilter = document.getElementById('category-filter');
            
            // Clear existing options
            categorySelect.innerHTML = '<option value="">Select Category</option>';
            categoryFilter.innerHTML = '<option value="">All Categories</option>';
            
            categories.forEach(category => {
                const option1 = new Option(category.name, category.id);
                const option2 = new Option(category.name, category.id);
                
                categorySelect.appendChild(option1);
                categoryFilter.appendChild(option2);
            });
        })
        .catch(error => {
            console.error('Error loading categories:', error);
        });
}

// Search functionality
function setupInventorySearch() {
    const searchInput = document.getElementById('search-products');
    if (searchInput) {
        let searchTimeout;
        
        searchInput.addEventListener('input', function() {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                loadProducts(1);
            }, 500);
        });
        
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                loadProducts(1);
            }
        });
    }
    
    // Category filter
    const categoryFilter = document.getElementById('category-filter');
    if (categoryFilter) {
        categoryFilter.addEventListener('change', function() {
            loadProducts(1);
        });
    }
    
    // Stock filter
    const stockFilter = document.getElementById('stock-filter');
    if (stockFilter) {
        stockFilter.addEventListener('change', function() {
            loadProducts(1);
        });
    }
}

// Auto-calculate profit margin
document.addEventListener('DOMContentLoaded', function() {
    const costPriceInput = document.getElementById('product-cost-price');
    const sellingPriceInput = document.getElementById('product-selling-price');
    
    function calculateProfitMargin() {
        const costPrice = parseFloat(costPriceInput?.value || 0);
        const sellingPrice = parseFloat(sellingPriceInput?.value || 0);
        
        if (costPrice > 0 && sellingPrice > 0) {
            const profit = sellingPrice - costPrice;
            const margin = (profit / sellingPrice) * 100;
            
            // You can display this somewhere if needed
            console.log(`Profit: PKR ${profit.toFixed(2)}, Margin: ${margin.toFixed(2)}%`);
        }
    }
    
    if (costPriceInput) costPriceInput.addEventListener('input', calculateProfitMargin);
    if (sellingPriceInput) sellingPriceInput.addEventListener('input', calculateProfitMargin);
});

// Keyboard shortcuts for inventory
function setupInventoryKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        if (e.ctrlKey) {
            switch(e.key) {
                case 'n':
                    e.preventDefault();
                    if (window.location.pathname.includes('/inventory')) {
                        showProductModal();
                    }
                    break;
                    
                case 'f':
                    e.preventDefault();
                    const searchInput = document.getElementById('search-products');
                    if (searchInput) {
                        searchInput.focus();
                        searchInput.select();
                    }
                    break;
            }
        }
        
        // F-key shortcuts
        switch(e.key) {
            case 'F5':
                e.preventDefault();
                loadProducts();
                break;
                
            case 'F11':
                e.preventDefault();
                showLowStockAlert();
                break;
        }
    });
}

// Cost price suggestion based on selling price and desired margin
function suggestCostPrice() {
    const sellingPrice = parseFloat(document.getElementById('product-selling-price').value);
    const desiredMargin = 30; // 30% default margin
    
    if (sellingPrice > 0) {
        const suggestedCostPrice = sellingPrice * (1 - desiredMargin / 100);
        document.getElementById('product-cost-price').value = suggestedCostPrice.toFixed(2);
        
        showToast(`Suggested cost price for ${desiredMargin}% margin: PKR ${suggestedCostPrice.toFixed(2)}`, 'info');
    }
}

// Export inventory data
function exportInventory() {
    fetch('/inventory/api/products?all=true')
        .then(response => response.json())
        .then(data => {
            const exportData = data.products.map(product => ({
                SKU: product.sku,
                Name: product.name,
                Category: product.category,
                'Cost Price': product.cost_price,
                'Selling Price': product.selling_price,
                'Stock Quantity': product.stock_quantity,
                'Min Stock Level': product.min_stock_level,
                Unit: product.unit,
                Status: product.low_stock ? 'Low Stock' : 'In Stock'
            }));
            
            exportToCSV(exportData, 'inventory_' + new Date().toISOString().split('T')[0]);
        })
        .catch(error => {
            console.error('Error exporting inventory:', error);
            showToast('Error exporting inventory', 'error');
        });
}
