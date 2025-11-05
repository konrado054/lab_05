const Product = require('../models/product');

exports.getProducts = async (req, res, next) => {
    try {
        const products = await Product.find().lean();
        if (!products || products.length === 0) {
            return res.status(404).json({ message: 'No products found' });
        }
        res.status(200).json(products);
    } catch (err) {
        next(err);
    }
};

exports.addProduct = async (req, res, next) => {
    try {
        const name = req.body.name;
        const description = req.body.desc ?? req.body.description ?? '';
        const price = Number(req.body.price);
        const id = Number(req.body.id);

        if (!name || Number.isNaN(price) || Number.isNaN(id)) {
            return res.status(400).json({ message: 'Invalid product data' });
        }

        const existing = await Product.findOne({ id });
        if (existing) {
            return res.status(409).json({ message: `Product with id${id} already exists` });
        }

        const newp = await Product.create({ name, description, price, id });
        return res.status(201).json({
            message: `Product with id${newp.id} added successfully`,
            product: newp.toJSON()
        });
    } catch (err) {
        // obsługa konfliktu unikalnego indeksu
        if (err && err.code === 11000) {
            return res.status(409).json({ message: 'Product id conflict' });
        }
        next(err);
    }
};

exports.updateSingleProduct = async (req, res, next) => {
    try {
        const id = Number(req.params.productId);
        if (Number.isNaN(id)) return res.status(400).json({ message: 'Invalid id' });

        const updates = {};
        if (req.body.name) updates.name = req.body.name;
        if (req.body.desc) updates.description = req.body.desc;
        if (req.body.price !== undefined) {
            const p = Number(req.body.price);
            if (Number.isNaN(p)) return res.status(400).json({ message: 'Invalid price' });
            updates.price = p;
        }

        const updated = await Product.findOneAndUpdate({ id }, { $set: updates }, { new: true });
        if (!updated) return res.status(404).json({ message: `Product id=${id} not found` });

        res.status(200).json({
            message: `Product with id${updated.id} updated!`,
            product: updated.toJSON()
        });
    } catch (err) {
        next(err);
    }
};

exports.getSingleProduct = async (req, res, next) => {
    try {
        const id = Number(req.params.productId);
        if (Number.isNaN(id)) return res.status(400).json({ message: 'Invalid id' });

        const prod = await Product.findOne({ id }).lean();
        if (!prod) return res.status(404).json({ message: `Product id=${id} not found` });

        res.status(200).json(prod);
    } catch (err) {
        next(err);
    }
};

exports.deleteSingleProduct = async (req, res, next) => {
    try {
        const id = Number(req.params.productId);
        if (Number.isNaN(id)) return res.status(400).json({ message: 'Invalid id' });

        const deleted = await Product.findOneAndDelete({ id });
        if (!deleted) return res.status(404).json({ message: `Product id=${id} not found` });

        res.status(200).json({ message: `Product with id${id} deleted successfully`, product: deleted.toJSON() });
    } catch (err) {
        next(err);
    }
};
