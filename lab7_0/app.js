const express = require('express');
const app = express();
const port = 44444;
const mongoose = require('mongoose');


app.use(express.json());

const productRoutes = require('./routes/product');
const MONGODB_URI = "mongodb://127.0.0.1:27017/newdb_2025_14k2_musial";

app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    next();
});

app.use('/product', productRoutes);

(async () => {
    try {
        await mongoose.connect(MONGODB_URI, {});
        app.listen(port, () => {
            console.log(`Server is running on http://localhost:${port}`);
        });
    } catch (err) {
        console.log('Failed to connect to MongoDB', err);
    }
})();