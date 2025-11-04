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
const META_FILE = path.join(videosFolder, 'metadata.json');

function readMetadata() {
  try {
    if (!fs.existsSync(META_FILE)) return {};
    const raw = fs.readFileSync(META_FILE, 'utf8');
    return JSON.parse(raw || '{}');
  } catch (e) {
    console.warn('No se pudo leer metadata.json', e);
    return {};
  }
}

function writeMetadata(meta) {
  try {
    fs.writeFileSync(META_FILE, JSON.stringify(meta, null, 2), 'utf8');
  } catch (e) {
    console.error('Error escribiendo metadata.json', e);
  }
}

// Configuración de subida
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, videosFolder),
  filename: (req, file, cb) => {
    // Generar nombre seguro con timestamp para evitar colisiones
    const safeName = Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9.\-\_]/g, '_');
    cb(null, safeName);
  }
});
const upload = multer({ storage });

// Ruta para subir videos
app.post('/upload', upload.single('video'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });

  const filename = req.file.filename;
  const fileUrl = `/videos/${encodeURIComponent(filename)}`;

  const title = req.body.title || req.file.originalname;
  const genre = req.body.genre || 'Sin clasificar';
  const videoType = req.body.type || req.body.videoType || 'Video Adicional';

  const meta = readMetadata();
  meta[filename] = { title, genre, videoType, originalName: req.file.originalname };
  writeMetadata(meta);

  res.json({ name: filename, url: fileUrl, title, genre, videoType });
});

// Ruta para listar videos
app.get('/videos', (req, res) => {
  fs.readdir(videosFolder, (err, files) => {
    if (err) return res.status(500).json({ error: 'Error al leer videos' });
    const meta = readMetadata();
    const list = files
      .filter(f => f !== path.basename(META_FILE))
      .map(f => ({
        name: f,
        url: `/videos/${f}`,
        title: (meta[f] && meta[f].title) || f,
        genre: (meta[f] && meta[f].genre) || 'Sin clasificar',
        videoType: (meta[f] && meta[f].videoType) || 'Video Adicional',
        originalName: meta[f] && meta[f].originalName
      }));
    res.json(list);
  });
});

// Ruta para borrar videos
app.delete('/videos/:name', (req, res) => {
  const filePath = path.join(videosFolder, req.params.name);
  fs.unlink(filePath, err => {
    if (err) return res.status(404).json({ success: false });
    try {
      const meta = readMetadata();
      if (meta[req.params.name]) {
        delete meta[req.params.name];
        writeMetadata(meta);
      }
    } catch (e) { /* ignore */ }
    res.json({ success: true });
  });
});

// Inicia el servidor
const PORT = 5501;
app.listen(PORT, () => console.log(`Servidor corriendo en http://localhost:${PORT}`));
