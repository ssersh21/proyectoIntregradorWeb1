const bcrypt = require('bcrypt');
const InventarioModel = require('../model/InventarioModel');

class InventarioController {
    // Helper interno para verificar sesión
    static verificarSesion(req, res) {
        if (!req.session || !req.session.usuario) {
            res.status(401).json({ error: 'Acceso denegado. Inicia sesión primero.' });
            return false;
        }
        return true;
    }

    // --- AUTENTICACIÓN ---
    static async registrar(req, res) {
        try {
            const { nombre, correo, password } = req.body;
            if (!nombre || !correo || !password) {
                return res.status(400).json({ error: 'Todos los campos son obligatorios.' });
            }
            const existe = await InventarioModel.buscarUsuarioPorCorreo(correo);
            if (existe) {
                return res.status(400).json({ error: 'El correo ya está registrado.' });
            }
            const hash = await bcrypt.hash(password, 10);
            await InventarioModel.crearUsuario(nombre, correo, hash);
            res.status(201).json({ mensaje: 'Usuario registrado correctamente.' });
        } catch (error) {
            res.status(500).json({ error: 'Error al registrar usuario.' });
        }
    }

    static async login(req, res) {
        try {
            const { correo, password } = req.body;
            const usuario = await InventarioModel.buscarUsuarioPorCorreo(correo);
            if (!usuario) {
                return res.status(401).json({ error: 'Credenciales inválidas.' });
            }
            const coincide = await bcrypt.compare(password, usuario.password);
            if (!coincide) {
                return res.status(401).json({ error: 'Credenciales inválidas.' });
            }

            // Guardar variables de sesión
            req.session.usuario = {
                id: usuario.id,
                nombre: usuario.nombre,
                rol: usuario.rol
            };

            res.json({ mensaje: 'Inicio de sesión exitoso', usuario: req.session.usuario });
        } catch (error) {
            res.status(500).json({ error: 'Error en el servidor al iniciar sesión.' });
        }
    }

    static logout(req, res) {
        req.session.destroy(() => {
            res.json({ mensaje: 'Sesión cerrada correctamente.' });
        });
    }

    static obtenerSesion(req, res) {
        if (!InventarioController.verificarSesion(req, res)) return;
        res.json({ usuario: req.session.usuario });
    }

    // --- DASHBOARD ---
    static async dashboard(req, res) {
        if (!InventarioController.verificarSesion(req, res)) return;
        try {
            const resumen = await InventarioModel.obtenerResumen();
            res.json(resumen);
        } catch (error) {
            res.status(500).json({ error: 'Error al obtener datos del panel.' });
        }
    }

    // --- CATEGORÍAS ---
    static async listarCategorias(req, res) {
        if (!InventarioController.verificarSesion(req, res)) return;
        try {
            const categorias = await InventarioModel.obtenerCategorias();
            res.json(categorias);
        } catch (error) {
            res.status(500).json({ error: 'Error al listar categorías.' });
        }
    }

    static async crearCategoria(req, res) {
        if (!InventarioController.verificarSesion(req, res)) return;
        try {
            const { nombre, descripcion } = req.body;
            if (!nombre || nombre.trim() === '') {
                return res.status(400).json({ error: 'El nombre de la categoría es obligatorio.' });
            }
            await InventarioModel.crearCategoria(nombre.trim(), descripcion || '');
            res.status(201).json({ mensaje: 'Categoría creada exitosamente.' });
        } catch (error) {
            res.status(500).json({ error: 'Error al crear categoría (posible nombre duplicado).' });
        }
    }

    static async eliminarCategoria(req, res) {
        if (!InventarioController.verificarSesion(req, res)) return;
        try {
            const { id } = req.params;
            // Restricción: no eliminar categoría si tiene productos vinculados
            const productosVinculados = await InventarioModel.contarProductosPorCategoria(id);
            if (productosVinculados > 0) {
                return res.status(400).json({ 
                    error: `No se puede eliminar: existen ${productosVinculados} producto(s) vinculados a esta categoría.` 
                });
            }
            await InventarioModel.eliminarCategoria(id);
            res.json({ mensaje: 'Categoría eliminada.' });
        } catch (error) {
            res.status(500).json({ error: 'Error al eliminar categoría.' });
        }
    }

    // --- PRODUCTOS ---
    static async listarProductos(req, res) {
        if (!InventarioController.verificarSesion(req, res)) return;
        try {
            const { busqueda, categoria_id, stock_bajo } = req.query;
            const productos = await InventarioModel.obtenerProductos(busqueda, categoria_id, stock_bajo);
            res.json(productos);
        } catch (error) {
            res.status(500).json({ error: 'Error al obtener productos.' });
        }
    }

    static async crearProducto(req, res) {
        if (!InventarioController.verificarSesion(req, res)) return;
        try {
            const { nombre, descripcion, categoria_id, precio_compra, precio_venta, cantidad } = req.body;

            // Validaciones de integridad de datos
            if (!nombre || !categoria_id) {
                return res.status(400).json({ error: 'Nombre y categoría son obligatorios.' });
            }
            if (Number(cantidad) < 0) {
                return res.status(400).json({ error: 'La cantidad no puede ser negativa.' });
            }
            if (Number(precio_venta) <= 0 || Number(precio_compra) < 0) {
                return res.status(400).json({ error: 'El precio de venta debe ser mayor a 0 y compra no negativo.' });
            }

            await InventarioModel.crearProducto({
                nombre, descripcion, categoria_id, precio_compra, precio_venta, cantidad
            });
            res.status(201).json({ mensaje: 'Producto registrado correctamente.' });
        } catch (error) {
            res.status(500).json({ error: 'Error al guardar el producto.' });
        }
    }

    static async actualizarProducto(req, res) {
        if (!InventarioController.verificarSesion(req, res)) return;
        try {
            const { id } = req.params;
            const { nombre, descripcion, categoria_id, precio_compra, precio_venta, cantidad } = req.body;

            if (Number(cantidad) < 0 || Number(precio_venta) <= 0 || Number(precio_compra) < 0) {
                return res.status(400).json({ error: 'Valores numéricos inválidos en precios o cantidad.' });
            }

            await InventarioModel.actualizarProducto(id, {
                nombre, descripcion, categoria_id, precio_compra, precio_venta, cantidad
            });
            res.json({ mensaje: 'Producto actualizado correctamente.' });
        } catch (error) {
            res.status(500).json({ error: 'Error al actualizar el producto.' });
        }
    }

    static async eliminarProducto(req, res) {
        if (!InventarioController.verificarSesion(req, res)) return;
        try {
            const { id } = req.params;
            await InventarioModel.eliminarProducto(id);
            res.json({ mensaje: 'Producto eliminado correctamente.' });
        } catch (error) {
            res.status(500).json({ error: 'Error al eliminar el producto.' });
        }
    }
}

module.exports = InventarioController;