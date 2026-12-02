const express = require('express');
const session = require('express-session');
const path = require('path');
const crypto = require('crypto');
const appRoutes = require('./routes/appRoutes');

const app = express();
const PORT = 3000;

app.use(express.json());

// Configuración de sesiones
app.use(session({
    secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false,
        httpOnly: true,
        maxAge: 1000 * 60 * 60 * 2 // 2 horas
    }
}));

// Servir los archivos estáticos del Frontend separado
app.use(express.static(path.join(__dirname, '../frontend')));

// Uso del único router (rutas /api/...)
app.use('/', appRoutes);

app.listen(PORT, () => {
    console.log(`Proyecto completo corriendo en http://localhost:${PORT}`);
});