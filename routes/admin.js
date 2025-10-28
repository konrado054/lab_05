const express = require('express');
const {check, body} = require("express-validator");

const adminController = require('../controllers/admin');

const router = express.Router();

router.get('/products', adminController.checkIsLogged, adminController.getProducts);

router.get('/add-product', adminController.checkIsLogged, adminController.getAddProduct );

router.post('/add-product', [
    body('title')
        .isString()
        .trim()
        .isLength({ min: 3 })
        .withMessage('Title must be at least 3 characters long.'),
    body('price')
        .isFloat()
        .withMessage('Price must be a valid number.'),
    body('description')
        .isString()
        .trim()
        .isLength({ min: 5, max: 400 })
        .withMessage('Description must be between 5 and 400 characters long.')
],adminController.checkIsLogged, adminController.postAddProduct );

router.get('/edit-product/:productId', adminController.checkIsLogged, adminController.getEditProduct);

router.post('/edit-product',[
    body('title')
        .isString()
        .trim()
        .isLength({ min: 3 })
        .withMessage('Title must be at least 3 characters long.'),
    body('price')
        .isFloat()
        .withMessage('Price must be a valid number.'),
    body('description')
        .isString()
        .trim()
        .isLength({ min: 5, max: 400 })
        .withMessage('Description must be between 5 and 400 characters long.')
], adminController.checkIsLogged,  adminController.postEditProduct );
    
router.delete('/product/:productId', adminController.checkIsLogged, adminController.deleteProduct);

module.exports = router;
