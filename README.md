# Inventory_Management

## 1. Project Description

**InventoryPro** is a lightweight, web-based **Inventory Management System** developed using **Flask (Python)** for the backend and **JavaScript (Vanilla JS)** for the frontend.

It is designed to simplify product and stock management for small to medium businesses by providing tools to:

* Manage products and their details
* Manage multiple storage locations (warehouses, stores, rooms)
* Track inbound (add stock) and outbound (reduce stock) movements
* Generate real-time reports for decision-making

The system runs on a local **Flask server**, with data stored in a relational database (**SQLite by default, MySQL optional**). The frontend communicates with the backend through **RESTful APIs**.

---

## 2. Working of the System

The system workflow is divided into four main modules:

### 2.1 Products Module

* Admin can **add new products** with unique IDs and names.
* Products can also be **updated or deleted** as required.
* Example: *Laptop Computer, Wireless Mouse, Office Chair, Monitor*.

### 2.2 Locations Module

* Defines where stock is stored (e.g., *Main Warehouse, Retail Store, Storage Room A*).
* Each location has a unique ID.
* Admin can **add/edit/delete** locations.

### 2.3 Stock Movements

* Handles **Inbound (Stock In)** and **Outbound (Stock Out)** operations.
* Each movement updates the **current quantity** of a product in a given location.
* Example:

  * *Inbound*: 10 Laptop Computers added to Main Warehouse.
  * *Outbound*: 2 Office Chairs sold from Retail Store.

### 2.4 Reports & Dashboard

* Shows **real-time stock quantities** for each product at every location.

**Example Report:**

| Product Name    | Location       | Quantity |
| --------------- | -------------- | -------- |
| Laptop Computer | Main Warehouse | 40       |
| Laptop Computer | Retail Store   | 8        |
| Laptop Computer | Storage Room A | 0        |
| Wireless Mouse  | Main Warehouse | 80       |

* Provides **movement history** for audit and analysis.
* Helps businesses know *what stock is available, where it is, and how it moves*.

---

## 3. System Workflow

1. Admin adds **Products** and **Locations**
2. Stock is moved into a location (**Inbound**)
3. Stock is transferred or sold (**Outbound**)
4. Quantities update automatically in **Reports**
5. Reports page shows **real-time inventory levels**

---

## 4. Technical Workflow

### Frontend (JavaScript + HTML + CSS)

* Handles UI interaction.
* Sends requests to Flask backend via `fetch()` API calls.
* Updates DOM dynamically (products, locations, reports).

### Backend (Flask + SQLAlchemy)

* Hosts REST APIs:

  * `/api/products`
  * `/api/locations`
  * `/api/movements`
  * `/api/reports`
* Manages database CRUD operations.

### Database (SQLite/MySQL)

* Stores tables:

  * `Products`
  * `Locations`
  * `Movements`
* Ensures referential integrity between product IDs and location IDs.

---

## 5. Example User Flow

1. Login → Navigate to **Products Page** → Add *"Laptop Computer"*.
2. Go to **Locations Page** → Add *"Retail Store"*.
3. Record **Inbound Movement** → 10 Laptops into Retail Store.
4. Record **Outbound Movement** → 2 Laptops sold from Retail Store.
5. Check **Reports Page** → Retail Store shows *8 laptops available*.

---

## 6. Benefits

* Prevents **overstocking or stockouts**
* Easy **tracking across multiple locations**
* Helps in **business decision making** using real-time reports
* Simple UI suitable for **non-technical staff**
