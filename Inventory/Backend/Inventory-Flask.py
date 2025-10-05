from flask import Flask, render_template, request, jsonify, redirect, url_for, flash, abort
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from sqlalchemy import func, select, case, literal_column
from sqlalchemy.exc import IntegrityError
from datetime import datetime
import os

app = Flask(__name__)
app.config['SECRET_KEY'] = 'your-secret-key-here'

# Database configuration (MySQL)
# Format: mysql+pymysql://<user>:<password>@<host>/<database>
app.config['SQLALCHEMY_DATABASE_URI'] = 'mysql+pymysql://root:aaaa@127.0.0.1/inventory_management'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)
CORS(app)  # allow frontend (React/JS) to call backend APIs

# Serve your HTML file at the root URL
# Assuming your HTML file is named 'index.html' and is in the 'templates' directory
@app.route('/')
def serve_index():
    # Serve your main dashboard/report page
    return render_template('index.html') 

# ----------------- Models -----------------
class Product(db.Model):
    __tablename__ = 'products'
    product_id = db.Column(db.String(50), primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'product_id': self.product_id,
            'name': self.name,
            'description': self.description,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }

class Location(db.Model):
    __tablename__ = 'locations'
    location_id = db.Column(db.String(50), primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    address = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'location_id': self.location_id,
            'name': self.name,
            'address': self.address,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }

class ProductMovement(db.Model):
    __tablename__ = 'product_movements'
    movement_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    timestamp = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    product_id = db.Column(db.String(50), db.ForeignKey('products.product_id', ondelete='CASCADE'), nullable=False)
    from_location = db.Column(db.String(50), db.ForeignKey('locations.location_id', ondelete='RESTRICT'), nullable=True)
    to_location = db.Column(db.String(50), db.ForeignKey('locations.location_id', ondelete='RESTRICT'), nullable=True)
    quantity = db.Column(db.Integer, nullable=False)
    notes = db.Column(db.Text)
    created_by = db.Column(db.String(100))

    product = db.relationship('Product', foreign_keys=[product_id], backref='movements')
    location_from = db.relationship('Location', foreign_keys=[from_location], backref='movements_from')
    location_to = db.relationship('Location', foreign_keys=[to_location], backref='movements_to')

    def to_dict(self):
        return {
            'movement_id': self.movement_id,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None,
            'product_id': self.product_id,
            'from_location': self.from_location,
            'to_location': self.to_location,
            'quantity': self.quantity,
            'notes': self.notes,
            'created_by': self.created_by,
            'movement_type': self.get_movement_type()
        }

    def get_movement_type(self):
        if self.from_location is None and self.to_location is not None:
            return 'INBOUND'
        elif self.from_location is not None and self.to_location is None:
            return 'OUTBOUND'
        return 'TRANSFER'

# ----------------- API Routes (Existing for Products/Locations/Movements) -----------------
@app.route('/api/products', methods=['GET', 'POST'])
def api_products():
    # ... (existing code for products) ...
    if request.method == 'GET':
        products = Product.query.all()
        return jsonify([p.to_dict() for p in products])
    elif request.method == 'POST':
        data = request.json
        if not data.get('product_id') or not data.get('name'):
            abort(400, description="Product ID and Name are required.")
        
        if Product.query.get(data['product_id']):
            abort(409, description="Product ID already exists. Please use a unique ID.")
        
        product = Product(
            product_id=data['product_id'],
            name=data['name'],
            description=data.get('description', '')
        )
        try:
            db.session.add(product)
            db.session.commit()
            return jsonify(product.to_dict()), 201
        except IntegrityError:
            db.session.rollback()
            abort(409, description="Product ID already exists or a database constraint was violated.")
        except Exception as e:
            db.session.rollback()
            abort(500, description=f"An unexpected error occurred: {str(e)}")

