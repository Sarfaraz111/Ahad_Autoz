// Purchases Module JavaScript

let currentPurchaseItems = [];
let currentSupplier = null;

// Initialize purchases module
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('/purchases')) {
        initializePurchasesModule();
    }
});

// Print purchase receipt function
function printLastPurchase() {
    if (window.lastPurchaseId) {
        printPurchaseReceipt(window.lastPurchaseId);
    } else {
        showToast('No purchase to print', 'error');
    }
}

function printPurchaseReceipt(purchaseId) {
    const printWindow = window.open(`/purchases/receipt/${purchaseId}?auto-print=true`, '_blank', 'width=400,height=600');
    if (!printWindow) {
        showToast('Please allow popups for printing', 'error');
    }
}

// Global click handler to hide suggestions
document.addEventListener('click', function(e) {
    // Hide supplier suggestions if clicking outside
    if (!e.target.closest('#supplier-search') && !e.target.closest('#supplier-suggestions')) {
        hideSupplierSuggestions();
    }
    
    // Hide product suggestions if clicking outside any product search
    if (!e.target.closest('.product-search') && !e.target.closest('.suggestions-dropdown')) {
        for (let i = 0; i < 50; i++) {
            hidePurchaseProductSuggestions(i);
        }
    }
});

function initializePurchasesModule() {
    setupPurchaseProductTable();
    setupSupplierSearch();
    setupPurchaseCalculations();
    setupPurchaseKeyboardShortcuts();
    
    // Load initial data if this is a new purchase
    if (document.getElementById('products-tbody')) {
        createEmptyPurchaseRows();
    }
}

// Setup product table for purchases
function setupPurchaseProductTable() {
    const tbody = document.getElementById('products-tbody');
    if (!tbody) return;
    
    // Clear existing rows
    tbody.innerHTML = '';
    
    // Create 50 rows
    for (let i = 0; i < 50; i++) {
        createPurchaseProductRow(i);
    }
    
    // Set table container height to show only 7 rows
    const tableContainer = document.querySelector('.table-container');
    if (tableContainer) {
        tableContainer.style.height = '300px';
        tableContainer.style.overflowY = 'auto';
    }
}

function createPurchaseProductRow(index) {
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
                   class="form-control cost-input" 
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
    setupPurchaseRowEventListeners(row, index);
}

