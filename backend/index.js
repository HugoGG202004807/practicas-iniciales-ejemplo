import express from "express";
import mysql from "mysql2/promise";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcrypt";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());


const pool = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASS || "semanasanta",
    database: process.env.DB_NAME || "practica4",
    waitForConnections: true,
    connectionLimit: 10
});


//------------------------ Endopoints Cursos ------------------------//

app.post("/usuarios/register", async (req, res) => {
    try {
        const { registro_academico, nombres, apellidos, correo, contrasena } = req.body;
        const hashed = await bcrypt.hash(contrasena, 10);

        await pool.query(
            "INSERT INTO Usuarios (registro_academico, nombres, apellidos, correo, contrasena) VALUES (?, ?, ?, ?, ?)",
            [registro_academico, nombres, apellidos, correo, hashed]
        );

        res.status(201).json({ message: "Usuario registrado con éxito" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post("/usuarios/login", async (req, res) => {
    try {
        const { correo, contrasena } = req.body;
        const [rows] = await pool.query("SELECT * FROM Usuarios WHERE correo = ?", [correo]);

        if (rows.length === 0) return res.status(404).json({ error: "Usuario no encontrado" });

        const usuario = rows[0];
        const match = await bcrypt.compare(contrasena, usuario.contrasena);
        if (!match) return res.status(401).json({ error: "Contraseña incorrecta" });

        res.json({ message: "Login exitoso" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get("/verPerfil/:id", async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT id_usuario, registro_academico, nombres, apellidos, correo FROM Usuarios WHERE id_usuario = ?", [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: "Usuario no encontrado" });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put("/usuarios/updateUser/:id", async (req, res) => {
    try {
        const { nombres, apellidos, correo } = req.body;
        await pool.query(
            "UPDATE Usuarios SET nombres = ?, apellidos = ?, correo = ? WHERE id_usuario = ?",
            [nombres, apellidos, correo, req.params.id]
        );
        res.json({ message: "Perfil actualizado" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post("/usuarios/recuperar", async (req, res) => {
    try {
        const { registro_academico, correo, nuevaContrasena } = req.body;
        const [rows] = await pool.query("SELECT * FROM Usuarios WHERE registro_academico = ? AND correo = ?", [registro_academico, correo]);

        if (rows.length === 0) return res.status(404).json({ error: "Datos incorrectos" });

        const hashed = await bcrypt.hash(nuevaContrasena, 10);
        await pool.query("UPDATE Usuarios SET contrasena = ? WHERE id_usuario = ?", [hashed, rows[0].id_usuario]);

        res.json({ message: "Contraseña actualizada con éxito" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


//------------------------ Endopoints publicaciones ------------------------//

// postear una publicacion
app.post("/publicaciones/crearPublicacion", async (req, res) => {
    try {
        const { id_usuario, id_curso, id_profesor, mensaje } = req.body;

        if (!id_usuario || !mensaje) {
            return res.status(400).json({ error: "Faltan datos obligatorios" });
        }

        await pool.query(
            "INSERT INTO Publicaciones (id_usuario, id_curso, id_profesor, mensaje) VALUES (?, ?, ?, ?)",
            [id_usuario, id_curso || null, id_profesor || null, mensaje]
        );
        res.status(201).json({ message: "Publicación creada con éxito" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }

});


app.get("/publicaciones/obtenerPublicaciones", async (req, res) => {
    try {
        const [rows] = await pool.query(`            
            SELECT p.id_publicacion, p.mensaje, p.fecha_creacion,
            u.nombres as estudiante, c.nombre_curso, pr.nombres AS profesor
            from Publicaciones p
            JOIN Usuarios u ON p.id_usuario= u.id_usuario
            LEFT JOIN Cursos c on p.id_curso = c.id_curso
            LEFT JOIN Profesores pr on p.id_profesor= pr.id_profesor
            ORDER BY p.fecha_creacion DESC ;    `, [req.params.id]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// obtener publicacion por curso
app.get("/publicaciones/curso/:id_curso", async (req, res) => {
    try {
        const [rows] = await pool.query(`            
            SELECT p.id_publicacion, p.mensaje, p.fecha_creacion,
       u.nombres as estudiante, c.nombre_curso, pr.nombres AS profesor
       from Publicaciones p
JOIN Usuarios u ON p.id_usuario= u.id_usuario
LEFT JOIN Cursos c on p.id_curso = c.id_curso
LEFT JOIN Profesores pr on p.id_profesor= pr.id_profesor
       where p.id_curso = ?
ORDER BY p.fecha_creacion DESC `, [req.params.id_curso]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// obtener publicacion por profesor
app.get("/publicaciones/profesor/:id_profesor", async (req, res) => {
    try {
        const [rows] = await pool.query(`            
            SELECT p.id_publicacion, p.mensaje, p.fecha_creacion,
       u.nombres as estudiante, c.nombre_curso, pr.nombres AS profesor
       from Publicaciones p
JOIN Usuarios u ON p.id_usuario= u.id_usuario
LEFT JOIN Cursos c on p.id_curso = c.id_curso
LEFT JOIN Profesores pr on p.id_profesor= pr.id_profesor
       where p.id_profesor = ?
ORDER BY p.fecha_creacion DESC `, [req.params.id_profesor]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// post comentario
app.post("/comentarios/crearComentario", async (req, res) => {
    try {
        const { id_publicacion, id_usuario, mensaje } = req.body;

        if (!id_publicacion || !id_usuario || !mensaje) {
            return res.status(400).json({ error: "Faltan datos obligatorios" });
        }

        await pool.query(
            "INSERT INTO Comentarios (id_publicacion, id_usuario, mensaje) VALUES (?, ?, ?)",
            [id_publicacion, id_usuario, mensaje]
        );
        res.status(201).json({ message: "Comentario creado con éxito" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});




// Iniciar el servidor---------------------------------------------------------------//

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