@app.route('/api/products/<product_id>', methods=['PUT', 'DELETE'])
def api_single_product(product_id):
    # ... (existing code for single product) ...
    product = Product.query.get_or_404(product_id, description=f"Product with ID {product_id} not found.")
    
    if request.method == 'PUT':
        data = request.json
        if not data.get('name'):
            abort(400, description="Product name cannot be empty.")
        
        product.name = data.get('name', product.name)
        product.description = data.get('description', product.description)
        db.session.commit()
        return jsonify(product.to_dict())
    
    elif request.method == 'DELETE':
        try:
            db.session.delete(product)
            db.session.commit()
            return jsonify({"message": f"Product {product_id} and its movements deleted successfully"}), 200
        except Exception as e:
            db.session.rollback()
            abort(500, description=f"An unexpected error occurred during deletion: {str(e)}")

@app.route('/api/locations', methods=['GET', 'POST'])
def api_locations():
    # ... (existing code for locations) ...
    if request.method == 'GET':
        locations = Location.query.all()
        return jsonify([loc.to_dict() for loc in locations])
    elif request.method == 'POST':
        data = request.json
        if not data.get('location_id') or not data.get('name'):
            abort(400, description="Location ID and Name are required.")
        if Location.query.get(data['location_id']):
            abort(409, description="Location ID already exists. Please use a unique ID.")
        location = Location(
            location_id=data['location_id'],
            name=data['name'],
            address=data.get('address', '')
        )
        try:
            db.session.add(location)
            db.session.commit()
            return jsonify(location.to_dict()), 201
        except IntegrityError:
            db.session.rollback()
            abort(409, description="Location ID already exists or a database constraint was violated.")
        except Exception as e:
            db.session.rollback()
            abort(500, description=f"An unexpected error occurred: {str(e)}")


@app.route('/api/locations/<location_id>', methods=['PUT', 'DELETE'])
def api_single_location(location_id):
    # ... (existing code for single location) ...
    location = Location.query.get_or_404(location_id, description=f"Location with ID {location_id} not found.")
    
    if request.method == 'PUT':
        data = request.json
        if not data.get('name'):
            abort(400, description="Location name cannot be empty.")
        
        location.name = data.get('name', location.name)
        location.address = data.get('address', location.address)
        try:
            db.session.commit()
            return jsonify(location.to_dict())
        except Exception as e:
            db.session.rollback()
            abort(500, description=f"Error updating location: {str(e)}")
            
    elif request.method == 'DELETE':
        movement_count = ProductMovement.query.filter(
            (ProductMovement.from_location == location_id) | 
            (ProductMovement.to_location == location_id)
        ).count()
        if movement_count > 0:
            abort(409, description=f"Cannot delete location '{location.name}'. It is linked to {movement_count} product movements. Please remove movements first.")
        try:
            db.session.delete(location)
            db.session.commit()
            return jsonify({"message": f"Location {location_id} deleted successfully"}), 200
        except Exception as e:
            db.session.rollback()
            abort(500, description=f"An unexpected error occurred during deletion: {str(e)}")

@app.route('/api/movements', methods=['GET', 'POST'])
def api_movements():
    # ... (existing code for movements) ...
    if request.method == 'GET':
        movements = ProductMovement.query.order_by(ProductMovement.timestamp.desc()).all()
        return jsonify([m.to_dict() for m in movements])
        
    elif request.method == 'POST':
        data = request.json
        product_id = data.get('product_id')
        from_loc = data.get('from_location')
        to_loc = data.get('to_location')
        quantity = data.get('quantity')

        if from_loc == "": from_loc = None
        if to_loc == "": to_loc = None

        if not product_id or not quantity or (from_loc is None and to_loc is None):
            abort(400, description="Product ID, Quantity, and at least one location (From or To) are required.")
        
        if not Product.query.get(product_id):
            abort(404, description=f"Product with ID {product_id} not found.")
        if from_loc and not Location.query.get(from_loc):
            abort(404, description=f"From Location with ID {from_loc} not found.")
        if to_loc and not Location.query.get(to_loc):
            abort(404, description=f"To Location with ID {to_loc} not found.")

        try:
            quantity = int(quantity)
            if quantity <= 0:
                abort(400, description="Quantity must be a positive integer.")
        except ValueError:
            abort(400, description="Quantity must be a valid integer.")

        movement = ProductMovement(
            product_id=product_id,
            from_location=from_loc,
            to_location=to_loc,
            quantity=quantity,
            notes=data.get('notes'),
            created_by=data.get('created_by', 'System')
        )
        try:
            db.session.add(movement)
            db.session.commit()
            return jsonify(movement.to_dict()), 201
        except Exception as e:
            db.session.rollback()
            abort(500, description=f"An unexpected error occurred: {str(e)}")

