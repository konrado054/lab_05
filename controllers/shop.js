const fs = require("fs");
const path = require("path");

const Product = require("../models/product");
const Order = require("../models/order");
const courseConfig = require("../course.json");
const User = require("../models/user");
const PDFdoc = require("pdfkit")
const ITEMS_PER_PAGE = 3;


exports.getIndex = (req, res, next) => {
  res.render("shop/index", {
    pageTitle: "Market",
    path: "/",
    studyLevel: courseConfig.studyLevel,
    classesName: courseConfig.classesName,
  });
};

exports.getProducts = async (req, res, next) => {
  try{
    const page = +req.query.page || 1;
    const totalItems = await Product.find().countDocuments();
    const products = await Product.find()
        .skip((page - 1)*ITEMS_PER_PAGE)
        .limit(ITEMS_PER_PAGE);
    //console.log(products);
    res.render("shop/product-list", {
      prods: products,
      pageTitle: "Products",
      path: "/products",
      currentPage: page, hasNextPage: ITEMS_PER_PAGE * page < totalItems,
      hasPreviousPage: page > 1, nextPage: page + 1, previousPage: page - 1,
      lastPage: Math.ceil(totalItems / ITEMS_PER_PAGE),
    });
  }catch(err){
    const error = new Error(err);
    error.httpStatusCode = 500;
    return next(error);
  }
};

exports.getProduct = async (req, res, next) => {
  const prodId = req.params.productId;
  try{
    const product = await Product.findById(prodId);
    if(!product){
      throw new Error("Product does not exist.");
    }
    res.render("shop/product-detail", {
      product: product,
      pageTitle: product.title,
      path: "/products",
    });
  }catch(err){
    const error = new Error(err);
    error.httpStatusCode = 500;
    return next(error);
  }
};

exports.getCart = async (req, res, next) => {
  try{
    const user = await User.findOne({_id: req.session.user._id});
    const produser = await user.populate("cart.items.productId");
    const products = produser.cart.items;
    res.render("shop/cart", {
      path: "/cart",
      pageTitle: "Your cart",
      products: products,
    });
  }catch (err){
    const error = new Error(err);
    error.httpStatusCode = 500;
    return next(error);
  }
}

exports.postCart = async (req, res, next) => {
  const prodId = req.body.productId;
  try{
    const product = await Product.findById(prodId);
    if(!product){throw new Error("Product not found.");}
    const user = await User.findOne({_id: req.session.user._id});
    await user.addToCart(product);
    res.redirect("/cart");
  }catch (err){
    const error = new Error(err);
    error.httpStatusCode = 500;
    return next (error);
  }
}

exports.postCartDeleteProduct = async (req, res, next) => {
  const prodId = req.body.productId;
  try{
    const user = await User.findOne({_id: req.session.user._id});
    await user.removeFromCart(prodId);
    res.redirect("/cart");
  }catch (err){
    const error = new Error(err);
    error.httpStatusCode = 500;
    return next (error);
  }
}

exports.getOrders = (req, res, next) => {
  Order.find({"user.userId": req.session.user._id})
      .then((orders) => {
        res.render("shop/orders",
            {path:"/orders", pageTitle:"Orders", orders:orders});
      })
      .catch((err) =>{
        const error = new Error(err);
        error.httpStatusCode = 500;
        return next(error);
      })
}

exports.postOrder = async (req, res, next) => {
  try{
    const user = await User.findOne({_id: req.session.user._id});
    const produser = await user.populate("cart.items.productId");
    const products = produser.cart.items.map((i) => {
      return { quantity: i.quantity, product: {...i.productId._doc}};
    })
    const order = new Order({
      user: { email: user.email, userId: user._id, },
      products: products
    })
    await order.save();
    await user.clearCart();
    res.redirect("/orders")
  }catch(err) {
    const error = new Error(err);
    error.httpStatusCode = 500;
    return next(error);
  }
}

exports.getInvoice = async (req,res,next) =>{
  const orderId = req.params.orderId;
  try{
    const order = await Order.findById(orderId);
    if(!order){ throw new Error("Order does not exist.");}
    const invoiceName = "invoice-" + orderId + ".pdf";
    const invoicePath = path.join("data","invoices",invoiceName);
    const pdfDoc = new PDFdoc();
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'inline; filename="'+invoiceName+'"');
    pdfDoc.pipe(fs.createWriteStream(invoicePath));
    pdfDoc.pipe(res);
    const drawHorizontalLine = (doc, y) => {
      doc.strokeColor("#aaaaaa")
          .lineWidth(1)
          .moveTo(50, y)
          .lineTo(545, y)
          .stroke();
    };


    const drawTableRow = (doc, y, c1, c2, c3, c4) => {
      doc.fontSize(10)
          .font("Helvetica")
          .text(c1, 50, y) // Opis
          .text(c2, 280, y, { width: 90, align: "right" }) // Ilość
          .text(c3, 370, y, { width: 90, align: "right" }) // Cena jedn.
          .text(c4, 460, y, { width: 90, align: "right" }); // Suma
    };


    pdfDoc
        .fillColor("#444444")
        .fontSize(24)
        .font("Helvetica-Bold")
        .text("FAKTURA", 50, 50, { align: "center" });

    pdfDoc.moveDown(2);


    pdfDoc
        .fontSize(12)
        .font("Helvetica")
        .text(`Klient: ${order.user.email}`, 50, 100, { align: "left" })
        .text(`Numer faktury: ${order._id}`, 50, 100, { align: "right" })
        .text(
            `Data wystawienia: ${new Date().toLocaleDateString("pl-PL")}`,
            50,
            115,
            { align: "right" }
        );

    pdfDoc.moveDown(3);

    const tableTopY = 170;
    pdfDoc.font("Helvetica-Bold");
    drawTableRow(
        pdfDoc,
        tableTopY,
        "Opis produktu",
        "Ilosc",
        "Cena (PLN)",
        "Suma (PLN)"
    );
    drawHorizontalLine(pdfDoc, tableTopY + 15);
    pdfDoc.font("Helvetica");


    let totalPrice = 0;
    let currentY = tableTopY + 25;

    order.products.forEach((prod) => {
      const product = prod.product;
      const quantity = prod.quantity;
      const unitPrice = product.price;
      const itemTotal = quantity * unitPrice;
      totalPrice += itemTotal;

      drawTableRow(
          pdfDoc,
          currentY,
          product.title,
          quantity.toString(),
          unitPrice.toFixed(2),
          itemTotal.toFixed(2)
      );

      currentY += 20;
    });

    drawHorizontalLine(pdfDoc, currentY + 5);


    const totalY = currentY + 20;
    pdfDoc
        .font("Helvetica-Bold")
        .fontSize(14)
        .text("RAZEM DO ZAPLATY:", 300, totalY, {
          align: "right",
          width: 150,
        })
        .text(`${totalPrice.toFixed(2)} PLN`, 450, totalY, {
          align: "right",
          width: 100,
        });
    pdfDoc.end();
  }catch (err){
    const error = new Error(err);
    error.httpStatusCode = 500;
    return next(error);
  }
}

