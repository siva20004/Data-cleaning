const mongoose = require('mongoose');

const datasetSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        originalFileName: {
            type: String,
            required: true,
        },
        cleanedFileName: {
            type: String,
            default: null,
        },
        cleaningOptions: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },
        stats: {
            rowsBefore: { type: Number, default: 0 },
            rowsAfter: { type: Number, default: 0 },
            colsBefore: { type: Number, default: 0 },
            colsAfter: { type: Number, default: 0 },
            nullsRemoved: { type: Number, default: 0 },
            duplicatesRemoved: { type: Number, default: 0 },
        },
        uploadDate: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Dataset', datasetSchema);