# ----------------- REPORTS API (Corrected) -----------------
@app.route('/api/reports', methods=['GET'])
def get_reports():
    try:
        # Build the query using SQLAlchemy
        sub_inbound = db.session.query(
            ProductMovement.product_id,
            ProductMovement.to_location.label("location_id"),
            func.coalesce(func.sum(ProductMovement.quantity), 0).label("inbound_qty")
        ).group_by(ProductMovement.product_id, ProductMovement.to_location).subquery()

        sub_outbound = db.session.query(
            ProductMovement.product_id,
            ProductMovement.from_location.label("location_id"),
            func.coalesce(func.sum(ProductMovement.quantity), 0).label("outbound_qty")
        ).group_by(ProductMovement.product_id, ProductMovement.from_location).subquery()

        # Join products × locations
        query = (
            db.session.query(
                Product.product_id,
                Product.name.label("product_name"),
                Location.location_id,
                Location.name.label("location_name"),
                (func.coalesce(sub_inbound.c.inbound_qty, 0) - func.coalesce(sub_outbound.c.outbound_qty, 0)).label("current_quantity")
            )
            .select_from(Product)
            .join(Location, literal_column("1=1"))   # CROSS JOIN
            .outerjoin(sub_inbound, (sub_inbound.c.product_id == Product.product_id) & (sub_inbound.c.location_id == Location.location_id))
            .outerjoin(sub_outbound, (sub_outbound.c.product_id == Product.product_id) & (sub_outbound.c.location_id == Location.location_id))
        )

        results = query.all()

        reports = []
        for row in results:
            reports.append({
                "product_id": row.product_id,
                "product_name": row.product_name,
                "location_id": row.location_id,
                "location_name": row.location_name,
                "current_quantity": int(row.current_quantity or 0)
            })

        return jsonify(reports)

    except Exception as e:
        print("ERROR in /api/reports:", str(e))
        return jsonify({"error": str(e)}), 500

# ----------------- Aggregation & Dashboard Routes (Existing) -----------------

@app.route('/api/stats', methods=['GET'])
def api_total_stats():
    # ... (existing code for stats) ...
    """Calculates summary statistics for the dashboard."""
    
    total_products = Product.query.count()
    total_locations = Location.query.count()
    total_movements = ProductMovement.query.count()

    # Calculate Total Stock (net movements)
    inbound_stock = db.session.query(func.sum(ProductMovement.quantity)).filter(
        ProductMovement.to_location.isnot(None)
    ).scalar() or 0
    
    outbound_stock = db.session.query(func.sum(ProductMovement.quantity)).filter(
        ProductMovement.from_location.isnot(None)
    ).scalar() or 0
    
    total_stock = inbound_stock - outbound_stock

    return jsonify({
        'totalProducts': total_products,
        'totalLocations': total_locations,
        'totalMovements': total_movements,
        'totalStock': total_stock
    })


