const express = require('express');
const router = express.Router();
const InventarioController = require('../controlador/inventarioController');

// Rutas de Autenticación y Sesión
router.post('/api/registro', InventarioController.registrar);
router.post('/api/login', InventarioController.login);
router.post('/api/logout', InventarioController.logout);
router.get('/api/sesion', InventarioController.obtenerSesion);

// Ruta de Panel Principal
router.get('/api/dashboard', InventarioController.dashboard);

// Rutas de Categorías
router.get('/api/categorias', InventarioController.listarCategorias);
router.post('/api/categorias', InventarioController.crearCategoria);
router.delete('/api/categorias/:id', InventarioController.eliminarCategoria);

// Rutas de Productos
router.get('/api/productos', InventarioController.listarProductos);
router.post('/api/productos', InventarioController.crearProducto);
router.put('/api/productos/:id', InventarioController.actualizarProducto);
router.delete('/api/productos/:id', InventarioController.eliminarProducto);

module.exports = router;