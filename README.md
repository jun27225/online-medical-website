# MediShop Backend API

Complete backend API for the Online Medicine Store built with Node.js, Express, and MySQL (Sequelize).

## 🚀 Quick Start

### Prerequisites

- Node.js (LTS version)
- MySQL Server
- npm or yarn

### Installation

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Create MySQL database:**
   ```sql
   CREATE DATABASE medic_store;
   ```

4. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your MySQL credentials:
   ```env
   PORT=5000
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASS=your_mysql_password
   DB_NAME=medic_store
   JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
   NODE_ENV=development
   ```

5. **Seed the database:**
   ```bash
   npm run seed
   ```
   This will create categories and sample products.

6. **Start the server:**
   ```bash
   npm run dev
   ```
   
   Server will run on `http://localhost:5000`

## 📁 Project Structure

```
backend/
├── config/
│   └── db.js                 # Database configuration
├── controllers/
│   ├── authController.js     # Authentication logic
│   ├── categoryController.js # Category CRUD
│   ├── productController.js  # Product CRUD
│   ├── cartController.js    # Cart operations
│   └── orderController.js   # Order management
├── middleware/
│   ├── authMiddleware.js    # JWT authentication
│   └── uploadMiddleware.js  # Image upload (multer)
├── models/
│   ├── User.js
│   ├── Category.js
│   ├── Product.js
│   ├── CartItem.js
│   ├── Order.js
│   ├── OrderItem.js
│   └── index.js             # Model relationships
├── routes/
│   ├── authRoutes.js
│   ├── categoryRoutes.js
│   ├── productRoutes.js
│   ├── cartRoutes.js
│   └── orderRoutes.js
├── uploads/                 # Product images
├── server.js                # Main server file
├── seed.js                  # Database seeder
└── package.json
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Categories
- `GET /api/categories` - Get all categories
- `GET /api/categories/:id` - Get category by ID
- `GET /api/categories/:id/products` - Get products by category
- `POST /api/categories` - Create category (Admin only)
- `PUT /api/categories/:id` - Update category (Admin only)
- `DELETE /api/categories/:id` - Delete category (Admin only)

### Products
- `GET /api/products` - Get all products (supports ?category=, ?search=, ?page=, ?limit=)
- `GET /api/products/:id` - Get product by ID (?related=true for related products)
- `POST /api/products` - Create product (Admin only, multipart/form-data)
- `PUT /api/products/:id` - Update product (Admin only)
- `DELETE /api/products/:id` - Delete product (Admin only)

### Cart
- `GET /api/cart/:userId` - Get user's cart
- `POST /api/cart/add` - Add item to cart
- `PUT /api/cart/update` - Update cart item quantity
- `DELETE /api/cart/remove` - Remove item from cart

### Orders
- `POST /api/orders` - Create order (checkout)
- `GET /api/orders/user/:userId` - Get user's order history
- `GET /api/orders/:orderId` - Get order details

## 🔐 Authentication

Most endpoints require JWT authentication. Include token in header:
```
Authorization: Bearer <your_jwt_token>
```

## 📝 Example Requests

### Register User
```bash
POST /api/auth/register
Content-Type: application/json

{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "password123",
  "confirmPassword": "password123"
}
```

### Login
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

### Get Products
```bash
GET /api/products?category=Vitamins&search=vitamin&page=1&limit=12
```

### Add to Cart
```bash
POST /api/cart/add
Authorization: Bearer <token>
Content-Type: application/json

{
  "userId": 1,
  "productId": 1,
  "quantity": 2
}
```

### Create Order
```bash
POST /api/orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "userId": 1,
  "items": [
    {
      "productId": 1,
      "name": "Paracetamol 500mg",
      "price": 5.99,
      "quantity": 2,
      "subtotal": 11.98
    }
  ],
  "subtotal": 11.98,
  "total": 16.98,
  "shipping_address": "123 Main St, City, Country",
  "payment_method": "Fake Card"
}
```

## 🔗 Frontend Integration

Update your frontend JavaScript to call the API:

```javascript
const API_BASE_URL = 'http://localhost:5000/api';

// Example: Get products
fetch(`${API_BASE_URL}/products?category=Vitamins`)
  .then(res => res.json())
  .then(data => console.log(data));

// Example: Add to cart (with auth)
fetch(`${API_BASE_URL}/cart/add`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${localStorage.getItem('token')}`
  },
  body: JSON.stringify({
    userId: 1,
    productId: 1,
    quantity: 1
  })
});
```

## 🗄️ Database Schema

- **users**: id, username, email, password, role, timestamps
- **categories**: id, name, icon, timestamps
- **products**: id, name, price, categoryId, description, image, stock, rating, timestamps
- **cart_items**: id, userId, productId, quantity, timestamps
- **orders**: id, userId, subtotal, total, shipping_address, payment_method, status, timestamps
- **order_items**: id, orderId, productId, productName, productPrice, quantity, subtotal

## 🛠️ Development

- **Start dev server:** `npm run dev` (uses nodemon)
- **Seed database:** `npm run seed`
- **Start production:** `npm start`

## 📦 Default Admin Account

After seeding:
- Email: `admin@medishop.com`
- Password: `admin123`
- Role: `admin`

## 🔒 Security Notes

- Passwords are hashed with bcrypt (10 rounds)
- JWT tokens expire in 7 days
- Admin routes are protected
- Image uploads limited to 5MB
- CORS enabled for development

## 📸 Image Uploads

Product images are stored in `backend/uploads/` and served at `/uploads/filename.jpg`

## 🐛 Troubleshooting

1. **Database connection error:** Check MySQL is running and credentials in `.env`
2. **Port already in use:** Change PORT in `.env`
3. **JWT errors:** Ensure JWT_SECRET is set in `.env`
4. **Image upload fails:** Check `uploads/` directory exists and has write permissions

## 📄 License

ISC

