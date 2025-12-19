const { Op } = require('sequelize');
const db = require('../models');
const Product = db.Product;
const Category = db.Category;

const path = require('path');

exports.getAllProducts = async (req, res) => {
  try {
    const { category, search, page = 1, limit = 12 } = req.query;
    const offset = (page - 1) * limit;

    const where = {};
    if (category && category !== 'all') {
      const categoryRecord = await Category.findOne({ where: { name: category } });
      if (categoryRecord) {
        where.categoryId = categoryRecord.id;
      }
    }

    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } }
      ];
    }

    const { count, rows } = await Product.findAndCountAll({
      where,
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name']
      }],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createdAt', 'DESC']]
    });

    res.json({
      data: rows,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / limit)
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ message: 'Error fetching products', error: error.message });
  }
};

exports.getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const { related } = req.query;

    const product = await Product.findByPk(id, {
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name']
      }]
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    let relatedProducts = [];
    if (related === 'true') {
      relatedProducts = await Product.findAll({
        where: {
          categoryId: product.categoryId,
          id: { [Op.ne]: product.id }
        },
        limit: 3,
        include: [{
          model: Category,
          as: 'category',
          attributes: ['id', 'name']
        }]
      });
    }

    res.json({
      ...product.toJSON(),
      related: relatedProducts
    });
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({ message: 'Error fetching product', error: error.message });
  }
};

exports.createProduct = async (req, res) => {
  try {
    const { name, price, description, categoryId, stock, rating } = req.body;
    let image = null;

    if (req.file) {
      image = `/uploads/${req.file.filename}`;
    }

    const product = await Product.create({
      name,
      price: parseFloat(price),
      description,
      categoryId: parseInt(categoryId),
      stock: stock ? parseInt(stock) : 0,
      rating: rating ? parseFloat(rating) : 0.00,
      image
    });

    const productWithCategory = await Product.findByPk(product.id, {
      include: [{
        model: Category,
        as: 'category'
      }]
    });

    res.status(201).json(productWithCategory);
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ message: 'Error creating product', error: error.message });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const updateData = { ...req.body };
    if (req.file) {
      updateData.image = `/uploads/${req.file.filename}`;
    }

    if (updateData.price) updateData.price = parseFloat(updateData.price);
    if (updateData.stock) updateData.stock = parseInt(updateData.stock);
    if (updateData.categoryId) updateData.categoryId = parseInt(updateData.categoryId);

    await product.update(updateData);

    const updatedProduct = await Product.findByPk(product.id, {
      include: [{
        model: Category,
        as: 'category'
      }]
    });

    res.json(updatedProduct);
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ message: 'Error updating product', error: error.message });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    await product.destroy();
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ message: 'Error deleting product', error: error.message });
  }
};

