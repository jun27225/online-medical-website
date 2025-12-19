const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const CartItem = require('../models/CartItem');
const Product = require('../models/Product');
const { Op } = require('sequelize');

exports.createOrder = async (req, res) => {
  try {
    const { userId, items, subtotal, total, shipping_address, payment_method } = req.body;

    // Create order
    const order = await Order.create({
      userId: parseInt(userId),
      subtotal: parseFloat(subtotal),
      total: parseFloat(total),
      shipping_address,
      payment_method: payment_method || 'Fake Card',
      status: 'pending'
    });

    // Create order items and update stock
    for (const item of items) {
      await OrderItem.create({
        orderId: order.id,
        productId: item.productId,
        productName: item.name,
        productPrice: parseFloat(item.price),
        quantity: parseInt(item.quantity),
        subtotal: parseFloat(item.subtotal)
      });

      // Update product stock
      if (item.productId) {
        const product = await Product.findByPk(item.productId);
        if (product) {
          product.stock = Math.max(0, product.stock - parseInt(item.quantity));
          await product.save();
        }
      }
    }

    // Clear user's cart
    await CartItem.destroy({ where: { userId: parseInt(userId) } });

    res.status(201).json({
      orderId: order.id,
      status: order.status,
      message: 'Order placed successfully'
    });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ message: 'Error creating order', error: error.message });
  }
};

exports.getUserOrders = async (req, res) => {
  try {
    const { userId } = req.params;

    const orders = await Order.findAll({
      where: { userId: parseInt(userId) },
      include: [{
        model: OrderItem,
        as: 'items'
      }],
      order: [['createdAt', 'DESC']]
    });

    const formattedOrders = orders.map(order => ({
      id: order.id,
      createdAt: order.createdAt,
      itemsCount: order.items.length,
      subtotal: parseFloat(order.subtotal),
      total: parseFloat(order.total),
      status: order.status,
      shipping_address: order.shipping_address,
      payment_method: order.payment_method,
      items: order.items.map(item => ({
        productName: item.productName,
        productPrice: parseFloat(item.productPrice),
        quantity: item.quantity,
        subtotal: parseFloat(item.subtotal)
      }))
    }));

    res.json({ orders: formattedOrders });
  } catch (error) {
    console.error('Get user orders error:', error);
    res.status(500).json({ message: 'Error fetching orders', error: error.message });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findByPk(orderId, {
      include: [
        {
          model: OrderItem,
          as: 'items',
          include: [{
            model: Product,
            as: 'product',
            attributes: ['id', 'name', 'image']
          }]
        },
        {
          model: require('../models/User'),
          as: 'user',
          attributes: ['id', 'username', 'email']
        }
      ]
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const formattedOrder = {
      id: order.id,
      createdAt: order.createdAt,
      customer: order.user ? order.user.username : 'N/A',
      address: order.shipping_address,
      items: order.items.map(item => ({
        productId: item.productId,
        name: item.productName,
        price: parseFloat(item.productPrice),
        image: item.product ? item.product.image : null,
        quantity: item.quantity,
        subtotal: parseFloat(item.subtotal)
      })),
      subtotal: parseFloat(order.subtotal),
      shipping: parseFloat(order.total) - parseFloat(order.subtotal),
      total: parseFloat(order.total),
      status: order.status,
      payment_method: order.payment_method
    };

    res.json(formattedOrder);
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ message: 'Error fetching order', error: error.message });
  }
};

