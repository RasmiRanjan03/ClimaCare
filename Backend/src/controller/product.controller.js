import Product from '../models/product.model.js';

export const createProduct = async (req, res) => {
  try {
    const { name, description, price, category, image, condition } = req.body;
    
    const newProduct = await Product.create({
      name,
      description,
      price,
      category,
      image,
      condition,
      seller: req.user._id
    });

    res.status(201).json({
      status: 'success',
      data: newProduct
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message
    });
  }
};

export const getProducts = async (req, res) => {
  try {
    const products = await Product.find({ status: 'Available' }).populate('seller', 'name email');
    
    res.status(200).json({
      status: 'success',
      results: products.length,
      data: products
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message
    });
  }
};

export const getMyListings = async (req, res) => {
  try {
    const products = await Product.find({ seller: req.user._id });
    
    res.status(200).json({
      status: 'success',
      results: products.length,
      data: products
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message
    });
  }
};

export const getMyPurchases = async (req, res) => {
  try {
    const products = await Product.find({ buyer: req.user._id });
    
    res.status(200).json({
      status: 'success',
      results: products.length,
      data: products
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message
    });
  }
};

export const buyProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        status: 'error',
        message: 'Product not found'
      });
    }

    if (product.status === 'Sold') {
      return res.status(400).json({
        status: 'error',
        message: 'Product is already sold'
      });
    }

    if (product.seller.toString() === req.user._id.toString()) {
      return res.status(400).json({
        status: 'error',
        message: 'You cannot buy your own product'
      });
    }

    product.status = 'Sold';
    product.buyer = req.user._id;
    await product.save();

    res.status(200).json({
      status: 'success',
      data: product
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message
    });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({
      _id: req.params.id,
      seller: req.user._id,
      status: 'Available'
    });

    if (!product) {
      return res.status(404).json({
        status: 'error',
        message: 'Product not found or cannot be deleted (already sold)'
      });
    }

    res.status(204).json({
      status: 'success',
      data: null
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message
    });
  }
};
