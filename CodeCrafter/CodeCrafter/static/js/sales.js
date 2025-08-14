// Sales Module JavaScript

let currentSaleItems = [];
let currentCustomer = null;
let productSuggestions = [];
let customerSuggestions = [];

// Initialize sales module
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('/sales')) {
        initializeSalesModule();
    }
});

// Global click handler to hide suggestions
document.addEventListener('click', function(e) {
    // Hide customer suggestions if clicking outside
    if (!e.target.closest('#customer-search') && !e.target.closest('#customer-suggestions')) {
        hideCustomerSuggestions();
    }
    
    // Hide product suggestions if clicking outside any product search
    if (!e.target.closest('.product-search') && !e.target.closest('.suggestions-dropdown')) {
        for (let i = 0; i < 50; i++) {
            hideProductSuggestions(i);
        }
    }
});

function initializeSalesModule() {
    setupProductTable();
    setupCustomerSearch();
    setupCalculations();
    setupKeyboardShortcuts();
    
    // Load initial data if this is a new sale
    if (document.getElementById('products-tbody')) {
        createEmptyRows();
    }
}

// Setup product table with 50 rows
function setupProductTable() {
    const tbody = document.getElementById('products-tbody');
    if (!tbody) return;
    
    // Clear existing rows
    tbody.innerHTML = '';
    
    // Create 50 rows
    for (let i = 0; i < 50; i++) {
        createProductRow(i);
    }
    
    // Set table container height to show only 7 rows
    const tableContainer = document.querySelector('.table-container');
    if (tableContainer) {
        tableContainer.style.height = '300px'; // Approximately 7 rows
        tableContainer.style.overflowY = 'auto';
    }
}

function createProductRow(index) {
    const tbody = document.getElementById('products-tbody');
    const row = document.createElement('tr');
    row.innerHTML = `
        <td class="position-relative">
            <input type="text" 
                   class="form-control product-search" 
                   placeholder="Search product..." 
                   data-row="${index}"
                   autocomplete="off">
            <div class="suggestions-dropdown" id="product-suggestions-${index}"></div>
        </td>
        <td>
            <input type="number" 
                   class="form-control quantity-input" 
                   min="1" 
                   step="1" 
                   data-row="${index}"
                   disabled>
        </td>
        <td>
            <input type="number" 
                   class="form-control price-input" 
                   min="0" 
                   step="0.01" 
                   data-row="${index}"
                   disabled>
        </td>
        <td>
            <span class="total-display" data-row="${index}">0.00</span>
        </td>
        <td>
            <button type="button" 
                    class="btn btn-sm btn-danger remove-row" 
                    data-row="${index}"
                    disabled>
                <i class="fas fa-trash"></i>
            </button>
        </td>
    `;
    
    tbody.appendChild(row);
    
    // Setup event listeners for the row
    setupRowEventListeners(row, index);
}

function setupRowEventListeners(row, index) {
    const productSearch = row.querySelector('.product-search');
    const quantityInput = row.querySelector('.quantity-input');
    const priceInput = row.querySelector('.price-input');
    const removeBtn = row.querySelector('.remove-row');
    
    // Product search
    setupProductSearch(productSearch, index);
    
    // Quantity change with stock validation
    quantityInput.addEventListener('input', function() {
        const productSearch = this.closest('tr').querySelector('.product-search');
        const maxStock = parseInt(productSearch.dataset.maxStock) || 0;
        const quantity = parseInt(this.value) || 0;
        
        if (maxStock > 0 && quantity > maxStock) {
            alert(`Insufficient stock! Available: ${maxStock}`);
            this.value = maxStock;
        }
        
        calculateRowTotal(index);
        calculateGrandTotal();
    });
    
    // Price change
    priceInput.addEventListener('input', function() {
        calculateRowTotal(index);
        calculateGrandTotal();
    });
    
    // Remove row
    removeBtn.addEventListener('click', function() {
        clearRow(index);
    });
    
    // Enter key navigation
    productSearch.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            quantityInput.focus();
        }
    });
    
    quantityInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            priceInput.focus();
        }
    });
    
    priceInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            // Move to next row
            const nextRow = index + 1;
            const nextProductSearch = document.querySelector(`[data-row="${nextRow}"].product-search`);
            if (nextProductSearch) {
                nextProductSearch.focus();
            }
        }
    });
}

