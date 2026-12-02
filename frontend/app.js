const API_URL = '/api';

// Configuración global para enviar cookies de sesión en cada petición
const fetchConfig = (method = 'GET', body = null) => {
    const options = {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
    };
    if (body) options.body = JSON.stringify(body);
    return options;
};

// ==========================================
// LÓGICA DE LOGIN Y REGISTRO (index.html)
// ==========================================
if (document.getElementById('form-login')) {
    const formLogin = document.getElementById('form-login');
    const formRegistro = document.getElementById('form-registro');
    const toggleAuth = document.getElementById('toggle-auth');
    const tituloAuth = document.getElementById('auth-titulo');
    const mensajeAuth = document.getElementById('mensaje-auth');

    toggleAuth.addEventListener('click', () => {
        const esLogin = !formLogin.classList.contains('oculto');
        if (esLogin) {
            formLogin.classList.add('oculto');
            formRegistro.classList.remove('oculto');
            formRegistro.style.display = 'flex';
            tituloAuth.textContent = 'Crear Cuenta';
            toggleAuth.textContent = '¿Ya tienes cuenta? Inicia sesión';
        } else {
            formRegistro.classList.add('oculto');
            formRegistro.style.display = 'none';
            formLogin.classList.remove('oculto');
            tituloAuth.textContent = 'Iniciar Sesión';
            toggleAuth.textContent = '¿No tienes cuenta? Regístrate aquí';
        }
        mensajeAuth.textContent = '';
    });

    formLogin.addEventListener('submit', async (e) => {
        e.preventDefault();
        const correo = document.getElementById('login-correo').value;
        const password = document.getElementById('login-password').value;

        const res = await fetch(`${API_URL}/login`, fetchConfig('POST', { correo, password }));
        const data = await res.json();

        if (res.ok) {
            window.location.href = 'dashboard.html';
        } else {
            mensajeAuth.textContent = data.error;
        }
    });

    formRegistro.addEventListener('submit', async (e) => {
        e.preventDefault();
        const nombre = document.getElementById('reg-nombre').value;
        const correo = document.getElementById('reg-correo').value;
        const password = document.getElementById('reg-password').value;

        const res = await fetch(`${API_URL}/registro`, fetchConfig('POST', { nombre, correo, password }));
        const data = await res.json();

        if (res.ok) {
            alert('Registro exitoso. Ahora puedes iniciar sesión.');
            toggleAuth.click();
        } else {
            mensajeAuth.textContent = data.error;
        }
    });
}

