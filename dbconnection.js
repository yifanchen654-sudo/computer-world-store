const mongoose = require('mongoose');

async function connectDB() {
  try {
    // 你提供的完整连接串，必须严格一致
    const mongoUri = 'mongodb://admin:MongoDB02@192.168.50.94:27017/computer-world-store?authSource=admin';
    await mongoose.connect(mongoUri);
    console.log('✅ MongoDB 数据库连接成功！');
    return mongoose.connection;
  } catch (error) {
    console.error('❌ 数据库连接失败：', error);
    process.exit(1);
  }
}

module.exports = connectDB;