function setupProductSearch(input, rowIndex) {
    let searchTimeout;
    
    input.addEventListener('input', function() {
        clearTimeout(searchTimeout);
        const query = this.value.trim();
        
        if (query.length < 2) {
            hideProductSuggestions(rowIndex);
            return;
        }
        
        searchTimeout = setTimeout(() => {
            searchProducts(query, rowIndex);
        }, 300);
    });
    
    // Keyboard navigation
    input.addEventListener('keydown', function(e) {
        const suggestions = document.getElementById(`product-suggestions-${rowIndex}`);
        const items = suggestions.querySelectorAll('.suggestion-item');
        
        let selectedIndex = -1;
        items.forEach((item, idx) => {
            if (item.classList.contains('active')) {
                selectedIndex = idx;
            }
        });
        
        switch(e.key) {
            case 'ArrowDown':
                e.preventDefault();
                selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
                updateProductSelection(items, selectedIndex);
                break;
                
            case 'ArrowUp':
                e.preventDefault();
                selectedIndex = Math.max(selectedIndex - 1, -1);
                updateProductSelection(items, selectedIndex);
                break;
                
            case 'Enter':
                e.preventDefault();
                if (selectedIndex >= 0 && items[selectedIndex]) {
                    items[selectedIndex].click();
                }
                break;
                
            case 'Escape':
                hideProductSuggestions(rowIndex);
                break;
        }
    });
}

function searchProducts(query, rowIndex) {
    console.log('Searching products:', query, 'for row:', rowIndex);
    showLoading();
    
    fetch(`/sales/api/search-products?q=${encodeURIComponent(query)}`)
        .then(response => response.json())
        .then(products => {
            console.log('Products found:', products);
            displayProductSuggestions(products, rowIndex);
            hideLoading();
        })
        .catch(error => {
            console.error('Error searching products:', error);
            hideLoading();
        });
}

function displayProductSuggestions(products, rowIndex) {
    const container = document.getElementById(`product-suggestions-${rowIndex}`);
    if (!container) return;
    
    container.innerHTML = '';
    container.classList.add('show');
    
    if (products.length === 0) {
        container.innerHTML = '<div class="suggestion-item">No products found</div>';
        return;
    }
    
    products.forEach((product, index) => {
        const div = document.createElement('div');
        div.className = 'suggestion-item';
        div.setAttribute('tabindex', '0');
        div.innerHTML = `
            <div class="fw-bold">${product.name}</div>
            <div class="small text-muted">SKU: ${product.sku} | Stock: ${product.stock} ${product.unit}</div>
            <div class="small text-success">PKR ${product.price.toFixed(2)}</div>
        `;
        
        div.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            selectProduct(product, rowIndex);
        });
        
        // Add keyboard support
        div.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                selectProduct(product, rowIndex);
            }
        });
        
        container.appendChild(div);
    });
}

function selectProduct(product, rowIndex) {
    const tbody = document.getElementById('products-tbody');
    const row = tbody.children[rowIndex];
    
    if (!row) return;
    
    const productSearch = row.querySelector('.product-search');
    const quantityInput = row.querySelector('.quantity-input');
    const priceInput = row.querySelector('.price-input');
    const removeBtn = row.querySelector('.remove-row');
    
    // Check stock availability
    if (product.stock <= 0) {
        alert('This product is out of stock!');
        return;
    }
    
    // Set product data
    productSearch.value = product.name;
    productSearch.dataset.productId = product.id;
    productSearch.dataset.maxStock = product.stock;
    priceInput.value = product.price.toFixed(2);
    quantityInput.value = 1;
    
    // Enable inputs
    quantityInput.disabled = false;
    priceInput.disabled = false;
    removeBtn.disabled = false;
    
    // Hide suggestions
    hideProductSuggestions(rowIndex);
    
    // Calculate total
    calculateRowTotal(rowIndex);
    calculateGrandTotal();
    
    // Focus on quantity
    setTimeout(() => {
        quantityInput.focus();
        quantityInput.select();
    }, 100);
}

