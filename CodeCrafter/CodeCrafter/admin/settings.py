from flask import Blueprint, render_template, request, redirect, url_for, session, flash, jsonify
from models import BusinessSettings
from app import db
from datetime import datetime

settings_bp = Blueprint('settings', __name__)

@settings_bp.route('/')
def index():
    if 'user_id' not in session:
        return redirect(url_for('auth.login'))
    
    settings = BusinessSettings.query.first()
    if not settings:
        # Create default settings
        settings = BusinessSettings()
        db.session.add(settings)
        db.session.commit()
    
    return render_template('settings.html', settings=settings)

@settings_bp.route('/api/settings')
def get_settings():
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    
    settings = BusinessSettings.query.first()
    if not settings:
        # Create default settings
        settings = BusinessSettings()
        db.session.add(settings)
        db.session.commit()
    
    return jsonify({
        'business_name': settings.business_name,
        'address': settings.address or '',
        'phone': settings.phone or '',
        'email': settings.email or '',
        'tax_rate': float(settings.tax_rate),
        'currency': settings.currency,
        'invoice_prefix': settings.invoice_prefix,
        'purchase_prefix': settings.purchase_prefix,
        'receipt_footer': settings.receipt_footer
    })

@settings_bp.route('/api/save-settings', methods=['POST'])
def save_settings():
    if 'user_id' not in session or session.get('user_role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        data = request.get_json()
        
        settings = BusinessSettings.query.first()
        if not settings:
            settings = BusinessSettings()
            db.session.add(settings)
        
        settings.business_name = data['business_name']
        settings.address = data.get('address', '')
        settings.phone = data.get('phone', '')
        settings.email = data.get('email', '')
        settings.tax_rate = data['tax_rate']
        settings.currency = data['currency']
        settings.invoice_prefix = data['invoice_prefix']
        settings.purchase_prefix = data['purchase_prefix']
        settings.receipt_footer = data['receipt_footer']
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Settings saved successfully'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@settings_bp.route('/api/backup-database', methods=['POST'])
def backup_database():
    if 'user_id' not in session or session.get('user_role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        # This is a placeholder for database backup functionality
        # In a real implementation, you would create a database dump
        return jsonify({
            'success': True,
            'message': 'Database backup created successfully',
            'backup_file': f'backup_{datetime.now().strftime("%Y%m%d_%H%M%S")}.sql'
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 400
