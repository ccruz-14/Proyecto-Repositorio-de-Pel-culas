//Importación y conexión con la BD en Mongo
const express = require("express");
const mongoose = require("mongoose");
const session = require("express-session");

const app = express(); // Middleware
app.use(express.json());
app.use(express.static("public"));

app.use(session({
    secret: "peliculas_secret_123",
    resave: false,
    saveUninitialized: true
}));

// Conectamos Node.js con el motor de MongoDB en el puerto estándar 27017
mongoose.connect("mongodb://127.0.0.1:27017/peliculasBD");

// SEGURIDAD, reemplaza los signos y símbolos más comunes de inyección de código.
function limpiar(texto) {
    if (!texto) return "";
    return texto.toString()
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\$/g, "")
        .replace(/{/g, "")
        .replace(/}/g, "")
        .trim();
}

// Muestra la misma forma que los documentos de la base de datos.
const Pelicula = mongoose.model("pelis", {
    nombre: String,
    anio: Number,
    director: String,
    actores: [String],
    imagen: String,
    sinopsis: String,
    creador: String 
});

const Usuario = mongoose.model("usuarios", {
    username: String,
    password: String,
    role: String,
    favoritas: Array
});

// BUSCADOR.
// $or es para que considere la búsqueda en nombre O director O actores,
// y también se busca por año con !isNaN(buscar).
// se usó $regex para hacer busquedas parciales. 
app.get("/peliculas", async (req, res) => {
    const buscar = limpiar(req.query.buscar || "");
    let filtro = {};
    if (buscar) {
        filtro = {
            $or: [
                { nombre: { $regex: buscar, $options: "i" } },
                { director: { $regex: buscar, $options: "i" } },
                { actores: { $elemMatch: { $regex: buscar, $options: "i" } } }
            ]
        };
        if (!isNaN(buscar)) filtro.$or.push({ anio: Number(buscar) });
    }
    const datos = await Pelicula.find(filtro);
    res.json(datos);
});

// Agregar/Editar películas. Recibe datos del formulario y
// se vincula cada película con su creador, para asegurar permisos de edición.
app.post("/agregarPelicula", async (req, res) => {
    await Pelicula.create({
        nombre: limpiar(req.body.nombre),
        anio: Number(req.body.anio),
        director: limpiar(req.body.director),
        imagen: limpiar(req.body.imagen),
        sinopsis: limpiar(req.body.sinopsis),
        actores: req.body.actores.map(x => limpiar(x)),
        creador: req.body.creador
    });
    res.json({ mensaje: "ok" });
});

// Edición de pelis, se busca registro ya existente en la BD 
// y se sobrescribe la info.
// ** NO se puede editar el creador.
app.put("/editar/:id", async (req, res) => {
    await Pelicula.findByIdAndUpdate(req.params.id, {
        nombre: limpiar(req.body.nombre),
        anio: Number(req.body.anio),
        director: limpiar(req.body.director),
        imagen: limpiar(req.body.imagen),
        sinopsis: limpiar(req.body.sinopsis),
        actores: req.body.actores.map(x => limpiar(x))
    });
    res.json({ mensaje: "ok" });
});

// Eliminación de peli, con validación de roles.
app.delete("/eliminar/:id/:solicitante", async (req, res) => {
    try {
        const peliId = req.params.id;
        const nombreSolicitante = req.params.solicitante;

        const peli = await Pelicula.findById(peliId);
        const user = await Usuario.findOne({ username: nombreSolicitante });

        //Busca primero la existencia de la peli o la validación del usuario.
        if (!peli || !user) {
            return res.status(404).json({ mensaje: "No encontrado" });
        }

       //dependiendo del rol, se permite eliminar las pelis.
        if (user.role === "admin" || peli.creador === user.username) {
            await Pelicula.findByIdAndDelete(peliId);
            res.json({ mensaje: "ok" });
        } else {
            res.status(403).json({ mensaje: "No tienes permiso" });
        }
    } catch (e) {
        res.status(500).json({ mensaje: "Error de servidor" });
    }
});

// Login 
app.post("/login", async (req, res) => {
    const user = await Usuario.findOne({ 
        username: limpiar(req.body.username), 
        password: limpiar(req.body.password) 
    });
    if (user) {
        req.session.user = user;
        res.json(user);
    } else { res.json({ mensaje: "incorrecto" }); }
});


//Agregar favoritas de usuario, CON límite de 5.
app.post("/agregarFavorita", async (req, res) => {
    const user = await Usuario.findOne({ username: req.body.username });
    if (user.favoritas.length >= 5) return res.json({ mensaje: "limite" });
    user.favoritas.push(req.body.pelicula);
    await user.save();
    res.json({ mensaje: "ok" });
});

app.get("/favoritas/:user", async (req, res) => {
    const user = await Usuario.findOne({ username: req.params.user });
    res.json(user ? user.favoritas : []);
});

app.post("/eliminarFavorita", async (req, res) => {
    const user = await Usuario.findOne({ username: req.body.username });
    user.favoritas.splice(req.body.posicion, 1);
    await user.save();
    res.json({ mensaje: "ok" });
});

app.listen(3000, '0.0.0.0', () => {
  console.log("Servidor iniciado en el puerto 3000");
});