function hideProductSuggestions(rowIndex) {
    const container = document.getElementById(`product-suggestions-${rowIndex}`);
    if (container) {
        container.classList.remove('show');
        container.innerHTML = '';
    }
}

function updateProductSelection(items, selectedIndex) {
    items.forEach((item, index) => {
        if (index === selectedIndex) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

function calculateRowTotal(rowIndex) {
    const tbody = document.getElementById('products-tbody');
    const row = tbody.children[rowIndex];
    
    if (!row) return;
    
    const quantityInput = row.querySelector('.quantity-input');
    const priceInput = row.querySelector('.price-input');
    const totalDisplay = row.querySelector('.total-display');
    
    const quantity = parseFloat(quantityInput.value) || 0;
    const price = parseFloat(priceInput.value) || 0;
    const total = quantity * price;
    
    totalDisplay.textContent = total.toFixed(2);
}

function clearRow(rowIndex) {
    const tbody = document.getElementById('products-tbody');
    const row = tbody.children[rowIndex];
    
    if (!row) return;
    
    const productSearch = row.querySelector('.product-search');
    const quantityInput = row.querySelector('.quantity-input');
    const priceInput = row.querySelector('.price-input');
    const totalDisplay = row.querySelector('.total-display');
    const removeBtn = row.querySelector('.remove-row');
    
    // Clear values
    productSearch.value = '';
    productSearch.dataset.productId = '';
    quantityInput.value = '';
    priceInput.value = '';
    totalDisplay.textContent = '0.00';
    
    // Disable inputs
    quantityInput.disabled = true;
    priceInput.disabled = true;
    removeBtn.disabled = true;
    
    // Recalculate totals
    calculateGrandTotal();
}

// Customer search functionality
function setupCustomerSearch() {
    const customerSearch = document.getElementById('customer-search');
    if (!customerSearch) return;
    
    let searchTimeout;
    
    customerSearch.addEventListener('input', function() {
        clearTimeout(searchTimeout);
        const query = this.value.trim();
        
        if (query.length < 2) {
            hideCustomerSuggestions();
            return;
        }
        
        searchTimeout = setTimeout(() => {
            searchCustomers(query);
        }, 300);
    });
    
    // Keyboard navigation for customer search
    customerSearch.addEventListener('keydown', function(e) {
        const suggestions = document.getElementById('customer-suggestions');
        const items = suggestions.querySelectorAll('.suggestion-item');
        
        let selectedIndex = -1;
        items.forEach((item, idx) => {
            if (item.classList.contains('active')) {
                selectedIndex = idx;
            }
        });
        
        switch(e.key) {
            case 'ArrowDown':
                e.preventDefault();
                selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
                updateCustomerSelection(items, selectedIndex);
                break;
                
            case 'ArrowUp':
                e.preventDefault();
                selectedIndex = Math.max(selectedIndex - 1, -1);
                updateCustomerSelection(items, selectedIndex);
                break;
                
            case 'Enter':
                e.preventDefault();
                if (selectedIndex >= 0 && items[selectedIndex]) {
                    items[selectedIndex].click();
                }
                break;
                
            case 'Escape':
                hideCustomerSuggestions();
                break;
        }
    });
}

function searchCustomers(query) {
    fetch(`/sales/api/search-customers?q=${encodeURIComponent(query)}`)
        .then(response => response.json())
        .then(customers => {
            displayCustomerSuggestions(customers);
        })
        .catch(error => {
            console.error('Error searching customers:', error);
        });
}

function displayCustomerSuggestions(customers) {
    const container = document.getElementById('customer-suggestions');
    if (!container) return;
    
    container.innerHTML = '';
    container.classList.add('show');
    
    if (customers.length === 0) {
        container.innerHTML = '<div class="suggestion-item">No customers found</div>';
        return;
    }
    
    customers.forEach(customer => {
        const div = document.createElement('div');
        div.className = 'suggestion-item';
        div.setAttribute('tabindex', '0');
        div.innerHTML = `
            <div class="fw-bold">${customer.name}</div>
            <div class="small text-muted">${customer.phone || 'No phone'}</div>
            <div class="small ${customer.balance > 0 ? 'text-danger' : 'text-success'}">
                Balance: PKR ${customer.balance.toFixed(2)}
            </div>
        `;
        
        div.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            selectCustomer(customer);
        });
        
        div.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                selectCustomer(customer);
            }
        });
        
        container.appendChild(div);
    });
}

