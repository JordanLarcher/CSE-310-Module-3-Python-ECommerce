const API_URL = "http://localhost:8000"; // Apunta al Gateway Service

const App = {
    state: {
        user: null,
        token: localStorage.getItem('token') || null,
        cart: [],
        products: [],
        orders: JSON.parse(localStorage.getItem('local_orders')) || [] // Simulación de persistencia local para historial
    },

    async init() {
        if (this.state.token) {
            await this.verifyToken();
        }
        this.renderNav();
        this.router('home');
        lucide.createIcons();
    },

    // --- AUTENTICACIÓN ---

    async verifyToken() {
        try {
            // Decodificamos el JWT para obtener info básica (rol, email)
            // En una app real, llamaríamos a /auth/verify, aquí simulamos decodificación simple
            // O llamamos a un endpoint de perfil si existiera.
            // Por simplicidad, asumimos que el token es válido si existe.
            const payload = JSON.parse(atob(this.state.token.split('.')[1]));
            this.state.user = { email: payload.sub, role: payload.role, id: payload.id };
        } catch (e) {
            this.logout();
        }
    },

    async login(email, password) {
        try {
            const res = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            if (!res.ok) throw new Error('Credenciales inválidas');
            
            const data = await res.json();
            this.state.token = data.access_token;
            localStorage.setItem('token', data.access_token);
            await this.verifyToken();
            
            this.showToast('Bienvenido de nuevo', 'success');
            this.renderNav();
            this.router('home');
        } catch (err) {
            this.showToast(err.message, 'error');
        }
    },

    async register(email, password, role = 'buyer') {
        try {
            const res = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password, role })
            });
            if (!res.ok) throw new Error('Error en registro');
            
            // Auto login tras registro
            await this.login(email, password);
        } catch (err) {
            this.showToast(err.message, 'error');
        }
    },

    logout() {
        this.state.user = null;
        this.state.token = null;
        this.state.cart = [];
        localStorage.removeItem('token');
        this.renderNav();
        this.router('login');
        this.showToast('Sesión cerrada', 'info');
    },

    // --- CATÁLOGO & CARRITO ---

    async fetchProducts() {
        try {
            const res = await fetch(`${API_URL}/products`);
            this.state.products = await res.json();
            return this.state.products;
        } catch (err) {
            console.error("Error fetching products", err);
            return [];
        }
    },

    async addToCart(product) {
        if (!this.state.user) {
            this.showToast('⚠️ Debes iniciar sesión para comprar', 'error');
            this.router('login');
            return;
        }

        try {
            const res = await fetch(`${API_URL}/cart`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.state.token}`
                },
                body: JSON.stringify({
                    product_id: product.id,
                    name: product.name,
                    price: product.price,
                    qty: 1
                })
            });
            
            if (res.ok) {
                this.showToast(`${product.name} añadido al carrito`, 'success');
                // Actualizar contador visual si fuera necesario
            }
        } catch (err) {
            this.showToast('Error al añadir al carrito', 'error');
        }
    },

    async fetchCart() {
        if (!this.state.token) return [];
        const res = await fetch(`${API_URL}/cart`, {
            headers: { 'Authorization': `Bearer ${this.state.token}` }
        });
        const data = await res.json();
        this.state.cart = data;
        return data;
    },

    async checkout() {
        try {
            const res = await fetch(`${API_URL}/cart/checkout`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${this.state.token}` }
            });
            
            if (res.ok) {
                const result = await res.json();
                
                // Guardar en historial local (ya que el backend usa Kafka y no persiste historial en DB por ahora)
                const newOrder = {
                    id: result.order_id || Date.now(),
                    date: new Date().toLocaleString(),
                    total: this.state.cart.reduce((sum, item) => sum + (item.price * item.qty), 0),
                    items: [...this.state.cart],
                    status: 'Procesando (Enviado a Kafka)'
                };
                this.state.orders.push(newOrder);
                localStorage.setItem('local_orders', JSON.stringify(this.state.orders));

                this.state.cart = [];
                this.showToast('¡Pedido realizado con éxito!', 'success');
                this.router('orders');
            }
        } catch (err) {
            this.showToast('Error en el checkout', 'error');
        }
    },

    // --- UI RENDERING & ROUTING ---

    renderNav() {
        const menu = document.getElementById('nav-menu');
        if (this.state.user) {
            menu.innerHTML = `
                <button onclick="App.router('home')" class="text-slate-300 hover:text-white transition">Catálogo</button>
                <button onclick="App.router('orders')" class="text-slate-300 hover:text-white transition">Mis Pedidos</button>
                <button onclick="App.router('cart')" class="relative text-slate-300 hover:text-white transition">
                    <i data-lucide="shopping-cart" class="w-6 h-6"></i>
                </button>
                <div class="h-6 w-px bg-slate-700 mx-2"></div>
                <div class="flex items-center gap-2">
                    <span class="text-sm text-blue-400 font-medium">${this.state.user.email}</span>
                    <button onclick="App.logout()" class="text-red-400 hover:text-red-300 transition" title="Salir">
                        <i data-lucide="log-out" class="w-5 h-5"></i>
                    </button>
                </div>
            `;
        } else {
            menu.innerHTML = `
                <button onclick="App.router('home')" class="text-slate-300 hover:text-white transition">Catálogo</button>
                <button onclick="App.router('login')" class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
                    Iniciar Sesión
                </button>
                <button onclick="App.router('register')" class="border border-slate-600 text-slate-300 hover:text-white hover:border-slate-500 px-4 py-2 rounded-lg text-sm font-medium transition">
                    Registro
                </button>
            `;
        }
        lucide.createIcons();
    },

    async router(route) {
        const app = document.getElementById('app');
        app.innerHTML = '<div class="flex justify-center p-10"><div class="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div></div>'; // Loading

        // Búsqueda global listener
        const searchInput = document.getElementById('global-search');
        if(searchInput) {
            searchInput.onkeyup = (e) => {
                if(route === 'home') this.views.home(e.target.value);
            };
        }

        switch (route) {
            case 'home':
                await this.fetchProducts();
                this.views.home();
                break;
            case 'login':
                this.views.login();
                break;
            case 'register':
                this.views.register();
                break;
            case 'cart':
                await this.fetchCart();
                this.views.cart();
                break;
            case 'orders':
                this.views.orders();
                break;
            default:
                this.views.home();
        }
        lucide.createIcons();
    },

    views: {
        home(filterText = '') {
            const products = App.state.products.filter(p => 
                p.name.toLowerCase().includes(filterText.toLowerCase())
            );

            document.getElementById('app').innerHTML = `
                <div class="space-y-6">
                    <div class="flex justify-between items-end">
                        <div>
                            <h1 class="text-3xl font-bold text-slate-800">Catálogo de Productos</h1>
                            <p class="text-slate-500">Encuentra la mejor tecnología para tus microservicios.</p>
                        </div>
                        ${App.state.user?.role === 'seller' ? 
                            '<button class="bg-purple-600 text-white px-4 py-2 rounded shadow hover:bg-purple-700 transition"> + Añadir Producto</button>' 
                            : ''}
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        ${products.map(p => `
                            <div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-lg transition group">
                                <div class="h-48 bg-slate-100 flex items-center justify-center relative overflow-hidden">
                                    <i data-lucide="package" class="w-16 h-16 text-slate-300 group-hover:scale-110 transition duration-500"></i>
                                    <div class="absolute top-2 right-2 bg-white/90 backdrop-blur px-2 py-1 rounded text-xs font-bold text-slate-600">
                                        ID: ${p.id}
                                    </div>
                                </div>
                                <div class="p-5">
                                    <div class="flex justify-between items-start mb-2">
                                        <h3 class="font-bold text-lg text-slate-800 leading-tight">${p.name}</h3>
                                        <span class="bg-green-100 text-green-700 text-xs font-bold px-2 py-1 rounded-full">$${p.price}</span>
                                    </div>
                                    <p class="text-slate-500 text-sm mb-4 line-clamp-2">${p.description}</p>
                                    <button onclick='App.addToCart(${JSON.stringify(p)})' 
                                        class="w-full bg-slate-900 hover:bg-blue-600 text-white py-2.5 rounded-lg font-medium transition flex items-center justify-center gap-2">
                                        <i data-lucide="shopping-cart" class="w-4 h-4"></i>
                                        Añadir al Carrito
                                    </button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                    ${products.length === 0 ? '<div class="text-center py-10 text-slate-500">No se encontraron productos.</div>' : ''}
                </div>
            `;
        },

        login() {
            document.getElementById('app').innerHTML = `
                <div class="max-w-md mx-auto mt-10 bg-white p-8 rounded-xl shadow-lg border border-slate-100">
                    <h2 class="text-2xl font-bold text-center mb-6 text-slate-800">Iniciar Sesión</h2>
                    <form onsubmit="event.preventDefault(); App.login(this.email.value, this.password.value)">
                        <div class="mb-4">
                            <label class="block text-sm font-medium text-slate-700 mb-1">Email</label>
                            <input type="email" name="email" class="w-full border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none" required>
                        </div>
                        <div class="mb-6">
                            <label class="block text-sm font-medium text-slate-700 mb-1">Contraseña</label>
                            <input type="password" name="password" class="w-full border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none" required>
                        </div>
                        <button type="submit" class="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition">
                            Entrar
                        </button>
                    </form>
                    <p class="mt-4 text-center text-sm text-slate-500">
                        ¿No tienes cuenta? <a href="#" onclick="App.router('register')" class="text-blue-600 font-medium hover:underline">Regístrate</a>
                    </p>
                </div>
            `;
        },

        register() {
            document.getElementById('app').innerHTML = `
                <div class="max-w-md mx-auto mt-10 bg-white p-8 rounded-xl shadow-lg border border-slate-100">
                    <h2 class="text-2xl font-bold text-center mb-6 text-slate-800">Crear Cuenta</h2>
                    <form onsubmit="event.preventDefault(); App.register(this.email.value, this.password.value, this.role.value)">
                        <div class="mb-4">
                            <label class="block text-sm font-medium text-slate-700 mb-1">Email</label>
                            <input type="email" name="email" class="w-full border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none" required>
                        </div>
                        <div class="mb-4">
                            <label class="block text-sm font-medium text-slate-700 mb-1">Contraseña</label>
                            <input type="password" name="password" class="w-full border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none" required>
                        </div>
                        <div class="mb-6">
                            <label class="block text-sm font-medium text-slate-700 mb-1">Tipo de Cuenta</label>
                            <select name="role" class="w-full border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none">
                                <option value="buyer">Comprador</option>
                                <option value="seller">Vendedor</option>
                            </select>
                        </div>
                        <button type="submit" class="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 rounded-lg transition">
                            Registrarse
                        </button>
                    </form>
                    <p class="mt-4 text-center text-sm text-slate-500">
                        ¿Ya tienes cuenta? <a href="#" onclick="App.router('login')" class="text-blue-600 font-medium hover:underline">Inicia Sesión</a>
                    </p>
                </div>
            `;
        },

        cart() {
            const cart = App.state.cart;
            const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
            
            if (cart.length === 0) {
                document.getElementById('app').innerHTML = `
                    <div class="text-center py-20">
                        <i data-lucide="shopping-bag" class="w-20 h-20 text-slate-200 mx-auto mb-4"></i>
                        <h2 class="text-2xl font-bold text-slate-800">Tu carrito está vacío</h2>
                        <button onclick="App.router('home')" class="mt-6 text-blue-600 font-medium hover:underline">Explorar Productos</button>
                    </div>
                `;
                return;
            }

            document.getElementById('app').innerHTML = `
                <div class="max-w-4xl mx-auto">
                    <h2 class="text-2xl font-bold mb-6 text-slate-800 flex items-center gap-2">
                        <i data-lucide="shopping-cart"></i> Carrito de Compras
                    </h2>
                    <div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        ${cart.map(item => `
                            <div class="p-5 border-b border-slate-100 flex items-center justify-between">
                                <div class="flex items-center gap-4">
                                    <div class="bg-slate-100 p-3 rounded">
                                        <i data-lucide="package" class="text-slate-400"></i>
                                    </div>
                                    <div>
                                        <h3 class="font-bold text-slate-800">${item.name}</h3>
                                        <p class="text-sm text-slate-500">$${item.price} x ${item.qty}</p>
                                    </div>
                                </div>
                                <span class="font-bold text-lg text-slate-800">$${item.price * item.qty}</span>
                            </div>
                        `).join('')}
                        <div class="bg-slate-50 p-6 flex justify-between items-center">
                            <div>
                                <p class="text-slate-500 text-sm">Total a Pagar</p>
                                <p class="text-3xl font-bold text-slate-900">$${total.toFixed(2)}</p>
                            </div>
                            <button onclick="App.checkout()" class="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-bold shadow-lg shadow-blue-500/30 transition">
                                Finalizar Pedido
                            </button>
                        </div>
                    </div>
                </div>
            `;
        },

        orders() {
            const orders = App.state.orders;
            document.getElementById('app').innerHTML = `
                <div class="max-w-4xl mx-auto">
                    <h2 class="text-2xl font-bold mb-6 text-slate-800 flex items-center gap-2">
                        <i data-lucide="history"></i> Historial de Pedidos
                    </h2>
                    ${orders.length === 0 ? 
                        '<p class="text-slate-500">No has realizado pedidos aún.</p>' : 
                        `<div class="space-y-4">
                            ${orders.reverse().map(order => `
                                <div class="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
                                    <div class="flex justify-between items-start mb-4">
                                        <div>
                                            <span class="text-xs font-bold bg-slate-100 text-slate-600 px-2 py-1 rounded uppercase tracking-wider">Orden #${order.id}</span>
                                            <p class="text-sm text-slate-500 mt-1">${order.date}</p>
                                        </div>
                                        <div class="text-right">
                                            <span class="block font-bold text-lg">$${order.total.toFixed(2)}</span>
                                            <span class="text-xs text-blue-600 font-medium">${order.status}</span>
                                        </div>
                                    </div>
                                    <div class="border-t pt-3">
                                        <p class="text-sm text-slate-600">Items: ${order.items.map(i => i.name).join(', ')}</p>
                                    </div>
                                </div>
                            `).join('')}
                        </div>`
                    }
                </div>
            `;
        }
    },

    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        const colors = type === 'error' ? 'bg-red-500' : type === 'success' ? 'bg-green-500' : 'bg-slate-800';
        
        toast.className = `${colors} text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-3 transition transform duration-300 translate-y-10 opacity-0`;
        toast.innerHTML = `
            <i data-lucide="${type === 'error' ? 'alert-circle' : 'check-circle'}" class="w-5 h-5"></i>
            <span class="font-medium">${message}</span>
        `;
        
        container.appendChild(toast);
        
        // Animación de entrada
        requestAnimationFrame(() => {
            toast.classList.remove('translate-y-10', 'opacity-0');
        });

        // Auto eliminar
        setTimeout(() => {
            toast.classList.add('opacity-0', 'translate-y-full');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
        lucide.createIcons();
    }
};
document.addEventListener('DOMContentLoaded', () => App.init());