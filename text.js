// 1. 引入依赖
const connectDB = require('./dbconnection');
const Product = require('./models/productModel');
const mongoose = require('mongoose');

// 2. 测试函数
async function testQuery() {
  try {
    const products = await Product.find();
    console.log('📦 查询到的产品数据：', products);
    console.log('✅ 模式验证通过，数据库连接正常！');
  } catch (err) {
    console.error('❌ 测试失败：', err);
  } finally {
    await mongoose.disconnect();
  }
}

// 3. 执行入口
connectDB().then(() => {
  testQuery();
});