function selectCustomer(customer) {
    const customerSearch = document.getElementById('customer-search');
    const customerId = document.getElementById('customer-id');
    
    customerSearch.value = customer.name;
    customerId.value = customer.id;
    currentCustomer = customer;
    
    hideCustomerSuggestions();
}

function hideCustomerSuggestions() {
    const container = document.getElementById('customer-suggestions');
    if (container) {
        container.classList.remove('show');
        container.innerHTML = '';
    }
}

function updateCustomerSelection(items, selectedIndex) {
    items.forEach((item, index) => {
        if (index === selectedIndex) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

// Calculations
function setupCalculations() {
    const discountInput = document.getElementById('discount-amount');
    const taxInput = document.getElementById('tax-amount');
    const paidInput = document.getElementById('paid-amount');
    
    if (discountInput) {
        discountInput.addEventListener('input', function() {
            document.getElementById('discount-display').textContent = parseFloat(this.value || 0).toFixed(2);
            calculateGrandTotal();
        });
    }
    
    if (taxInput) {
        taxInput.addEventListener('input', function() {
            document.getElementById('tax-display').textContent = parseFloat(this.value || 0).toFixed(2);
            calculateGrandTotal();
        });
    }
    
    if (paidInput) {
        paidInput.addEventListener('input', function() {
            document.getElementById('paid-display').textContent = parseFloat(this.value || 0).toFixed(2);
        });
    }
}

function calculateGrandTotal() {
    let subtotal = 0;
    
    // Calculate subtotal from all rows
    const totalDisplays = document.querySelectorAll('.total-display');
    totalDisplays.forEach(display => {
        subtotal += parseFloat(display.textContent) || 0;
    });
    
    const discount = parseFloat(document.getElementById('discount-amount')?.value || 0);
    const tax = parseFloat(document.getElementById('tax-amount')?.value || 0);
    
    const grandTotal = subtotal - discount + tax;
    
    // Update displays
    document.getElementById('subtotal').textContent = subtotal.toFixed(2);
    document.getElementById('grand-total').textContent = grandTotal.toFixed(2);
}

// Modal functions
function showCustomerModal() {
    const modal = new bootstrap.Modal(document.getElementById('customerModal'));
    document.getElementById('customer-form').reset();
    modal.show();
}

function saveNewCustomer() {
    const formData = {
        name: document.getElementById('new-customer-name').value,
        phone: document.getElementById('new-customer-phone').value,
        email: document.getElementById('new-customer-email').value,
        address: document.getElementById('new-customer-address').value
    };
    
    if (!formData.name.trim()) {
        showToast('Customer name is required', 'error');
        return;
    }
    
    showLoading();
    
    fetch('/customers/api/save-customer', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showToast('Customer added successfully', 'success');
            bootstrap.Modal.getInstance(document.getElementById('customerModal')).hide();
            
            // Select the new customer
            const customer = {
                id: data.customer_id,
                name: formData.name,
                phone: formData.phone,
                balance: 0
            };
            selectCustomer(customer);
        } else {
            showToast(data.error || 'Error adding customer', 'error');
        }
        hideLoading();
    })
    .catch(error => {
        console.error('Error adding customer:', error);
        showToast('Error adding customer', 'error');
        hideLoading();
    });
}

// Save sale
function saveSale() {
    const saleData = collectSaleData();
    if (!validateSaleData(saleData)) return;
    
    showLoading();
    
    fetch('/sales/api/save', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(saleData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showToast('Sale saved successfully', 'success');
            // Optionally redirect or clear form
            setTimeout(() => {
                window.location.href = '/sales/';
            }, 1500);
        } else {
            showToast(data.error || 'Error saving sale', 'error');
        }
        hideLoading();
    })
    .catch(error => {
        console.error('Error saving sale:', error);
        showToast('Error saving sale', 'error');
        hideLoading();
    });
}

