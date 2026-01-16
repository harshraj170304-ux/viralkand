const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// ADMIN SECRET KEY - Change this to your own secret!
const ADMIN_SECRET = 'viralkand-admin-2025';

// Middleware
app.use(cors());
app.use(express.json());

// Static files
app.use(express.static(path.join(__dirname, '../src')));
app.use('/videos', express.static(path.join(__dirname, '../public/videos')));

// Video storage configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = path.join(__dirname, '../public/videos');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, uniqueName + ext);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 500 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('video/')) {
            cb(null, true);
        } else {
            cb(new Error('Only video files are allowed'));
        }
    }
});

// Video metadata storage
const metadataPath = path.join(__dirname, '../public/videos/metadata.json');

function getMetadata() {
    if (fs.existsSync(metadataPath)) {
        return JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
    }
    return [];
}

function saveMetadata(data) {
    fs.writeFileSync(metadataPath, JSON.stringify(data, null, 2));
}

// Admin authentication middleware
function requireAdmin(req, res, next) {
    const adminKey = req.headers['x-admin-key'] || req.query.adminKey;
    if (adminKey === ADMIN_SECRET) {
        next();
    } else {
        res.status(403).json({ error: 'Admin access required' });
    }
}

// API Routes
app.get('/api/videos', (req, res) => {
    const videos = getMetadata();
    res.json(videos);
});

// Check if user is admin
app.get('/api/admin/check', (req, res) => {
    const adminKey = req.headers['x-admin-key'] || req.query.adminKey;
    res.json({ isAdmin: adminKey === ADMIN_SECRET });
});

// Protected upload route - Admin only
app.post('/api/upload', requireAdmin, upload.single('video'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No video file provided' });
        }

        const videos = getMetadata();
        const newVideo = {
            id: Date.now(),
            title: req.body.title || 'Untitled Video',
            description: req.body.description || '',
            filename: req.file.filename,
            src: '/videos/' + req.file.filename,
            duration: '0:00',
            views: '0',
            date: 'Just now',
            uploadedAt: new Date().toISOString()
        };

        videos.unshift(newVideo);
        saveMetadata(videos);

        console.log('Video uploaded:', newVideo.title);
        res.json({ success: true, video: newVideo });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: 'Upload failed' });
    }
});

// Protected delete route - Admin only
app.delete('/api/videos/:id', requireAdmin, (req, res) => {
    try {
        const id = parseInt(req.params.id);
        let videos = getMetadata();
        const video = videos.find(v => v.id === id);
        
        if (video) {
            const filePath = path.join(__dirname, '../public/videos', video.filename);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
            videos = videos.filter(v => v.id !== id);
            saveMetadata(videos);
            res.json({ success: true });
        } else {
            res.status(404).json({ error: 'Video not found' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Delete failed' });
    }
});

// Admin page
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, '../src/admin.html'));
});

// Serve index for all other routes
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../src/index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
    console.log('VIRALKAND is running on port', PORT);
    console.log('Admin panel: http://localhost:' + PORT + '/admin?adminKey=' + ADMIN_SECRET);
});
