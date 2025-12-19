const CartItem = require('../models/CartItem');
const Product = require('../models/Product');

exports.getCart = async (req, res) => {
  try {
    const { userId } = req.params;

    const cartItems = await CartItem.findAll({
      where: { userId: parseInt(userId) },
      include: [{
        model: Product,
        as: 'product',
        attributes: ['id', 'name', 'price', 'image']
      }]
    });

    const items = cartItems.map(item => ({
      productId: item.productId,
      name: item.product.name,
      price: parseFloat(item.product.price),
      image: item.product.image,
      quantity: item.quantity,
      subtotal: parseFloat(item.product.price) * item.quantity
    }));

    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
    const total = subtotal; // Shipping can be added here if needed

    res.json({
      items,
      subtotal: parseFloat(subtotal.toFixed(2)),
      total: parseFloat(total.toFixed(2))
    });
  } catch (error) {
    console.error('Get cart error:', error);
    res.status(500).json({ message: 'Error fetching cart', error: error.message });
  }
};

exports.addToCart = async (req, res) => {
  try {
    const { userId, productId, quantity = 1 } = req.body;

    // Check if product exists
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Check if item already in cart
    let cartItem = await CartItem.findOne({
      where: { userId: parseInt(userId), productId: parseInt(productId) }
    });

    if (cartItem) {
      cartItem.quantity += parseInt(quantity);
      await cartItem.save();
    } else {
      cartItem = await CartItem.create({
        userId: parseInt(userId),
        productId: parseInt(productId),
        quantity: parseInt(quantity)
      });
    }

    res.json({ message: 'Item added to cart', cartItem });
  } catch (error) {
    console.error('Add to cart error:', error);
    res.status(500).json({ message: 'Error adding to cart', error: error.message });
  }
};

exports.updateCart = async (req, res) => {
  try {
    const { userId, productId, quantity } = req.body;

    const cartItem = await CartItem.findOne({
      where: { userId: parseInt(userId), productId: parseInt(productId) }
    });

    if (!cartItem) {
      return res.status(404).json({ message: 'Cart item not found' });
    }

    if (parseInt(quantity) <= 0) {
      await cartItem.destroy();
      return res.json({ message: 'Item removed from cart' });
    }

    cartItem.quantity = parseInt(quantity);
    await cartItem.save();

    res.json({ message: 'Cart updated', cartItem });
  } catch (error) {
    console.error('Update cart error:', error);
    res.status(500).json({ message: 'Error updating cart', error: error.message });
  }
};

exports.removeFromCart = async (req, res) => {
  try {
    const { userId, productId } = req.body;

    const cartItem = await CartItem.findOne({
      where: { userId: parseInt(userId), productId: parseInt(productId) }
    });

    if (!cartItem) {
      return res.status(404).json({ message: 'Cart item not found' });
    }

    await cartItem.destroy();
    res.json({ message: 'Item removed from cart' });
  } catch (error) {
    console.error('Remove from cart error:', error);
    res.status(500).json({ message: 'Error removing from cart', error: error.message });
  }
};