function saveAndPrint() {
    const saleData = collectSaleData();
    if (!validateSaleData(saleData)) return;
    
    showLoading();
    
    fetch('/sales/api/save', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(saleData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showToast('Sale saved successfully', 'success');
            // Open receipt in new window for printing
            const receiptUrl = `/sales/receipt/${data.sale_id}`;
            window.open(receiptUrl, '_blank', 'width=400,height=600');
            
            // Redirect after short delay
            setTimeout(() => {
                window.location.href = '/sales/';
            }, 1500);
        } else {
            showToast(data.error || 'Error saving sale', 'error');
        }
        hideLoading();
    })
    .catch(error => {
        console.error('Error saving sale:', error);
        showToast('Error saving sale', 'error');
        hideLoading();
    });
}

function collectSaleData() {
    const items = [];
    const rows = document.querySelectorAll('#products-tbody tr');
    
    rows.forEach((row, index) => {
        const productSearch = row.querySelector('.product-search');
        const quantityInput = row.querySelector('.quantity-input');
        const priceInput = row.querySelector('.price-input');
        
        const productId = productSearch.dataset.productId;
        const quantity = parseInt(quantityInput.value);
        const unitPrice = parseFloat(priceInput.value);
        
        if (productId && quantity && unitPrice) {
            items.push({
                product_id: parseInt(productId),
                quantity: quantity,
                unit_price: unitPrice,
                total_price: quantity * unitPrice
            });
        }
    });
    
    const subtotal = parseFloat(document.getElementById('subtotal').textContent);
    const discountAmount = parseFloat(document.getElementById('discount-amount')?.value || 0);
    const taxAmount = parseFloat(document.getElementById('tax-amount')?.value || 0);
    const totalAmount = parseFloat(document.getElementById('grand-total').textContent);
    const paidAmount = parseFloat(document.getElementById('paid-amount')?.value || 0);
    
    return {
        invoice_number: document.getElementById('invoice-number').value,
        customer_id: document.getElementById('customer-id').value || null,
        items: items,
        subtotal: subtotal,
        discount_amount: discountAmount,
        tax_amount: taxAmount,
        total_amount: totalAmount,
        paid_amount: paidAmount,
        notes: document.getElementById('sale-notes')?.value || ''
    };
}

function validateSaleData(data) {
    if (!data.items || data.items.length === 0) {
        showToast('Please add at least one product', 'error');
        return false;
    }
    
    if (data.total_amount <= 0) {
        showToast('Sale total must be greater than 0', 'error');
        return false;
    }
    
    return true;
}

function clearSale() {
    if (confirm('Are you sure you want to clear all data?')) {
        // Clear all rows
        const rows = document.querySelectorAll('#products-tbody tr');
        rows.forEach((row, index) => {
            clearRow(index);
        });
        
        // Clear customer
        document.getElementById('customer-search').value = '';
        document.getElementById('customer-id').value = '';
        currentCustomer = null;
        
        // Clear totals
        document.getElementById('discount-amount').value = '';
        document.getElementById('tax-amount').value = '';
        document.getElementById('paid-amount').value = '';
        document.getElementById('sale-notes').value = '';
        
        calculateGrandTotal();
        
        showToast('Sale cleared', 'info');
    }
}

// View and print existing sales
function viewSale(saleId) {
    window.location.href = `/sales/api/get-sale/${saleId}`;
}

function printReceipt(saleId) {
    const receiptUrl = `/sales/receipt/${saleId}`;
    window.open(receiptUrl, '_blank', 'width=400,height=600');
}

// Navigation functions
function newSale() {
    window.location.href = '/sales/new';
}

// Keyboard shortcuts specific to sales
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        if (e.ctrlKey) {
            switch(e.key) {
                case 's':
                    e.preventDefault();
                    saveSale();
                    break;
                    
                case 'p':
                    e.preventDefault();
                    saveAndPrint();
                    break;
                    
                case 'n':
                    e.preventDefault();
                    if (window.location.pathname.includes('/sales') && !window.location.pathname.includes('/new')) {
                        newSale();
                    }
                    break;
            }
        }
        
        // F-key shortcuts
        switch(e.key) {
            case 'F9':
                e.preventDefault();
                showCustomerModal();
                break;
        }
    });
}

// Create empty rows for new sale form
function createEmptyRows() {
    const tbody = document.getElementById('products-tbody');
    if (tbody && tbody.children.length === 0) {
        setupProductTable();
    }
}