// ==========================================
// LÓGICA DEL DASHBOARD (dashboard.html)
// ==========================================
if (document.getElementById('tabla-productos')) {
    // 1. Verificar sesión activa al cargar la página
    async function verificarAcceso() {
        const res = await fetch(`${API_URL}/sesion`, fetchConfig());
        if (!res.ok) {
            window.location.href = 'index.html';
            return;
        }
        const data = await res.json();
        document.getElementById('usuario-nombre').textContent = `Hola, ${data.usuario.nombre}`;
        cargarTodo();
    }

    async function cargarTodo() {
        await cargarResumen();
        await cargarCategorias();
        await cargarProductos();
    }

    // 2. Cargar estadísticas
    async function cargarResumen() {
        const res = await fetch(`${API_URL}/dashboard`, fetchConfig());
        const data = await res.json();
        document.getElementById('stat-productos').textContent = data.totalProductos;
        document.getElementById('stat-bajos').textContent = data.stockBajo;
        document.getElementById('stat-categorias').textContent = data.totalCategorias;
    }

    // 3. Gestión de Categorías
    async function cargarCategorias() {
        const res = await fetch(`${API_URL}/categorias`, fetchConfig());
        const categorias = await res.json();

        const tbody = document.getElementById('tabla-categorias');
        const selectProd = document.getElementById('prod-categoria');
        const selectFiltro = document.getElementById('filtro-categoria');

        tbody.innerHTML = '';
        selectProd.innerHTML = '<option value="">Selecciona categoría...</option>';
        selectFiltro.innerHTML = '<option value="">Todas las categorías</option>';

        categorias.forEach(cat => {
            tbody.innerHTML += `
                <tr>
                    <td>${cat.id}</td>
                    <td>${cat.nombre}</td>
                    <td>${cat.descripcion || '-'}</td>
                    <td><button class="btn-danger" onclick="eliminarCategoria(${cat.id})">Eliminar</button></td>
                </tr>
            `;
            selectProd.innerHTML += `<option value="${cat.id}">${cat.nombre}</option>`;
            selectFiltro.innerHTML += `<option value="${cat.id}">${cat.nombre}</option>`;
        });
    }

    document.getElementById('form-categoria').addEventListener('submit', async (e) => {
        e.preventDefault();
        const nombre = document.getElementById('cat-nombre').value;
        const descripcion = document.getElementById('cat-descripcion').value;

        const res = await fetch(`${API_URL}/categorias`, fetchConfig('POST', { nombre, descripcion }));
        const data = await res.json();

        if (res.ok) {
            e.target.reset();
            cargarTodo();
        } else {
            alert(data.error);
        }
    });

    window.eliminarCategoria = async (id) => {
        if (!confirm('¿Seguro que deseas eliminar esta categoría?')) return;
        const res = await fetch(`${API_URL}/categorias/${id}`, fetchConfig('DELETE'));
        const data = await res.json();
        if (res.ok) {
            cargarTodo();
        } else {
            alert(data.error);
        }
    };

    // 4. Gestión de Productos (CRUD y Filtros)
    async function cargarProductos() {
        const busqueda = document.getElementById('filtro-busqueda').value;
        const categoria_id = document.getElementById('filtro-categoria').value;
        const stock_bajo = document.getElementById('filtro-stock').value;

        const query = new URLSearchParams({ busqueda, categoria_id, stock_bajo }).toString();
        const res = await fetch(`${API_URL}/productos?${query}`, fetchConfig());
        const productos = await res.json();

        const tbody = document.getElementById('tabla-productos');
        tbody.innerHTML = '';

        productos.forEach(p => {
            const claseStock = p.cantidad <= 5 ? 'stock-bajo' : '';
            tbody.innerHTML += `
                <tr class="${claseStock}">
                    <td>${p.nombre}</td>
                    <td>${p.categoria_nombre}</td>
                    <td>$${Number(p.precio_compra).toFixed(2)}</td>
                    <td>$${Number(p.precio_venta).toFixed(2)}</td>
                    <td>${p.cantidad}</td>
                    <td>
                        <button class="btn-warning" onclick='prepararEdicion(${JSON.stringify(p)})'>Editar</button>
                        <button class="btn-danger" onclick="eliminarProducto(${p.id})">Eliminar</button>
                    </td>
                </tr>
            `;
        });
    }

    document.getElementById('btn-filtrar').addEventListener('click', cargarProductos);

    document.getElementById('form-producto').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('prod-id').value;
        const payload = {
            nombre: document.getElementById('prod-nombre').value,
            descripcion: document.getElementById('prod-descripcion').value,
            categoria_id: document.getElementById('prod-categoria').value,
            precio_compra: parseFloat(document.getElementById('prod-compra').value),
            precio_venta: parseFloat(document.getElementById('prod-venta').value),
            cantidad: parseInt(document.getElementById('prod-cantidad').value)
        };

        // Validación en cliente
        if (payload.cantidad < 0 || payload.precio_venta <= 0 || payload.precio_compra < 0) {
            return alert('Verifica que la cantidad no sea negativa y el precio de venta sea mayor a 0.');
        }

        const url = id ? `${API_URL}/productos/${id}` : `${API_URL}/productos`;
        const method = id ? 'PUT' : 'POST';

        const res = await fetch(url, fetchConfig(method, payload));
        const data = await res.json();

        if (res.ok) {
            resetearFormularioProducto();
            cargarTodo();
        } else {
            alert(data.error);
        }
    });

    window.prepararEdicion = (producto) => {
        document.getElementById('titulo-form-producto').textContent = 'Editar Producto';
        document.getElementById('prod-id').value = producto.id;
        document.getElementById('prod-nombre').value = producto.nombre;
        document.getElementById('prod-descripcion').value = producto.descripcion || '';
        document.getElementById('prod-categoria').value = producto.categoria_id;
        document.getElementById('prod-compra').value = producto.precio_compra;
        document.getElementById('prod-venta').value = producto.precio_venta;
        document.getElementById('prod-cantidad').value = producto.cantidad;

        document.getElementById('btn-guardar-prod').textContent = 'Actualizar Producto';
        document.getElementById('btn-cancelar-edicion').classList.remove('oculto');
    };

    function resetearFormularioProducto() {
        document.getElementById('form-producto').reset();
        document.getElementById('prod-id').value = '';
        document.getElementById('titulo-form-producto').textContent = 'Registrar Producto';
        document.getElementById('btn-guardar-prod').textContent = 'Guardar Producto';
        document.getElementById('btn-cancelar-edicion').classList.add('oculto');
    }

    document.getElementById('btn-cancelar-edicion').addEventListener('click', resetearFormularioProducto);

    window.eliminarProducto = async (id) => {
        if (!confirm('¿Eliminar este producto del inventario?')) return;
        const res = await fetch(`${API_URL}/productos/${id}`, fetchConfig('DELETE'));
        if (res.ok) cargarTodo();
    };

    // 5. Cerrar Sesión
    document.getElementById('btn-logout').addEventListener('click', async () => {
        await fetch(`${API_URL}/logout`, fetchConfig('POST'));
        window.location.href = 'index.html';
    });

    verificarAcceso();
}