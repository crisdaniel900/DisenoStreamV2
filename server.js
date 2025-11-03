const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.static(__dirname)); // sirve index.html y demás archivos

// Carpeta de videos
const videosFolder = path.join(__dirname, 'videos');
if (!fs.existsSync(videosFolder)) fs.mkdirSync(videosFolder);

// Configuración de subida
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, videosFolder),
  filename: (req, file, cb) => cb(null, file.originalname)
});
const upload = multer({ storage });

// Ruta para subir videos
app.post('/upload', upload.single('video'), (req, res) => {
  res.json({ url: `/videos/${req.file.filename}` });
});

// Ruta para listar videos
app.get('/videos', (req, res) => {
  fs.readdir(videosFolder, (err, files) => {
    if (err) return res.status(500).json({ error: 'Error al leer videos' });
    const list = files.map(f => ({ name: f, url: `/videos/${f}` }));
    res.json(list);
  });
});

// Ruta para borrar videos
app.delete('/videos/:name', (req, res) => {
  const filePath = path.join(videosFolder, req.params.name);
  fs.unlink(filePath, err => {
    if (err) return res.status(404).json({ success: false });
    res.json({ success: true });
  });
});

// Inicia el servidor
const PORT = 5501;
app.listen(PORT, () => console.log(`Servidor corriendo en http://localhost:${PORT}`));
