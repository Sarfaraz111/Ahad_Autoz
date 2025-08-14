from flask import Blueprint, render_template, request, redirect, url_for, session, flash, jsonify
from models import Product, Category, StockMovement
from app import db
from datetime import datetime, timezone

inventory_bp = Blueprint('inventory', __name__)

@inventory_bp.route('/')
def index():
    if 'user_id' not in session:
        return redirect(url_for('auth.login'))
    
    products = Product.query.filter_by(is_active=True).all()
    categories = Category.query.all()
    return render_template('inventory.html', products=products, categories=categories)

@inventory_bp.route('/api/products')
def get_products():
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    page = request.args.get('page', 1, type=int)
    per_page = 25
    search = request.args.get('search', '')
    category_id = request.args.get('category_id', type=int)
    
    query = Product.query.filter_by(is_active=True)
    
    if search:
        query = query.filter(Product.name.ilike(f'%{search}%'))
    
    if category_id:
        query = query.filter_by(category_id=category_id)
    
    products = query.paginate(page=page, per_page=per_page, error_out=False)
    
    results = []
    for product in products.items:
        results.append({
            'id': product.id,
            'name': product.name,
            'sku': product.sku,
            'category': product.category.name if product.category else '',
            'cost_price': float(product.cost_price),
            'selling_price': float(product.selling_price),
            'stock_quantity': product.stock_quantity,
            'min_stock_level': product.min_stock_level,
            'unit': product.unit,
            'low_stock': product.stock_quantity <= product.min_stock_level
        })
    
    return jsonify({
        'products': results,
        'total': products.total,
        'pages': products.pages,
        'current_page': page
    })

@inventory_bp.route('/api/product/<int:product_id>')
def get_product(product_id):
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    product = Product.query.get_or_404(product_id)
    return jsonify({
        'id': product.id,
        'name': product.name,
        'sku': product.sku,
        'category_id': product.category_id,
        'cost_price': float(product.cost_price),
        'selling_price': float(product.selling_price),
        'stock_quantity': product.stock_quantity,
        'min_stock_level': product.min_stock_level,
        'unit': product.unit,
        'description': product.description,
        'is_active': product.is_active
    })

@inventory_bp.route('/api/save-product', methods=['POST'])
def save_product():
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        data = request.get_json()
        
        if data.get('id'):
            # Update existing product
            product = Product.query.get(data['id'])
            if not product:
                return jsonify({'error': 'Product not found'}), 404
        else:
            # Create new product
            product = Product()
            db.session.add(product)
        
        product.name = data['name']
        product.sku = data['sku']
        product.category_id = data.get('category_id')
        product.cost_price = data['cost_price']
        product.selling_price = data['selling_price']
        product.min_stock_level = data['min_stock_level']
        product.unit = data['unit']
        product.description = data.get('description', '')
        product.is_active = data.get('is_active', True)
        
        # Only update stock if it's a new product or manual adjustment
        if not data.get('id'):
            product.stock_quantity = data.get('stock_quantity', 0)
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'product_id': product.id,
            'message': 'Product saved successfully'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@inventory_bp.route('/api/adjust-stock', methods=['POST'])
def adjust_stock():
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        data = request.get_json()
        product = Product.query.get_or_404(data['product_id'])
        
        adjustment_quantity = data['adjustment_quantity']
        notes = data.get('notes', '')
        
        # Update product stock
        product.stock_quantity += adjustment_quantity
        
        # Create stock movement record
        stock_movement = StockMovement(
            product_id=product.id,
            movement_type='adjustment',
            quantity=abs(adjustment_quantity),
            reference_type='adjustment',
            notes=notes,
            user_id=session['user_id']
        )
        db.session.add(stock_movement)
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'new_stock': product.stock_quantity,
            'message': 'Stock adjusted successfully'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@inventory_bp.route('/api/stock-movements/<int:product_id>')
def get_stock_movements(product_id):
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    movements = StockMovement.query.filter_by(product_id=product_id).order_by(
        StockMovement.created_at.desc()
    ).limit(50).all()
    
    results = []
    for movement in movements:
        results.append({
            'id': movement.id,
            'movement_type': movement.movement_type,
            'quantity': movement.quantity,
            'reference_type': movement.reference_type,
            'reference_id': movement.reference_id,
            'notes': movement.notes,
            'created_at': movement.created_at.isoformat(),
            'user': movement.user.username
        })
    
    return jsonify(results)

@inventory_bp.route('/api/low-stock-alerts')
def low_stock_alerts():
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    products = Product.query.filter(
        Product.stock_quantity <= Product.min_stock_level,
        Product.is_active == True
    ).all()
    
    alerts = []
    for product in products:
        alerts.append({
            'id': product.id,
            'name': product.name,
            'sku': product.sku,
            'current_stock': product.stock_quantity,
            'min_stock_level': product.min_stock_level,
            'unit': product.unit
        })
    
    return jsonify(alerts)

@inventory_bp.route('/api/categories')
def get_categories():
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    categories = Category.query.all()
    results = []
    for category in categories:
        results.append({
            'id': category.id,
            'name': category.name,
            'description': category.description
        })
    
    return jsonify(results)

@inventory_bp.route('/api/save-category', methods=['POST'])
def save_category():
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        data = request.get_json()
        
        if data.get('id'):
            category = Category.query.get(data['id'])
            if not category:
                return jsonify({'error': 'Category not found'}), 404
        else:
            category = Category()
            db.session.add(category)
        
        category.name = data['name']
        category.description = data.get('description', '')
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'category_id': category.id,
            'message': 'Category saved successfully'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400