# ----------------- Init DB (Existing) -----------------
def create_tables():
    """Creates database tables and populates with sample data if empty."""
    with app.app_context():
        db.create_all()
        
        print("Ensuring sample data...")

        # Products
        if Product.query.count() == 0:
            sample_products = [
                Product(product_id='LPT-001', name='Laptop Computer', description='High-performance business laptop'),
                Product(product_id='MOU-001', name='Wireless Mouse', description='Ergonomic wireless optical mouse'),
                Product(product_id='OFC-001', name='Office Chair', description='Adjustable ergonomic office chair'),
                Product(product_id='MON-001', name='Monitor 24"', description='Full HD 1080p display'),
            ]
            db.session.bulk_save_objects(sample_products)
            db.session.commit()
            print("Added sample products.")

        # Locations
        if Location.query.count() == 0:
            sample_locations = [
                Location(location_id='WH-MAIN', name='Main Warehouse', address='123 Industrial Rd, Suite A'),
                Location(location_id='RET-STR', name='Retail Store', address='789 Downtown Plaza'),
                Location(location_id='STOR-A', name='Storage Room A', address='Main Warehouse, Section A'),
            ]
            db.session.bulk_save_objects(sample_locations)
            db.session.commit()
            print("Added sample locations.")

        # Movements (only if tables are populated and movements are empty)
        if ProductMovement.query.count() == 0 and Product.query.count() > 0 and Location.query.count() > 0:
            
            laptop = Product.query.filter_by(product_id='LPT-001').first()
            mouse = Product.query.filter_by(product_id='MOU-001').first()
            chair = Product.query.filter_by(product_id='OFC-001').first()
            monitor = Product.query.filter_by(product_id='MON-001').first()

            main_wh = Location.query.filter_by(location_id='WH-MAIN').first()
            retail_str = Location.query.filter_by(location_id='RET-STR').first()
            storage_a = Location.query.filter_by(location_id='STOR-A').first()
            
            if all([laptop, mouse, chair, monitor, main_wh, retail_str, storage_a]):
                sample_movements = [
                    # Initial stock (Inbound)
                    ProductMovement(product_id=laptop.product_id, from_location=None, to_location=main_wh.location_id, quantity=50, notes='Initial shipment', timestamp=datetime(2025, 9, 26, 10, 0)),
                    ProductMovement(product_id=mouse.product_id, from_location=None, to_location=main_wh.location_id, quantity=100, notes='Initial shipment', timestamp=datetime(2025, 9, 26, 11, 0)),
                    ProductMovement(product_id=chair.product_id, from_location=None, to_location=main_wh.location_id, quantity=25, notes='New stock arrival', timestamp=datetime(2025, 9, 25, 9, 30)),
                    ProductMovement(product_id=monitor.product_id, from_location=None, to_location=main_wh.location_id, quantity=30, notes='New monitor delivery', timestamp=datetime(2025, 9, 23, 14, 0)),
                    
                    # Transfers
                    ProductMovement(product_id=laptop.product_id, from_location=main_wh.location_id, to_location=retail_str.location_id, quantity=10, notes='Transfer to retail', timestamp=datetime(2025, 9, 26, 15, 0)),
                    ProductMovement(product_id=mouse.product_id, from_location=main_wh.location_id, to_location=retail_str.location_id, quantity=20, notes='Stock for showroom', timestamp=datetime(2025, 9, 23, 16, 0)),
                    ProductMovement(product_id=chair.product_id, from_location=main_wh.location_id, to_location=storage_a.location_id, quantity=5, notes='Move to overflow', timestamp=datetime(2025, 9, 29, 9, 0)),

                    # Outbound (Sales)
                    ProductMovement(product_id=laptop.product_id, from_location=retail_str.location_id, to_location=None, quantity=2, notes='Customer sale #1001', timestamp=datetime(2025, 9, 24, 13, 0)),
                ]
                db.session.bulk_save_objects(sample_movements)
                db.session.commit()
                print("Added sample movements.")
            else:
                print("Warning: Could not add sample movements, ensure products and locations exist.")

        print("Database initialization complete.")

if __name__ == '__main__':
    create_tables()
    app.run(debug=True)