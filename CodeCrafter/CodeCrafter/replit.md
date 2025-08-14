# Overview

AHAD AUTOZ is a comprehensive Point of Sale (POS) and accounting system designed specifically for automotive parts and oil businesses. The application is built as a web-based system using Flask with support for both PostgreSQL and MySQL databases, featuring modules for sales management, purchase tracking, inventory control, customer/supplier management, accounting, and comprehensive reporting. The system is designed to handle the complete business workflow from inventory management to sales transactions, with built-in profit calculations and thermal receipt printing capabilities.

**Latest Update (August 2025)**: The system has been enhanced with desktop application support using Electron.js, allowing offline operation with MySQL database integration for standalone PC deployment.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Backend Architecture
- **Framework**: Flask (Python web framework) with modular blueprint structure
- **Database**: PostgreSQL with SQLAlchemy ORM for data persistence
- **Session Management**: Flask sessions for user authentication and state management
- **Security**: Werkzeug password hashing for user credentials

## Frontend Architecture
- **Templates**: Jinja2 templating engine with responsive HTML templates
- **Styling**: Bootstrap 5 for responsive UI components and layout
- **JavaScript**: Vanilla JavaScript organized into module-specific files (sales.js, inventory.js, purchases.js, reports.js)
- **Icons**: Font Awesome for consistent iconography

## Database Design
- **Multi-Database Support**: Compatible with both PostgreSQL (cloud) and MySQL (desktop)
- **User Management**: Role-based access control (admin/cashier roles)
- **Business Entities**: Separate models for customers, suppliers, products, and categories
- **Transaction Tracking**: Sale and purchase models with line items for detailed transaction records
- **Inventory Management**: Stock movement tracking with FIFO system implementation with stock validation
- **Accounting**: Account transaction model for cash flow management

## Modular Structure
The application is organized into functional blueprints:
- **Admin**: Dashboard and main routing
- **Auth**: User authentication and session management
- **Sales**: Sales transaction processing and invoice generation
- **Purchases**: Purchase order management and supplier transactions
- **Inventory**: Product and stock management with low-stock alerts
- **Customers/Suppliers**: Contact management with balance tracking
- **Accounts**: Financial transaction and daybook management
- **Reports**: Business analytics and reporting
- **Users**: User management (admin-only)
- **Settings**: Business configuration and preferences

## Key Features
- **Invoice Generation**: Automatic invoice numbering with thermal receipt printing for both sales and purchases
- **Real-time Search**: Product, customer, and supplier search with autocomplete suggestions and proper positioning
- **Stock Management**: Automatic stock updates with FIFO costing and stock validation (prevents overselling)
- **Multi-role Support**: Admin and cashier user roles with appropriate permissions
- **Responsive Design**: Mobile-friendly interface with keyboard shortcuts
- **Data Validation**: Client-side and server-side validation for data integrity
- **Desktop Application**: Electron.js wrapper for offline operation with native menus and shortcuts
- **Database Flexibility**: Support for both cloud (PostgreSQL) and local (MySQL) databases

# External Dependencies

## Core Framework Dependencies
- **Flask**: Web application framework
- **Flask-SQLAlchemy**: Database ORM and management
- **Werkzeug**: WSGI utilities and security functions
- **PostgreSQL**: Primary database system

## Frontend Libraries
- **Bootstrap 5**: CSS framework for responsive design
- **Font Awesome**: Icon library for UI elements
- **Vanilla JavaScript**: Client-side functionality without additional frameworks

## Database Configuration
- **Connection Pooling**: Configured with pool recycling and pre-ping for connection reliability
- **Environment Variables**: Database URL and session secrets configurable via environment
- **Proxy Support**: ProxyFix middleware for deployment behind reverse proxies

## Desktop Application Features
- **Offline Operation**: Complete functionality without internet connection
- **Native Integration**: Electron.js wrapper with native menus and keyboard shortcuts
- **Auto-Server Management**: Automatically starts and manages Flask server
- **Cross-Platform**: Windows, macOS, and Linux support
- **Professional Packaging**: Installer creation with electron-builder
- **MySQL Integration**: Full support for local MySQL databases
- **Security**: Proper isolation and security controls for desktop environment

## Recent Enhancements (August 2025)
- **Search Functionality**: Fixed positioning and selection issues for customer, supplier, and product search
- **Stock Validation**: Implemented real-time stock checking to prevent overselling
- **Calculation Fixes**: Resolved first-row calculation and delete button issues in sales/purchase tables
- **Receipt Printing**: Added purchase receipt template with thermal printer support
- **Desktop Conversion**: Complete Electron.js integration with MySQL support
- **Installation Scripts**: Automated dependency installation for Windows and Linux