require('dotenv').config();
const { sequelize } = require('./config/db');
const Category = require('./models/Category');
const Product = require('./models/Product');
const User = require('./models/User');

const categories = [
  { name: 'Pain Relief', icon: '💊' },
  { name: 'Vitamins', icon: '🧪' },
  { name: 'Skincare', icon: '🧴' },
  { name: 'Digestive Health', icon: '🍃' },
  { name: 'Respiratory Care', icon: '🌬️' }
];

const products = [
  {
    name: 'Paracetamol 500mg',
    price: 5.99,
    description: 'Fast-acting pain relief and fever reducer. Suitable for adults and children.',
    stock: 100,
    rating: 4.5,
    image: '/images/Paracetamol 500 mg.jpg'
  },
  {
    name: 'Ibuprofen 200mg',
    price: 6.99,
    description: 'Anti-inflammatory pain reliever for muscle and joint pain.',
    stock: 80,
    rating: 4.3,
    image: '/images/Ibuprofen Tablets 200 mg.jpg'
  },
  {
    name: 'Vitamin D3 1000IU',
    price: 12.99,
    description: 'Essential vitamin D supplement for bone health and immune support.',
    stock: 60,
    rating: 4.7,
    image: '/images/Vitamin D3 1000IU.jpg'
  },
  {
    name: 'Multivitamin Complex',
    price: 18.99,
    description: 'Complete daily multivitamin with essential nutrients.',
    stock: 50,
    rating: 4.6,
    image: '/images/Multivitamin.jpg'
  },
  {
    name: 'Moisturizing Lotion',
    price: 8.99,
    description: 'Hydrating lotion for dry and sensitive skin. Fragrance-free formula.',
    stock: 70,
    rating: 4.4,
    image: '/images/Moisturizing Lotion     .jpg'
  },
  {
    name: 'Sunscreen SPF 50',
    price: 14.99,
    description: 'Broad-spectrum protection against UVA and UVB rays.',
    stock: 45,
    rating: 4.8,
    image: '/images/Eucerin Sun.jpg'
  },
  {
    name: 'Probiotic Capsules',
    price: 15.99,
    description: 'Digestive health support with live cultures. 30 capsules.',
    stock: 55,
    rating: 4.2,
    image: '/images/Produto Internacional.jpg'
  },
  {
    name: 'Antacid Tablets',
    price: 7.99,
    description: 'Fast relief from heartburn and acid indigestion.',
    stock: 65,
    rating: 4.5,
    image: '/images/Antacid Tablets.jpg'
  },
  {
    name: 'Inhaler Device',
    price: 24.99,
    description: 'Relief from asthma and respiratory symptoms.',
    stock: 30,
    rating: 4.6,
    image: '/images/Inhaler Device.jpg'
  }
];

const seedDatabase = async () => {
  try {
    console.log('🌱 Starting database seeding...');

    // Sync database
    await sequelize.sync({ force: false });
    console.log('✅ Database synced');

    // Seed categories
    console.log('📂 Seeding categories...');
    for (const cat of categories) {
      const [category, created] = await Category.findOrCreate({
        where: { name: cat.name },
        defaults: cat
      });
      if (created) {
        console.log(`  ✓ Created category: ${cat.name}`);
      } else {
        console.log(`  - Category already exists: ${cat.name}`);
      }
    }

    // Seed products
    console.log('💊 Seeding products...');
    const painReliefCat = await Category.findOne({ where: { name: 'Pain Relief' } });
    const vitaminsCat = await Category.findOne({ where: { name: 'Vitamins' } });
    const skincareCat = await Category.findOne({ where: { name: 'Skincare' } });
    const digestiveCat = await Category.findOne({ where: { name: 'Digestive Health' } });
    const respiratoryCat = await Category.findOne({ where: { name: 'Respiratory Care' } });

    const productCategories = [
      painReliefCat.id,    // Paracetamol
      painReliefCat.id,    // Ibuprofen
      vitaminsCat.id,      // Vitamin D3
      vitaminsCat.id,      // Multivitamin
      skincareCat.id,      // Moisturizing Lotion
      skincareCat.id,      // Sunscreen
      digestiveCat.id,    // Probiotic
      digestiveCat.id,    // Antacid
      respiratoryCat.id    // Inhaler
    ];

    for (let i = 0; i < products.length; i++) {
      const [product, created] = await Product.findOrCreate({
        where: { name: products[i].name },
        defaults: {
          ...products[i],
          categoryId: productCategories[i]
        }
      });
      if (created) {
        console.log(`  ✓ Created product: ${products[i].name}`);
      } else {
        console.log(`  - Product already exists: ${products[i].name}`);
      }
    }

    // Create admin user (optional)
    const adminUser = await User.findOrCreate({
      where: { email: 'admin@medishop.com' },
      defaults: {
        username: 'admin',
        email: 'admin@medishop.com',
        password: 'admin123',
        role: 'admin'
      }
    });

    if (adminUser[1]) {
      console.log('  ✓ Created admin user: admin@medishop.com (password: admin123)');
    }

    console.log('✅ Database seeding completed!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
};

seedDatabase();

