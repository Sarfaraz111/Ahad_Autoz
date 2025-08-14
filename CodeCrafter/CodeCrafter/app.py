import os
import logging
from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import DeclarativeBase
from werkzeug.middleware.proxy_fix import ProxyFix

# Configure logging
logging.basicConfig(level=logging.DEBUG)

class Base(DeclarativeBase):
    pass

db = SQLAlchemy(model_class=Base)

# Create the app
app = Flask(__name__)
app.secret_key = os.environ.get("SESSION_SECRET", "ahad-autoz-secret-key-2024")
app.wsgi_app = ProxyFix(app.wsgi_app, x_proto=1, x_host=1)

# Configure the database
app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get("DATABASE_URL", "postgresql://postgres:Faraz*786*@localhost:5432/ahad_autoz")
app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {
    "pool_recycle": 300,
    "pool_pre_ping": True,
}

# Initialize the app with the extension
db.init_app(app)

# Import models first (outside app context to avoid circular imports)
import models

# Register blueprints (also outside app context to avoid circular imports)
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

app.register_blueprint(admin_bp)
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

# Initialize database and create tables
with app.app_context():
    db.create_all()
    
    # Create default data after tables are created
    from admin.auth import create_default_admin
    create_default_admin()
    
    # Create default business settings
    from models import BusinessSettings
    if not BusinessSettings.query.first():
        settings = BusinessSettings()
        db.session.add(settings)
        db.session.commit()
        print("Default business settings created")

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
