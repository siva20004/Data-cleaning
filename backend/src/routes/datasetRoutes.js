const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { protect } = require('../middleware/authMiddleware');
const {
    uploadDataset,
    analyzeDataset,
    cleanDataset,
    getDatasets,
    getDatasetById,
    downloadDataset,
} = require('../controllers/datasetController');

// Multer config
const storage = multer.diskStorage({
    destination(req, file, cb) {
        cb(null, 'uploads/');
    },
    filename(req, file, cb) {
        cb(
            null,
            `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`
        );
    },
});

const upload = multer({
    storage,
    fileFilter: function (req, file, cb) {
        if (file.mimetype === 'text/csv' || path.extname(file.originalname).toLowerCase() === '.csv') {
            return cb(null, true);
        }
        cb(new Error('Error: Only CSV files are allowed!'));
    },
});

router.route('/upload').post(protect, upload.single('file'), uploadDataset);
router.route('/analyze/:id').post(protect, analyzeDataset);
router.route('/clean/:id').post(protect, cleanDataset);
router.route('/list').get(protect, getDatasets);
router.route('/:id').get(protect, getDatasetById);
router.route('/download/:id').get(protect, downloadDataset);

module.exports = router;