function setupPurchaseRowEventListeners(row, index) {
    const productSearch = row.querySelector('.product-search');
    const quantityInput = row.querySelector('.quantity-input');
    const costInput = row.querySelector('.cost-input');
    const removeBtn = row.querySelector('.remove-row');
    
    // Product search
    setupPurchaseProductSearch(productSearch, index);
    
    // Quantity change
    quantityInput.addEventListener('input', function() {
        calculatePurchaseRowTotal(index);
        calculatePurchaseGrandTotal();
    });
    
    // Cost change
    costInput.addEventListener('input', function() {
        calculatePurchaseRowTotal(index);
        calculatePurchaseGrandTotal();
    });
    
    // Remove row
    removeBtn.addEventListener('click', function() {
        clearPurchaseRow(index);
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
            costInput.focus();
        }
    });
    
    costInput.addEventListener('keydown', function(e) {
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

function setupPurchaseProductSearch(input, rowIndex) {
    let searchTimeout;
    
    input.addEventListener('input', function() {
        clearTimeout(searchTimeout);
        const query = this.value.trim();
        
        if (query.length < 2) {
            hidePurchaseProductSuggestions(rowIndex);
            return;
        }
        
        searchTimeout = setTimeout(() => {
            searchPurchaseProducts(query, rowIndex);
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
                updatePurchaseProductSelection(items, selectedIndex);
                break;
                
            case 'ArrowUp':
                e.preventDefault();
                selectedIndex = Math.max(selectedIndex - 1, -1);
                updatePurchaseProductSelection(items, selectedIndex);
                break;
                
            case 'Enter':
                e.preventDefault();
                if (selectedIndex >= 0 && items[selectedIndex]) {
                    items[selectedIndex].click();
                }
                break;
                
            case 'Escape':
                hidePurchaseProductSuggestions(rowIndex);
                break;
        }
    });
}

function searchPurchaseProducts(query, rowIndex) {
    showLoading();
    
    fetch(`/purchases/api/search-products-for-purchase?q=${encodeURIComponent(query)}`)
        .then(response => response.json())
        .then(products => {
            displayPurchaseProductSuggestions(products, rowIndex);
            hideLoading();
        })
        .catch(error => {
            console.error('Error searching products:', error);
            hideLoading();
        });
}

function displayPurchaseProductSuggestions(products, rowIndex) {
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
            <div class="small text-info">Cost: PKR ${product.cost_price.toFixed(2)} | Selling: PKR ${product.selling_price.toFixed(2)}</div>
        `;
        
        div.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            selectPurchaseProduct(product, rowIndex);
        });
        
        // Add keyboard support
        div.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                selectPurchaseProduct(product, rowIndex);
            }
        });
        
        container.appendChild(div);
    });
}

function selectPurchaseProduct(product, rowIndex) {
    const tbody = document.getElementById('products-tbody');
    const row = tbody.children[rowIndex];
    
    if (!row) return;
    
    const productSearch = row.querySelector('.product-search');
    const quantityInput = row.querySelector('.quantity-input');
    const costInput = row.querySelector('.cost-input');
    const removeBtn = row.querySelector('.remove-row');
    
    // Set product data
    productSearch.value = product.name;
    productSearch.dataset.productId = product.id;
    costInput.value = product.cost_price.toFixed(2);
    quantityInput.value = 1;
    
    // Enable inputs
    quantityInput.disabled = false;
    costInput.disabled = false;
    removeBtn.disabled = false;
    
    // Hide suggestions
    hidePurchaseProductSuggestions(rowIndex);
    
    // Calculate total
    calculatePurchaseRowTotal(rowIndex);
    calculatePurchaseGrandTotal();
    
    // Focus on quantity
    setTimeout(() => {
        quantityInput.focus();
        quantityInput.select();
    }, 100);
}

function hidePurchaseProductSuggestions(rowIndex) {
    const container = document.getElementById(`product-suggestions-${rowIndex}`);
    if (container) {
        container.classList.remove('show');
        container.innerHTML = '';
    }
}

function updatePurchaseProductSelection(items, selectedIndex) {
    items.forEach((item, index) => {
        if (index === selectedIndex) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

function calculatePurchaseRowTotal(rowIndex) {
    const tbody = document.getElementById('products-tbody');
    const row = tbody.children[rowIndex];
    
    if (!row) return;
    
    const quantityInput = row.querySelector('.quantity-input');
    const costInput = row.querySelector('.cost-input');
    const totalDisplay = row.querySelector('.total-display');
    
    const quantity = parseFloat(quantityInput.value) || 0;
    const cost = parseFloat(costInput.value) || 0;
    const total = quantity * cost;
    
    totalDisplay.textContent = total.toFixed(2);
}

function clearPurchaseRow(rowIndex) {
    const tbody = document.getElementById('products-tbody');
    const row = tbody.children[rowIndex];
    
    if (!row) return;
    
    const productSearch = row.querySelector('.product-search');
    const quantityInput = row.querySelector('.quantity-input');
    const costInput = row.querySelector('.cost-input');
    const totalDisplay = row.querySelector('.total-display');
    const removeBtn = row.querySelector('.remove-row');
    
    // Clear values
    productSearch.value = '';
    productSearch.dataset.productId = '';
    quantityInput.value = '';
    costInput.value = '';
    totalDisplay.textContent = '0.00';
    
    // Disable inputs
    quantityInput.disabled = true;
    costInput.disabled = true;
    removeBtn.disabled = true;
    
    // Recalculate totals
    calculatePurchaseGrandTotal();
}

// Supplier search functionality
function setupSupplierSearch() {
    const supplierSearch = document.getElementById('supplier-search');
    if (!supplierSearch) return;
    
    let searchTimeout;
    
    supplierSearch.addEventListener('input', function() {
        clearTimeout(searchTimeout);
        const query = this.value.trim();
        
        if (query.length < 2) {
            hideSupplierSuggestions();
            return;
        }
        
        searchTimeout = setTimeout(() => {
            searchSuppliers(query);
        }, 300);
    });
    
    // Keyboard navigation for supplier search
    supplierSearch.addEventListener('keydown', function(e) {
        const suggestions = document.getElementById('supplier-suggestions');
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
                updateSupplierSelection(items, selectedIndex);
                break;
                
            case 'ArrowUp':
                e.preventDefault();
                selectedIndex = Math.max(selectedIndex - 1, -1);
                updateSupplierSelection(items, selectedIndex);
                break;
                
            case 'Enter':
                e.preventDefault();
                if (selectedIndex >= 0 && items[selectedIndex]) {
                    items[selectedIndex].click();
                }
                break;
                
            case 'Escape':
                hideSupplierSuggestions();
                break;
        }
    });
}

function searchSuppliers(query) {
    fetch(`/purchases/api/search-suppliers?q=${encodeURIComponent(query)}`)
        .then(response => response.json())
        .then(suppliers => {
            displaySupplierSuggestions(suppliers);
        })
        .catch(error => {
            console.error('Error searching suppliers:', error);
        });
}

function displaySupplierSuggestions(suppliers) {
    const container = document.getElementById('supplier-suggestions');
    if (!container) return;
    
    container.innerHTML = '';
    container.classList.add('show');
    
    if (suppliers.length === 0) {
        container.innerHTML = '<div class="suggestion-item">No suppliers found</div>';
        return;
    }
    
    suppliers.forEach(supplier => {
        const div = document.createElement('div');
        div.className = 'suggestion-item';
        div.setAttribute('tabindex', '0');
        div.innerHTML = `
            <div class="fw-bold">${supplier.name}</div>
            <div class="small text-muted">${supplier.phone || 'No phone'}</div>
            <div class="small ${supplier.balance > 0 ? 'text-danger' : 'text-success'}">
                Balance: PKR ${supplier.balance.toFixed(2)}
            </div>
        `;
        
        div.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            selectSupplier(supplier);
        });
        
        div.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                selectSupplier(supplier);
            }
        });
        
        container.appendChild(div);
    });
}

function selectSupplier(supplier) {
    const supplierSearch = document.getElementById('supplier-search');
    const supplierId = document.getElementById('supplier-id');
    
    supplierSearch.value = supplier.name;
    supplierId.value = supplier.id;
    currentSupplier = supplier;
    
    hideSupplierSuggestions();
}

function hideSupplierSuggestions() {
    const container = document.getElementById('supplier-suggestions');
    if (container) {
        container.classList.remove('show');
        container.innerHTML = '';
    }
}

function updateSupplierSelection(items, selectedIndex) {
    items.forEach((item, index) => {
        if (index === selectedIndex) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

// Purchase calculations
function setupPurchaseCalculations() {
    const discountInput = document.getElementById('discount-amount');
    const taxInput = document.getElementById('tax-amount');
    const paidInput = document.getElementById('paid-amount');
    
    if (discountInput) {
        discountInput.addEventListener('input', function() {
            document.getElementById('discount-display').textContent = parseFloat(this.value || 0).toFixed(2);
            calculatePurchaseGrandTotal();
        });
    }
    
    if (taxInput) {
        taxInput.addEventListener('input', function() {
            document.getElementById('tax-display').textContent = parseFloat(this.value || 0).toFixed(2);
            calculatePurchaseGrandTotal();
        });
    }
    
    if (paidInput) {
        paidInput.addEventListener('input', function() {
            document.getElementById('paid-display').textContent = parseFloat(this.value || 0).toFixed(2);
        });
    }
}

function calculatePurchaseGrandTotal() {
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
function showSupplierModal() {
    const modal = new bootstrap.Modal(document.getElementById('supplierModal'));
    document.getElementById('supplier-form').reset();
    modal.show();
}

function saveNewSupplier() {
    const formData = {
        name: document.getElementById('new-supplier-name').value,
        phone: document.getElementById('new-supplier-phone').value,
        email: document.getElementById('new-supplier-email').value,
        address: document.getElementById('new-supplier-address').value
    };
    
    if (!formData.name.trim()) {
        showToast('Supplier name is required', 'error');
        return;
    }
    
    showLoading();
    
    fetch('/suppliers/api/save-supplier', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showToast('Supplier added successfully', 'success');
            bootstrap.Modal.getInstance(document.getElementById('supplierModal')).hide();
            
            // Select the new supplier
            const supplier = {
                id: data.supplier_id,
                name: formData.name,
                phone: formData.phone,
                balance: 0
            };
            selectSupplier(supplier);
        } else {
            showToast(data.error || 'Error adding supplier', 'error');
        }
        hideLoading();
    })
    .catch(error => {
        console.error('Error adding supplier:', error);
        showToast('Error adding supplier', 'error');
        hideLoading();
    });
}

// Save purchase
function savePurchase() {
    const purchaseData = collectPurchaseData();
    if (!validatePurchaseData(purchaseData)) return;
    
    showLoading();
    
    fetch('/purchases/api/save', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(purchaseData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showToast('Purchase saved successfully', 'success');
            
            // Show print button and store purchase ID
            const printBtn = document.getElementById('print-purchase-btn');
            if (printBtn) {
                printBtn.style.display = 'inline-block';
                window.lastPurchaseId = data.purchase_id;
            }
            
            setTimeout(() => clearPurchase(), 2000);
        } else {
            showToast(data.error || 'Error saving purchase', 'error');
        }
        hideLoading();
    })
    .catch(error => {
        console.error('Error saving purchase:', error);
        showToast('Error saving purchase', 'error');
        hideLoading();
    });
}

function collectPurchaseData() {
    const items = [];
    const rows = document.querySelectorAll('#products-tbody tr');
    
    rows.forEach((row, index) => {
        const productSearch = row.querySelector('.product-search');
        const quantityInput = row.querySelector('.quantity-input');
        const costInput = row.querySelector('.cost-input');
        
        const productId = productSearch.dataset.productId;
        const quantity = parseInt(quantityInput.value);
        const unitCost = parseFloat(costInput.value);
        
        if (productId && quantity && unitCost) {
            items.push({
                product_id: parseInt(productId),
                quantity: quantity,
                unit_cost: unitCost,
                total_cost: quantity * unitCost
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
        supplier_id: document.getElementById('supplier-id').value || null,
        items: items,
        subtotal: subtotal,
        discount_amount: discountAmount,
        tax_amount: taxAmount,
        total_amount: totalAmount,
        paid_amount: paidAmount,
        notes: document.getElementById('purchase-notes')?.value || ''
    };
}

function validatePurchaseData(data) {
    if (!data.items || data.items.length === 0) {
        showToast('Please add at least one product', 'error');
        return false;
    }
    
    if (data.total_amount <= 0) {
        showToast('Purchase total must be greater than 0', 'error');
        return false;
    }
    
    return true;
}

function clearPurchase() {
    if (confirm('Are you sure you want to clear all data?')) {
        // Clear all rows
        const rows = document.querySelectorAll('#products-tbody tr');
        rows.forEach((row, index) => {
            clearPurchaseRow(index);
        });
        
        // Clear supplier
        document.getElementById('supplier-search').value = '';
        document.getElementById('supplier-id').value = '';
        currentSupplier = null;
        
        // Clear totals
        document.getElementById('discount-amount').value = '';
        document.getElementById('tax-amount').value = '';
        document.getElementById('paid-amount').value = '';
        document.getElementById('purchase-notes').value = '';
        
        calculatePurchaseGrandTotal();
        
        showToast('Purchase cleared', 'info');
    }
}

// View existing purchases
function viewPurchase(purchaseId) {
    window.location.href = `/purchases/api/get-purchase/${purchaseId}`;
}

// Navigation functions
function newPurchase() {
    window.location.href = '/purchases/new';
}

// Keyboard shortcuts specific to purchases
function setupPurchaseKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        if (e.ctrlKey) {
            switch(e.key) {
                case 's':
                    e.preventDefault();
                    if (window.location.pathname.includes('/purchases')) {
                        savePurchase();
                    }
                    break;
                    
                case 'n':
                    e.preventDefault();
                    if (window.location.pathname.includes('/purchases') && !window.location.pathname.includes('/new')) {
                        newPurchase();
                    }
                    break;
            }
        }
        
        // F-key shortcuts
        switch(e.key) {
            case 'F10':
                e.preventDefault();
                showSupplierModal();
                break;
        }
    });
}

// Create empty rows for new purchase form
function createEmptyPurchaseRows() {
    const tbody = document.getElementById('products-tbody');
    if (tbody && tbody.children.length === 0) {
        setupPurchaseProductTable();
    }
}
