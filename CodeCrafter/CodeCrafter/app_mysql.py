import os
import logging
from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import DeclarativeBase
from werkzeug.middleware.proxy_fix import ProxyFix
from config import config

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

class Base(DeclarativeBase):
    pass

db = SQLAlchemy(model_class=Base)

def create_app(config_name=None):
    """Application factory pattern"""
    app = Flask(__name__)
    
    # Load configuration
    config_name = config_name or os.environ.get('FLASK_ENV', 'development')
    app.config.from_object(config[config_name])
    
    # Initialize extensions
    db.init_app(app)
    
    # Add proxy fix for production
    app.wsgi_app = ProxyFix(app.wsgi_app, x_proto=1, x_host=1)
    
    # Register blueprints
    from admin.routes import admin_bp
    from admin.auth import auth_bp
    from admin.sales import sales_bp
    from admin.purchases import purchases_bp
    from admin.inventory import inventory_bp
    from admin.customers import customers_bp
    from admin.suppliers import suppliers_bp
    from admin.accounts import accounts_bp
    from admin.reports import reports_bp
    from admin.users import users_bp
    from admin.settings import settings_bp
    
    app.register_blueprint(admin_bp, url_prefix='/')
    app.register_blueprint(auth_bp, url_prefix='/auth')
    app.register_blueprint(sales_bp, url_prefix='/sales')
    app.register_blueprint(purchases_bp, url_prefix='/purchases')
    app.register_blueprint(inventory_bp, url_prefix='/inventory')
    app.register_blueprint(customers_bp, url_prefix='/customers')
    app.register_blueprint(suppliers_bp, url_prefix='/suppliers')
    app.register_blueprint(accounts_bp, url_prefix='/accounts')
    app.register_blueprint(reports_bp, url_prefix='/reports')
    app.register_blueprint(users_bp, url_prefix='/users')
    app.register_blueprint(settings_bp, url_prefix='/settings')
    
    # Create database tables
    with app.app_context():
        try:
            # Import models to register them
            import models
            
            # Create all tables
            db.create_all()
            logger.info("Database tables created successfully")
            
            # Create default admin user if not exists
            from models import User
            from werkzeug.security import generate_password_hash
            
            admin_user = User.query.filter_by(username='admin').first()
            if not admin_user:
                admin_user = User(
                    username='admin',
                    email='admin@ahadautoz.com',
                    password_hash=generate_password_hash('admin123'),
                    role='admin'
                )
                db.session.add(admin_user)
                db.session.commit()
                logger.info("Default admin user created")
                
        except Exception as e:
            logger.error(f"Database initialization error: {e}")
    
    return app

# Create app instance
app = create_app()

if __name__ == '__main__':
    # For development
    app.run(host='0.0.0.0', port=5000, debug=True)