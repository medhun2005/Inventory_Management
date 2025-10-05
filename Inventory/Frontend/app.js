// Inventory Management System - Robust app.js
class InventoryApp {
    constructor() {
        // Set the base URL for the API. This is correct.
        this.apiUrl = "http://127.0.0.1:5000/api"; 
        this.products = [];
        this.locations = [];
        this.movements = [];
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.fetchAllData();
        this.renderPage('dashboard');
    }

    setupEventListeners() {
        // Nav buttons (works if nav-btns exist at load)
        document.querySelectorAll('.nav-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
                e.currentTarget.classList.add('active');
                this.renderPage(e.currentTarget.dataset.page);
            });
        });

        // Delegated clicks for Add buttons + refresh (works even if buttons are added later or have different wrappers)
        document.body.addEventListener('click', (e) => {
            const addProd = e.target.closest('#addProductBtn') || e.target.closest('[data-action="add-product"]') || e.target.closest('.add-product-btn');
            const addLoc = e.target.closest('#addLocationBtn') || e.target.closest('[data-action="add-location"]') || e.target.closest('.add-location-btn');
            const addMov = e.target.closest('#addMovementBtn') || e.target.closest('[data-action="add-movement"]') || e.target.closest('.add-movement-btn');
            // Check for the refresh button on the reports page
            const refresh = e.target.closest('#refreshReports') || e.target.closest('[data-action="refresh-reports"]') || (e.target.closest('.page-header button') && document.getElementById('reports')?.classList.contains('active'));

            if (addProd) { e.preventDefault(); this.showProductForm(); return; }
            if (addLoc)  { e.preventDefault(); this.showLocationForm(); return; }
            if (addMov)  { e.preventDefault(); this.showMovementForm(); return; }
            // Run renderReports on refresh click
            if (refresh) { e.preventDefault(); this.renderReports(); this.showToast('Reports refreshed'); return; }

            // modal-close (click on any element with .modal-close) or click on modal backdrop to close
            if (e.target.closest('.modal-close')) { this.closeModal(); return; }
            // If user clicks directly on modal overlay (assuming modal element has class 'modal' or contains 'modal-backdrop')
            if (e.target.classList.contains('modal') || e.target.classList.contains('modal-backdrop')) { this.closeModal(); return; }
        });

        // Close modal on Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.closeModal();
        });
    }

    // -------------------- Core API Utility --------------------
    async apiFetch(endpoint, method = 'GET', data = null) {
        // endpoint is relative (e.g., 'products', 'stock-levels')
        const url = `${this.apiUrl}/${endpoint}`; 
        const options = { method, headers: { 'Content-Type': 'application/json' } };
        if (data) options.body = JSON.stringify(data);

        const response = await fetch(url, options);

        // 204 or empty body => return null
        if (response.status === 204 || response.headers.get('content-length') === '0') {
            return null;
        }

        if (response.ok) {
            return await response.json();
        }

        // Try to parse JSON error
        const txt = await response.text();
        try {
            const json = JSON.parse(txt);
            // Use 'description' from Flask's abort() or default text
            throw new Error(json.description || json.error || txt || `HTTP ${response.status}`);
        } catch (e) {
            // Handle cases where response text is not JSON (e.g., HTML error page)
            throw new Error(txt.substring(0, 100) || `HTTP ${response.status}`);
        }
    }

    apiGet(endpoint) { return this.apiFetch(endpoint); }
    apiPost(endpoint, data) { return this.apiFetch(endpoint, 'POST', data); }
    apiPut(endpoint, data) { return this.apiFetch(endpoint, 'PUT', data); }
    apiDelete(endpoint) { return this.apiFetch(endpoint, 'DELETE'); }

    async fetchAllData() {
        try {
            const [products, locations, movements] = await Promise.all([
                this.apiGet('products'),
                this.apiGet('locations'),
                this.apiGet('movements'),
            ]);
            this.products = Array.isArray(products) ? products : [];
            this.locations = Array.isArray(locations) ? locations : [];
            this.movements = Array.isArray(movements) ? movements.slice().sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)) : [];
            this.updateStats();
            // Re-render currently visible page (safe)
            if (document.getElementById('products')?.classList.contains('active')) this.renderProducts();
            if (document.getElementById('locations')?.classList.contains('active')) this.renderLocations();
            if (document.getElementById('movements')?.classList.contains('active')) this.renderMovements();
        } catch (error) {
            console.error('Error fetching all data:', error);
            this.showToast('Failed to load initial data', 'error');
        }
    }

    // -------------------- Modals & Toasts --------------------
    showModal(title, bodyHtml) {
        const modal = document.getElementById('modal');
        if (!modal) {
            console.error('Modal element with id="modal" not found in DOM.');
            alert('Modal container not found. Make sure your HTML has <div id="modal"> with inner .modal-body and #modalTitle.');
            return;
        }
        const titleEl = document.getElementById('modalTitle');
        if (titleEl) titleEl.textContent = title;
        const body = modal.querySelector('.modal-body');
        if (body) body.innerHTML = bodyHtml;
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';

        // focus first input/select/textarea for UX
        setTimeout(() => {
            const first = modal.querySelector('input,select,textarea,button');
            if (first) first.focus();
        }, 50);
    }

    closeModal() {
        const modal = document.getElementById('modal');
        if (!modal) return;
        modal.classList.remove('active');
        document.body.style.overflow = '';
        const body = modal.querySelector('.modal-body');
        if (body) body.innerHTML = '';
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        const toastMessage = document.getElementById('toastMessage');
        if (!toast || !toastMessage) {
            console.info('Toast:', message);
            return;
        }
        const toastIcon = toast.querySelector('.toast-icon i');

        toastMessage.textContent = message;
        toast.className = 'toast';
        if (toastIcon) toastIcon.className = '';

        if (type === 'success') { toast.classList.add('success'); toastIcon?.classList.add('fas','fa-check-circle'); }
        else if (type === 'error') { toast.classList.add('error'); toastIcon?.classList.add('fas','fa-exclamation-circle'); }
        else if (type === 'warning') { toast.classList.add('warning'); toastIcon?.classList.add('fas','fa-exclamation-triangle'); }
        else { toast.classList.add('info'); toastIcon?.classList.add('fas','fa-info-circle'); }

        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    }

    // -------------------- Dashboard --------------------
    async updateStats() {
        try {
            const stats = await this.apiGet('stats');
            if (stats) {
                document.getElementById('totalProducts') && (document.getElementById('totalProducts').textContent = stats.totalProducts ?? 0);
                document.getElementById('totalLocations') && (document.getElementById('totalLocations').textContent = stats.totalLocations ?? 0);
                document.getElementById('totalMovements') && (document.getElementById('totalMovements').textContent = stats.totalMovements ?? 0);
                document.getElementById('totalStock') && (document.getElementById('totalStock').textContent = stats.totalStock ?? 0);
            }
        } catch (error) {
            console.error('Error fetching stats:', error);
            this.showToast('Failed to load dashboard statistics', 'error');
        }
    }

    renderRecentMovements() {
        const container = document.getElementById('recentMovements');
        if (!container) return;
        const recent = this.movements.slice(0, 5);
        if (recent.length === 0) {
            container.innerHTML = `<div class="empty-state"><h3>No movements yet</h3></div>`;
            return;
        }

        container.innerHTML = recent.map(m => {
            const product = this.products.find(p => p.product_id === m.product_id)?.name || 'Unknown Product';
            const fromLoc = (m.from_location) ? (this.locations.find(l => l.location_id === m.from_location)?.name || 'Unknown') : 'External';
            const toLoc = (m.to_location) ? (this.locations.find(l => l.location_id === m.to_location)?.name || 'Unknown') : 'External';
            return `
                <div class="recent-item">
                    <div class="recent-item-content">
                        <h4>${product}</h4>
                        <p>${fromLoc} <i class="fas fa-arrow-right"></i> ${toLoc} (${m.quantity} units)</p>
                    </div>
                    <div class="recent-item-meta">${new Date(m.timestamp).toLocaleDateString()}</div>
                </div>
            `;
        }).join('');
    }

    // -------------------- Products --------------------
    renderProducts() {
        const tbody = document.getElementById('productsTable');
        if (!tbody) return;
        if (this.products.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="empty-state">No products found. Add a new product to get started.</td></tr>`;
            return;
        }

        tbody.innerHTML = this.products.map(product => {
            const currentStock = this.movements.reduce((sum, m) => {
                if (m.product_id === product.product_id) {
                    if (m.to_location) sum += (m.quantity || 0);
                    if (m.from_location) sum -= (m.quantity || 0);
                }
                return sum;
            }, 0);

            return `
                <tr>
                    <td>${product.product_id}</td>
                    <td>${product.name}</td>
                    <td>${product.description || '-'}</td>
                    <td>${currentStock > 0 ? currentStock : 0} units</td>
                    <td class="actions">
                        <button class="btn btn-edit btn-small" onclick="app.showProductForm('${product.product_id}')">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn btn-delete btn-small" onclick="app.deleteProduct('${product.product_id}', '${product.name}')">
                            <i class="fas fa-trash-alt"></i> Delete
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    showProductForm(productId = null) {
        const product = productId ? this.products.find(p => p.product_id === productId) : null;
        const title = product ? 'Edit Product' : 'Add Product';
        const submitText = product ? 'Update' : 'Add';

        const modalBody = `
            <form id="productForm" class="form-styled">
                <div class="form-group">
                    <label class="form-label" for="product_id">Product ID</label>
                    <input type="text" name="product_id" id="product_id" class="form-input" value="${product?.product_id || ''}" ${product ? 'readonly' : ''} required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="name">Product Name</label>
                    <input type="text" name="name" id="name" class="form-input" value="${product?.name || ''}" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="description">Description</label>
                    <textarea name="description" id="description" class="form-textarea">${product?.description || ''}</textarea>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-cancel modal-close"><i class="fas fa-times"></i> Cancel</button>
                    <button type="submit" class="btn btn-add-submit"><i class="fas fa-save"></i> ${submitText}</button>
                </div>
            </form>
        `;

        this.showModal(title, modalBody);

        // Safe attach - the form is recreated each time so no duplicate handlers
        const form = document.getElementById('productForm');
        if (!form) return;
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.target).entries());

            try {
                let newOrUpdatedProduct = null;
                if (product) {
                    newOrUpdatedProduct = await this.apiPut(`products/${product.product_id}`, data);
                    this.showToast('Product updated successfully', 'success');
                    if (newOrUpdatedProduct) {
                        this.products = this.products.map(p => p.product_id === newOrUpdatedProduct.product_id ? newOrUpdatedProduct : p);
                    } else {
                        // if API returned empty, re-sync
                        await this.fetchAllData();
                    }
                } else {
                    newOrUpdatedProduct = await this.apiPost('products', data);
                    this.showToast('Product added successfully', 'success');
                    if (newOrUpdatedProduct) this.products.push(newOrUpdatedProduct);
                    else await this.fetchAllData();
                }

                // Close immediately and update UI
                this.closeModal();
                this.renderProducts();
                this.updateStats();
                // background sync
                this.fetchAllData();

            } catch (error) {
                console.error('Failed to save product:', error);
                this.showToast(`Failed to save product: ${error.message}`, 'error');
            }
        });
    }

    async deleteProduct(productId, productName) {
        if (!confirm(`Are you sure you want to delete product "${productName}"? This will delete related movements.`)) return;
        try {
            await this.apiDelete(`products/${productId}`);
            this.products = this.products.filter(p => p.product_id !== productId);
            this.movements = this.movements.filter(m => m.product_id !== productId); // keep local consistent
            this.showToast('Product deleted successfully', 'success');
            this.renderProducts();
            this.updateStats();
            this.fetchAllData();
        } catch (error) {
            console.error('Failed to delete product:', error);
            this.showToast(`Failed to delete product: ${error.message}`, 'error');
        }
    }

    // -------------------- Locations --------------------
    renderLocations() {
        const tbody = document.getElementById('locationsTable');
        if (!tbody) return;

        const locationStockMap = new Map();
        this.movements.forEach(m => {
            if (m.to_location) locationStockMap.set(m.to_location, (locationStockMap.get(m.to_location) || 0) + m.quantity);
            if (m.from_location) locationStockMap.set(m.from_location, (locationStockMap.get(m.from_location) || 0) - m.quantity);
        });

        if (this.locations.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="empty-state">No locations found. Add a new location.</td></tr>`;
            return;
        }

        tbody.innerHTML = this.locations.map(location => {
            const totalStock = locationStockMap.get(location.location_id) || 0;
            return `
                <tr>
                    <td>${location.location_id}</td>
                    <td>${location.name}</td>
                    <td>${location.address || '-'}</td>
                    <td>${totalStock > 0 ? totalStock : 0} units</td>
                    <td class="actions">
                        <button class="btn btn-edit btn-small" onclick="app.showLocationForm('${location.location_id}')">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn btn-delete btn-small" onclick="app.deleteLocation('${location.location_id}', '${location.name}')">
                            <i class="fas fa-trash-alt"></i> Delete
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    showLocationForm(locationId = null) {
        const location = locationId ? this.locations.find(l => l.location_id === locationId) : null;
        const title = location ? 'Edit Location' : 'Add Location';
        const submitText = location ? 'Update' : 'Add';

        const modalBody = `
            <form id="locationForm" class="form-styled">
                <div class="form-group">
                    <label class="form-label" for="location_id">Location ID</label>
                    <input type="text" name="location_id" id="location_id" class="form-input" value="${location?.location_id || ''}" ${location ? 'readonly' : ''} required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="name">Location Name</label>
                    <input type="text" name="name" id="name" class="form-input" value="${location?.name || ''}" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="address">Address/Description</label>
                    <textarea name="address" id="address" class="form-textarea">${location?.address || ''}</textarea>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-cancel modal-close"><i class="fas fa-times"></i> Cancel</button>
                    <button type="submit" class="btn btn-add-submit"><i class="fas fa-save"></i> ${submitText}</button>
                </div>
            </form>
        `;
        this.showModal(title, modalBody);

        const form = document.getElementById('locationForm');
        if (!form) return;
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.target).entries());

            try {
                let newOrUpdatedLocation = null;
                if (location) {
                    newOrUpdatedLocation = await this.apiPut(`locations/${location.location_id}`, data);
                    this.showToast('Location updated successfully', 'success');
                    if (newOrUpdatedLocation) {
                        this.locations = this.locations.map(l => l.location_id === newOrUpdatedLocation.location_id ? newOrUpdatedLocation : l);
                    } else {
                        await this.fetchAllData();
                    }
                } else {
                    newOrUpdatedLocation = await this.apiPost('locations', data);
                    this.showToast('Location added successfully', 'success');
                    if (newOrUpdatedLocation) this.locations.push(newOrUpdatedLocation);
                    else await this.fetchAllData();
                }

                this.closeModal();
                this.renderLocations();
                this.updateStats();
                this.fetchAllData();

            } catch (error) {
                console.error('Failed to save location:', error);
                this.showToast(`Failed to save location: ${error.message}`, 'error');
            }
        });
    }

    async deleteLocation(locationId, locationName) {
        if (!confirm(`Are you sure you want to delete location "${locationName}"? This may fail if movements are linked.`)) return;
        try {
            await this.apiDelete(`locations/${locationId}`);
            this.locations = this.locations.filter(l => l.location_id !== locationId);
            // keep local movements consistent too:
            this.movements = this.movements.filter(m => m.from_location !== locationId && m.to_location !== locationId);
            this.showToast('Location deleted successfully', 'success');
            this.renderLocations();
            this.updateStats();
            this.fetchAllData();
        } catch (error) {
            console.error('Failed to delete location:', error);
            this.showToast(`Failed to delete location: ${error.message}`, 'error');
        }
    }

    // -------------------- Movements --------------------
    renderMovements() {
        const tbody = document.getElementById('movementsTable');
        if (!tbody) return;
        if (this.movements.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="empty-state">No movements found. Add a new movement.</td></tr>`;
            return;
        }

        tbody.innerHTML = this.movements.map(m => {
            const product = this.products.find(p => p.product_id === m.product_id)?.name || 'Unknown Product';
            const fromName = m.from_location ? this.locations.find(l => l.location_id === m.from_location)?.name || 'Unknown Location' : 'External (Inbound)';
            const toName = m.to_location ? this.locations.find(l => l.location_id === m.to_location)?.name || 'Unknown Location' : 'External (Outbound)';

            let movementType = 'Unknown', badgeClass = '';
            if ((m.from_location === null || m.from_location === undefined || m.from_location === '') && (m.to_location !== null && m.to_location !== undefined && m.to_location !== '')) {
                movementType = 'Inbound'; badgeClass = 'status-inbound';
            } else if ((m.to_location === null || m.to_location === undefined || m.to_location === '') && (m.from_location !== null && m.from_location !== undefined && m.from_location !== '')) {
                movementType = 'Outbound'; badgeClass = 'status-outbound';
            } else if ((m.from_location !== null && m.from_location !== undefined && m.from_location !== '') && (m.to_location !== null && m.to_location !== undefined && m.to_location !== '')) {
                movementType = 'Transfer'; badgeClass = 'status-transfer';
            }

            const movementIdDisplay = m.movement_id ? String(m.movement_id).padStart(5, '0') : '-';

            return `
                <tr>
                    <td>#${movementIdDisplay}</td>
                    <td>${new Date(m.timestamp).toLocaleDateString()}</td>
                    <td>${product}</td>
                    <td>${fromName}</td>
                    <td>${toName}</td>
                    <td>${m.quantity}</td>
                    <td><span class="status-badge ${badgeClass}">${movementType}</span></td>
                   <td style="border:none; text-align:center; vertical-align:middle;">
  <button 
    style="border:none; background-color:#06b6d4; color:white; cursor:pointer; 
           font-size:14px; padding:5px 10px; border-radius:4px; display:flex; 
           align-items:center; gap:5px;">
    <i class="fas fa-eye" style="color:white;"></i> View
  </button>
</td>


                </tr>
            `;
        }).join('');
    }

    showMovementForm() {
        const productOptions = this.products.map(p => `<option value="${p.product_id}">${p.name}</option>`).join('');
        const locationOptions = this.locations.map(l => `<option value="${l.location_id}">${l.name}</option>`).join('');

        const modalBody = `
            <form id="movementForm" class="form-styled">
                <p class="form-label" style="color: var(--text-muted); margin-bottom: 1rem; font-style: italic;">
                    * For Inbound, select only a To Location. For Outbound, select only a From Location. For Transfer, select both.
                </p>
                <div class="form-group">
                    <label class="form-label" for="product_id">Product</label>
                    <select name="product_id" id="product_id" class="form-input form-select" required>
                        <option value="">-- Select Product --</option>
                        ${productOptions}
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label" for="from_location">From Location</label>
                    <select name="from_location" id="from_location" class="form-input form-select">
                        <option value="">External (Source)</option>
                        ${locationOptions}
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label" for="to_location">To Location</label>
                    <select name="to_location" id="to_location" class="form-input form-select">
                        <option value="">External (Destination)</option>
                        ${locationOptions}
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label" for="quantity">Quantity</label>
                    <input type="number" name="quantity" id="quantity" class="form-input" min="1" required placeholder="Number of units">
                </div>
                <div class="form-group">
                    <label class="form-label" for="notes">Notes (Optional)</label>
                    <textarea name="notes" id="notes" class="form-textarea" placeholder="e.g., received from supplier, customer return"></textarea>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-cancel modal-close"><i class="fas fa-times"></i> Cancel</button>
                    <button type="submit" class="btn btn-add-submit"><i class="fas fa-plus"></i> Add Movement</button>
                </div>
            </form>
        `;

        this.showModal('Add Movement', modalBody);

        const form = document.getElementById('movementForm');
        if (!form) return;
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.target).entries());

            // convert empty strings to null (backend expects null for external)
            data.from_location = data.from_location === '' ? null : data.from_location;
            data.to_location   = data.to_location === '' ? null : data.to_location;
            data.quantity = parseInt(data.quantity, 10);

            if (!data.from_location && !data.to_location) {
                this.showToast('Movement must specify a From location, a To location, or both.', 'error');
                return;
            }
            if (isNaN(data.quantity) || data.quantity <= 0) {
                this.showToast('Quantity must be a positive number.', 'error');
                return;
            }

            try {
                const newMovement = await this.apiPost('movements', data);
                if (newMovement) {
                    this.movements.unshift(newMovement); // optimistic
                } else {
                    // if backend returned no body, resync
                    await this.fetchAllData();
                }

                this.showToast('Movement added successfully', 'success');
                this.closeModal();
                this.renderMovements();
                this.updateStats();
                // background refresh to keep consistent
                this.fetchAllData();
            } catch (error) {
                console.error('Failed to add movement:', error);
                this.showToast(`Failed to add movement: ${error.message}`, 'error');
            }
        });
    }

    // -------------------- Reports --------------------
    // -------------------- Reports --------------------
async renderReports() {
    const container = document.getElementById('reportsTable');
    if (!container) return;

    try {
        const data = await this.apiGet('reports'); // <-- backend must support /api/reports
        if (!data || data.length === 0) {
            container.innerHTML = `<tr><td colspan="5" class="empty-state">No reports available</td></tr>`;
            return;
        }

        container.innerHTML = data.map(r => `
            <tr>
                <td>${r.report_id}</td>
                <td>${r.title}</td>
                <td>${r.generated_at ? new Date(r.generated_at).toLocaleString() : '-'}</td>
                <td>${r.summary || '-'}</td>
                <td>
                    <button class="btn btn-small btn-view" onclick="app.viewReport('${r.report_id}')">
                        <i class="fas fa-eye"></i> View
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error("Error loading reports:", error);
        this.showToast("Error loading reports: " + error.message, "error");
    }
}

