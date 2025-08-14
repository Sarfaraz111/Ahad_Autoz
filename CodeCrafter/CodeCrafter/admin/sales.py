from flask import Blueprint, render_template, request, redirect, url_for, session, flash, jsonify
from models import Sale, SaleItem, Product, Customer, StockMovement, AccountTransaction
from app import db
from datetime import datetime, timezone
from sqlalchemy import or_

sales_bp = Blueprint('sales', __name__)

@sales_bp.route('/')
def index():
    if 'user_id' not in session:
        return redirect(url_for('auth.login'))
    
    # Get recent sales
    sales = Sale.query.order_by(Sale.sale_date.desc()).limit(50).all()
    return render_template('sales.html', sales=sales)

@sales_bp.route('/new')
def new_sale():
    if 'user_id' not in session:
        return redirect(url_for('auth.login'))
    
    # Generate new invoice number
    last_sale = Sale.query.order_by(Sale.id.desc()).first()
    if last_sale:
        last_number = int(last_sale.invoice_number.replace('INV', ''))
        invoice_number = f'INV{last_number + 1:06d}'
    else:
        invoice_number = 'INV000001'
    
    return render_template('sales.html', invoice_number=invoice_number, new_sale=True)

@sales_bp.route('/api/search-products')
def search_products():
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
        Product.is_active == True,
        Product.stock_quantity > 0
    ).limit(10).all()
    
    results = []
    for product in products:
        results.append({
            'id': product.id,
            'name': product.name,
            'sku': product.sku,
            'price': float(product.selling_price),
            'stock': product.stock_quantity,
            'unit': product.unit
        })
    
    return jsonify(results)

@sales_bp.route('/api/search-customers')
def search_customers():
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    query = request.args.get('q', '')
    if len(query) < 2:
        return jsonify([])
    
    customers = Customer.query.filter(
        or_(
            Customer.name.ilike(f'%{query}%'),
            Customer.phone.ilike(f'%{query}%')
        )
    ).limit(10).all()
    
    results = []
    for customer in customers:
        results.append({
            'id': customer.id,
            'name': customer.name,
            'phone': customer.phone,
            'balance': float(customer.balance)
        })
    
    return jsonify(results)

@sales_bp.route('/api/save', methods=['POST'])
def save_sale():
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        data = request.get_json()
        
        # Create sale record
        sale = Sale(
            invoice_number=data['invoice_number'],
            customer_id=data.get('customer_id'),
            user_id=session['user_id'],
            subtotal=data['subtotal'],
            discount_amount=data['discount_amount'],
            tax_amount=data['tax_amount'],
            total_amount=data['total_amount'],
            paid_amount=data['paid_amount'],
            payment_status='paid' if data['paid_amount'] >= data['total_amount'] else 'partial' if data['paid_amount'] > 0 else 'pending',
            notes=data.get('notes', '')
        )
        
        db.session.add(sale)
        db.session.flush()  # Get the sale ID
        
        # Create sale items and update stock
        for item in data['items']:
            sale_item = SaleItem(
                sale_id=sale.id,
                product_id=item['product_id'],
                quantity=item['quantity'],
                unit_price=item['unit_price'],
                total_price=item['total_price']
            )
            db.session.add(sale_item)
            
            # Create stock movement record
            stock_movement = StockMovement(
                product_id=item['product_id'],
                movement_type='out',
                quantity=item['quantity'],
                reference_type='sale',
                reference_id=sale.id,
                user_id=session['user_id'],
                notes=f"Sale - Invoice: {sale.invoice_number}"
            )
            db.session.add(stock_movement)
        
        # Create account transaction for cash in
        if data['paid_amount'] > 0:
            transaction = AccountTransaction(
                transaction_type='cash_in',
                amount=data['paid_amount'],
                description=f"Sale payment - Invoice: {sale.invoice_number}",
                reference_type='sale',
                reference_id=sale.id,
                user_id=session['user_id']
            )
            db.session.add(transaction)
        
        # Update customer balance if not fully paid
        if data.get('customer_id') and data['paid_amount'] < data['total_amount']:
            customer = Customer.query.get(data['customer_id'])
            if customer:
                customer.balance += (data['total_amount'] - data['paid_amount'])
        
        db.session.commit()
        
        return jsonify({
            'success': True, 
            'sale_id': sale.id,
            'invoice_number': sale.invoice_number,
            'message': 'Sale saved successfully'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@sales_bp.route('/receipt/<int:sale_id>')
def print_receipt(sale_id):
    if 'user_id' not in session:
        return redirect(url_for('auth.login'))
    
    sale = Sale.query.get_or_404(sale_id)
    return render_template('receipt.html', sale=sale)

@sales_bp.route('/api/get-sale/<int:sale_id>')
def get_sale(sale_id):
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    sale = Sale.query.get_or_404(sale_id)
    
    items = []
    for item in sale.sale_items:
        items.append({
            'product_id': item.product_id,
            'product_name': item.product.name,
            'quantity': item.quantity,
            'unit_price': float(item.unit_price),
            'total_price': float(item.total_price)
        })
    
    return jsonify({
        'id': sale.id,
        'invoice_number': sale.invoice_number,
        'customer_id': sale.customer_id,
        'customer_name': sale.customer.name if sale.customer else '',
        'subtotal': float(sale.subtotal),
        'discount_amount': float(sale.discount_amount),
        'tax_amount': float(sale.tax_amount),
        'total_amount': float(sale.total_amount),
        'paid_amount': float(sale.paid_amount),
        'payment_status': sale.payment_status,
        'sale_date': sale.sale_date.isoformat(),
        'notes': sale.notes or '',
        'items': items
    })
