from flask import Blueprint, render_template, request, redirect, url_for, session, flash, jsonify
from models import Purchase, PurchaseItem, Product, Supplier, StockMovement, AccountTransaction
from app import db
from datetime import datetime, timezone
from sqlalchemy import or_

purchases_bp = Blueprint('purchases', __name__)

@purchases_bp.route('/')
def index():
    if 'user_id' not in session:
        return redirect(url_for('auth.login'))
    
    # Get recent purchases
    purchases = Purchase.query.order_by(Purchase.purchase_date.desc()).limit(50).all()
    return render_template('purchases.html', purchases=purchases)

@purchases_bp.route('/new')
def new_purchase():
    if 'user_id' not in session:
        return redirect(url_for('auth.login'))
    
    # Generate new purchase number
    last_purchase = Purchase.query.order_by(Purchase.id.desc()).first()
    if last_purchase:
        last_number = int(last_purchase.invoice_number.replace('PUR', ''))
        invoice_number = f'PUR{last_number + 1:06d}'
    else:
        invoice_number = 'PUR000001'
    
    return render_template('purchases.html', invoice_number=invoice_number, new_purchase=True)

@purchases_bp.route('/api/search-suppliers')
def search_suppliers():
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    query = request.args.get('q', '')
    if len(query) < 2:
        return jsonify([])
    
    suppliers = Supplier.query.filter(
        or_(
            Supplier.name.ilike(f'%{query}%'),
            Supplier.phone.ilike(f'%{query}%')
        )
    ).limit(10).all()
    
    results = []
    for supplier in suppliers:
        results.append({
            'id': supplier.id,
            'name': supplier.name,
            'phone': supplier.phone,
            'balance': float(supplier.balance)
        })
    
    return jsonify(results)

@purchases_bp.route('/api/search-products-for-purchase')
def search_products_for_purchase():
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    query = request.args.get('q', '')
    if len(query) < 2:
        return jsonify([])
    
    products = Product.query.filter(
        or_(
            Product.name.ilike(f'%{query}%'),
            Product.sku.ilike(f'%{query}%')
        ),
        Product.is_active == True
    ).limit(10).all()
    
    results = []
    for product in products:
        results.append({
            'id': product.id,
            'name': product.name,
            'sku': product.sku,
            'cost_price': float(product.cost_price),
            'selling_price': float(product.selling_price),
            'current_stock': product.stock_quantity,
            'unit': product.unit
        })
    
    return jsonify(results)

@purchases_bp.route('/api/save', methods=['POST'])
def save_purchase():
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        data = request.get_json()
        
        # Create purchase record
        purchase = Purchase(
            invoice_number=data['invoice_number'],
            supplier_id=data.get('supplier_id'),
            user_id=session['user_id'],
            subtotal=data['subtotal'],
            discount_amount=data['discount_amount'],
            tax_amount=data['tax_amount'],
            total_amount=data['total_amount'],
            paid_amount=data['paid_amount'],
            payment_status='paid' if data['paid_amount'] >= data['total_amount'] else 'partial' if data['paid_amount'] > 0 else 'pending',
            notes=data.get('notes', '')
        )
        
        db.session.add(purchase)
        db.session.flush()  # Get the purchase ID
        
        # Create purchase items and update stock
        for item in data['items']:
            purchase_item = PurchaseItem(
                purchase_id=purchase.id,
                product_id=item['product_id'],
                quantity=item['quantity'],
                unit_cost=item['unit_cost'],
                total_cost=item['total_cost']
            )
            db.session.add(purchase_item)
            
            # Update product cost price (FIFO system consideration)
            product = Product.query.get(item['product_id'])
            if product:
                # Calculate weighted average cost
                current_value = float(product.cost_price) * product.stock_quantity
                new_value = float(item['unit_cost']) * item['quantity']
                total_quantity = product.stock_quantity + item['quantity']
                
                if total_quantity > 0:
                    product.cost_price = (current_value + new_value) / total_quantity
            
            # Create stock movement record
            stock_movement = StockMovement(
                product_id=item['product_id'],
                movement_type='in',
                quantity=item['quantity'],
                reference_type='purchase',
                reference_id=purchase.id,
                user_id=session['user_id'],
                notes=f"Purchase - Invoice: {purchase.invoice_number}"
            )
            db.session.add(stock_movement)
        
        # Create account transaction for cash out
        if data['paid_amount'] > 0:
            transaction = AccountTransaction(
                transaction_type='cash_out',
                amount=data['paid_amount'],
                description=f"Purchase payment - Invoice: {purchase.invoice_number}",
                reference_type='purchase',
                reference_id=purchase.id,
                user_id=session['user_id']
            )
            db.session.add(transaction)
        
        # Update supplier balance if not fully paid
        if data.get('supplier_id') and data['paid_amount'] < data['total_amount']:
            supplier = Supplier.query.get(data['supplier_id'])
            if supplier:
                supplier.balance += (data['total_amount'] - data['paid_amount'])
        
        db.session.commit()
        
        return jsonify({
            'success': True, 
            'purchase_id': purchase.id,
            'invoice_number': purchase.invoice_number,
            'message': 'Purchase saved successfully'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@purchases_bp.route('/api/get-purchase/<int:purchase_id>')
def get_purchase(purchase_id):
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    purchase = Purchase.query.get_or_404(purchase_id)
    
    items = []
    for item in purchase.purchase_items:
        items.append({
            'product_id': item.product_id,
            'product_name': item.product.name,
            'quantity': item.quantity,
            'unit_cost': float(item.unit_cost),
            'total_cost': float(item.total_cost)
        })
    
    return jsonify({
        'id': purchase.id,
        'invoice_number': purchase.invoice_number,
        'supplier_id': purchase.supplier_id,
        'supplier_name': purchase.supplier.name if purchase.supplier else '',
        'subtotal': float(purchase.subtotal),
        'discount_amount': float(purchase.discount_amount),
        'tax_amount': float(purchase.tax_amount),
        'total_amount': float(purchase.total_amount),
        'paid_amount': float(purchase.paid_amount),
        'payment_status': purchase.payment_status,
        'purchase_date': purchase.purchase_date.isoformat(),
        'notes': purchase.notes or '',
        'items': items
    })

@purchases_bp.route('/receipt/<int:purchase_id>')
def purchase_receipt(purchase_id):
    if 'user_id' not in session:
        return redirect(url_for('auth.login'))
    
    purchase = Purchase.query.get_or_404(purchase_id)
    return render_template('purchase_receipt.html', purchase=purchase)
