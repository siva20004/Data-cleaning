const fs = require('fs');
const path = require('path');
const Dataset = require('../models/Dataset');
const DataCleaningService = require('../services/DataCleaningService');

// @desc    Upload a new dataset
// @route   POST /api/dataset/upload
// @access  Private
const uploadDataset = async (req, res, next) => {
    try {
        if (!req.file) {
            res.status(400);
            throw new Error('Please upload a file');
        }

        const dataset = await Dataset.create({
            userId: req.user._id,
            originalFileName: req.file.filename,
        });

        res.status(201).json(dataset);
    } catch (error) {
        next(error);
    }
};

// @desc    Analyze a dataset
// @route   POST /api/dataset/analyze/:id
// @access  Private
const analyzeDataset = async (req, res, next) => {
    try {
        const dataset = await Dataset.findById(req.params.id);

        if (!dataset || dataset.userId.toString() !== req.user._id.toString()) {
            res.status(404);
            throw new Error('Dataset not found or unauthorized');
        }

        const filePath = path.join(__dirname, '../../uploads/', dataset.originalFileName);
        if (!fs.existsSync(filePath)) {
            res.status(404);
            throw new Error('File not found on server');
        }

        const analysis = await DataCleaningService.analyze(filePath);

        // Check if fully clean
        const isClean = analysis.nullCount === 0 && analysis.duplicateCount === 0 && analysis.formattingIssues === 0;

        res.json({
            ...analysis,
            isAlreadyClean: isClean
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Clean a dataset based on options
// @route   POST /api/dataset/clean/:id
// @access  Private
const cleanDataset = async (req, res, next) => {
    try {
        const { options } = req.body;
        const dataset = await Dataset.findById(req.params.id);

        if (!dataset || dataset.userId.toString() !== req.user._id.toString()) {
            res.status(404);
            throw new Error('Dataset not found or unauthorized');
        }

        const filePath = path.join(__dirname, '../../uploads/', dataset.originalFileName);
        const cleanedFileName = `cleaned-${Date.now()}-${dataset.originalFileName}`;
        const cleanedFilePath = path.join(__dirname, '../../uploads/', cleanedFileName);

        const result = await DataCleaningService.clean(filePath, cleanedFilePath, options);

        // Update dataset record
        dataset.cleanedFileName = cleanedFileName;
        dataset.cleaningOptions = options;
        dataset.stats = {
            rowsBefore: result.rowsBefore,
            rowsAfter: result.rowsAfter,
            colsBefore: result.colsBefore,
            colsAfter: result.colsAfter,
            nullsRemoved: result.nullsRemoved,
            duplicatesRemoved: result.duplicatesRemoved,
        };

        await dataset.save();

        res.json({
            dataset,
            preview: result.preview
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all datasets for user
// @route   GET /api/dataset/list
// @access  Private
const getDatasets = async (req, res, next) => {
    try {
        const datasets = await Dataset.find({ userId: req.user._id }).sort({ createdAt: -1 });
        res.json(datasets);
    } catch (error) {
        next(error);
    }
};

// @desc    Get dataset by ID
// @route   GET /api/dataset/:id
// @access  Private
const getDatasetById = async (req, res, next) => {
    try {
        const dataset = await Dataset.findById(req.params.id);
        if (!dataset || dataset.userId.toString() !== req.user._id.toString()) {
            res.status(404);
            throw new Error('Dataset not found or unauthorized');
        }

        // Get preview of data
        const filePath = path.join(__dirname, '../../uploads/', dataset.cleanedFileName || dataset.originalFileName);
        const preview = await DataCleaningService.getPreview(filePath);

        res.json({ dataset, preview });
    } catch (error) {
        next(error);
    }
};

// @desc    Download dataset
// @route   GET /api/dataset/download/:id
// @access  Private
const downloadDataset = async (req, res, next) => {
    try {
        const dataset = await Dataset.findById(req.params.id);
        if (!dataset || dataset.userId.toString() !== req.user._id.toString()) {
            res.status(404);
            throw new Error('Dataset not found or unauthorized');
        }

        const fileName = dataset.cleanedFileName || dataset.originalFileName;
        const filePath = path.join(__dirname, '../../uploads/', fileName);

        res.download(filePath, `download-${dataset.originalFileName}`);
    } catch (error) {
        next(error);
    }
};

module.exports = {
    uploadDataset,
    analyzeDataset,
    cleanDataset,
    getDatasets,
    getDatasetById,
    downloadDataset,
};
