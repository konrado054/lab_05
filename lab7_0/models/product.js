const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: { 
        type: String, 
        required: true },

    description: { 
        type: String, 
        default: '',
        required: true},

    price: {
        type: Number,
        required: true },

    id: { 
        type: Number, 
        required: true, 
        unique: true, 
        index: true },

    time: { 
        type: String, 
        default: () => new Date().toISOString() }
}, 
    {
        collection: 'products',
        versionKey: false
    });



module.exports = mongoose.model('Product', productSchema);
