const db = require('../config/db');

class InventarioModel {
    // --- USUARIOS ---
    static async crearUsuario(nombre, correo, passwordHash) {
        const [result] = await db.query(
            'INSERT INTO usuarios (nombre, correo, password) VALUES (?, ?, ?)',
            [nombre, correo, passwordHash]
        );
        return result.insertId;
    }

    static async buscarUsuarioPorCorreo(correo) {
        const [rows] = await db.query('SELECT * FROM usuarios WHERE correo = ?', [correo]);
        return rows[0];
    }

    // --- CATEGORÍAS ---
    static async obtenerCategorias() {
        const [rows] = await db.query('SELECT * FROM categorias ORDER BY id DESC');
        return rows;
    }

    static async crearCategoria(nombre, descripcion) {
        const [result] = await db.query(
            'INSERT INTO categorias (nombre, descripcion) VALUES (?, ?)',
            [nombre, descripcion]
        );
        return result.insertId;
    }

    static async contarProductosPorCategoria(categoriaId) {
        const [rows] = await db.query(
            'SELECT COUNT(*) AS total FROM productos WHERE categoria_id = ?',
            [categoriaId]
        );
        return rows[0].total;
    }

    static async eliminarCategoria(id) {
        const [result] = await db.query('DELETE FROM categorias WHERE id = ?', [id]);
        return result.affectedRows;
    }

    // --- PRODUCTOS ---
    static async obtenerProductos(busqueda = '', categoriaId = '', stockBajo = false) {
        let query = `
            SELECT p.*, c.nombre AS categoria_nombre 
            FROM productos p 
            INNER JOIN categorias c ON p.categoria_id = c.id 
            WHERE 1=1
        `;
        const params = [];

        if (busqueda) {
            query += ' AND p.nombre LIKE ?';
            params.push(`%${busqueda}%`);
        }
        if (categoriaId) {
            query += ' AND p.categoria_id = ?';
            params.push(categoriaId);
        }
        if (stockBajo === 'true') {
            query += ' AND p.cantidad <= 5';
        }

        query += ' ORDER BY p.id DESC';
        const [rows] = await db.query(query, params);
        return rows;
    }

    static async crearProducto(datos) {
        const { nombre, descripcion, categoria_id, precio_compra, precio_venta, cantidad } = datos;
        const [result] = await db.query(
            'INSERT INTO productos (nombre, descripcion, categoria_id, precio_compra, precio_venta, cantidad) VALUES (?, ?, ?, ?, ?, ?)',
            [nombre, descripcion, categoria_id, precio_compra, precio_venta, cantidad]
        );
        return result.insertId;
    }

    static async actualizarProducto(id, datos) {
        const { nombre, descripcion, categoria_id, precio_compra, precio_venta, cantidad } = datos;
        const [result] = await db.query(
            'UPDATE productos SET nombre=?, descripcion=?, categoria_id=?, precio_compra=?, precio_venta=?, cantidad=? WHERE id=?',
            [nombre, descripcion, categoria_id, precio_compra, precio_venta, cantidad, id]
        );
        return result.affectedRows;
    }

    static async eliminarProducto(id) {
        const [result] = await db.query('DELETE FROM productos WHERE id = ?', [id]);
        return result.affectedRows;
    }

    // --- DASHBOARD ---
    static async obtenerResumen() {
        const [[{ totalProductos }]] = await db.query('SELECT COUNT(*) AS totalProductos FROM productos');
        const [[{ stockBajo }]] = await db.query('SELECT COUNT(*) AS stockBajo FROM productos WHERE cantidad <= 5');
        const [[{ totalCategorias }]] = await db.query('SELECT COUNT(*) AS totalCategorias FROM categorias');
        return { totalProductos, stockBajo, totalCategorias };
    }
}

module.exports = InventarioModel;