viewReport(reportId) {
    // Example view handler
    this.showToast(`Opening report #${reportId}`, "info");
}



    // Render page helper
    renderPage(pageId) {
        document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
        document.getElementById(pageId)?.classList.add('active');

        switch (pageId) {
            case 'products': this.renderProducts(); break;
            case 'locations': this.renderLocations(); break;
            case 'movements': this.renderMovements(); break;
            case 'reports': this.renderReports(); break; // <-- This will now call the correct function
            case 'dashboard': this.updateStats(); this.renderRecentMovements(); break;
        }
    }
}

async function loadReports() {
    const container = document.getElementById("report-list");
    container.innerHTML = "Loading stock data...";

    try {
        const res = await fetch("http://127.0.0.1:5000/api/reports");
        if (!res.ok) throw new Error("Failed to fetch reports");

        const data = await res.json();
        if (!Array.isArray(data) || data.length === 0) {
            container.innerHTML = "<p>No stock data available.</p>";
            return;
        }

        // Build table
     let html = `
    <table style="
        width:100%; 
        border-collapse: collapse; 
        border-radius: 8px 8px 0 0; /* Curve only the top corners */
        overflow: hidden; 
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        font-family: sans-serif;
    " border="0" cellpadding="0" cellspacing="0">
        <thead>
            <tr style="
                /* Blue Gradient Background */
                background: linear-gradient(90deg, #3452db, #1e70e9, #0099ff);
            ">
                <th style="padding: 15px 20px; text-align: left; color: white; border-right: 2px solid rgba(0, 0, 0, 0.1);">Product ID</th>
                <th style="padding: 15px 20px; text-align: left; color: white; border-right: 2px solid rgba(0, 0, 0, 0.1);">Product Name</th>
                <th style="padding: 15px 20px; text-align: left; color: white; border-right: 2px solid rgba(0, 0, 0, 0.1);">Location</th>
                <th style="padding: 15px 20px; text-align: left; color: white;">Quantity</th>
            </tr>
        </thead>
        <tbody>
`;

data.forEach(row => {
    html += `
        <tr style="background-color: white;">
            <td style="padding: 12px 20px; border-bottom: 1px solid #eee;">${row.product_id}</td>
            <td style="padding: 12px 20px; border-bottom: 1px solid #eee;">${row.product_name}</td>
            <td style="padding: 12px 20px; border-bottom: 1px solid #eee;">${row.location_name}</td>
            <td style="padding: 12px 20px; border-bottom: 1px solid #eee;">${row.current_quantity}</td>
        </tr>
    `;
});

        html += "</tbody></table>";
        container.innerHTML = html;

    } catch (err) {
        console.error("Error loading reports:", err);
        container.innerHTML = "<p style='color:red;'>Error loading reports.</p>";
    }
}


// Initialize the app when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new InventoryApp();
});

document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("report-list")) {
        loadReports();
    }
});

