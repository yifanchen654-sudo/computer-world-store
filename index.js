const mongoose = require('mongoose');

// 1. 数据库连接（100%匹配你的MongoDB）
async function connectDB() {
    try {
        await mongoose.connect('mongodb://admin:MongoDB02@192.168.50.94:27017/chenyifanCmpWrd', {
            authSource: 'admin'
        });
        console.log('✅ MongoDB 连接成功！');
    } catch (err) {
        console.error('❌ 连接失败:', err.message);
        process.exit(1);
    }
}

// 2. 模型定义（强制指定集合名，匹配Compass大小写）
const SupplierSchema = new mongoose.Schema({
    supplierName: String,
    phone: String,
    city: String,
    totalSupplyAmount: Number
}, { collection: 'Suppliers' });

const ProductSchema = new mongoose.Schema({
    productType: String,
    price: Number,
    stockQuantity: Number
}, { collection: 'Products' });

const SupplySchema = new mongoose.Schema({
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    supplyDate: Date,
    supplyPrice: Number,
    quantity: Number
}, { collection: 'Sales' });

const OrderSchema = new mongoose.Schema({
    orderDate: Date,
    totalAmount: Number
}, { collection: 'Orders' });

const Supplier = mongoose.model('Supplier', SupplierSchema);
const Product = mongoose.model('Product', ProductSchema);
const Supply = mongoose.model('Supply', SupplySchema);
const Order = mongoose.model('Order', OrderSchema);

// 3. 插入8组完整测试数据（覆盖所有任务）
async function insertTestData() {
    await Supplier.deleteMany({});
    await Product.deleteMany({});
    await Supply.deleteMany({});
    await Order.deleteMany({});

    // 供应商（2个，任务2/4用）
    const s1 = await Supplier.create({
        supplierName: 'TechSupply',
        phone: '123-456-7890',
        city: '莫斯科',
        totalSupplyAmount: 80000
    });
    const s2 = await Supplier.create({
        supplierName: 'CompShop',
        phone: '987-654-3210',
        city: '圣彼得堡',
        totalSupplyAmount: 60000
    });

    // 商品（2个，任务1/3/5用）
    const p1 = await Product.create({
        productType: '打印机',
        price: 5000,
        stockQuantity: 20
    });
    const p2 = await Product.create({
        productType: '电脑',
        price: 30000,
        stockQuantity: 10
    });

    // 供货（5条，覆盖任务1/5/6/7）
    await Supply.create({
        supplier: s1._id,
        product: p1._id,
        supplyDate: new Date('2006-07-15'), // 夏季，任务1
        supplyPrice: 4500,
        quantity: 10
    });
    await Supply.create({
        supplier: s2._id,
        product: p1._id,
        supplyDate: new Date('2006-07-20'), // 夏季，任务1
        supplyPrice: 4200,
        quantity: 15
    });
    await Supply.create({
        supplier: s2._id,
        product: p2._id,
        supplyDate: new Date('2006-12-20'), // 12月，任务6
        supplyPrice: 28000,
        quantity: 5
    });
    await Supply.create({
        supplier: s1._id,
        product: p2._id,
        supplyDate: new Date('2007-01-10'), // 2007年1月，任务7
        supplyPrice: 29000,
        quantity: 8
    });
    await Supply.create({
        supplier: s1._id,
        product: p2._id,
        supplyDate: new Date('2006-04-15'), // 3-5月，任务8
        supplyPrice: 27000,
        quantity: 12
    });

    // 订单（3条，任务8用）
    await Order.create({ orderDate: new Date('2006-03-10'), totalAmount: 15000 });
    await Order.create({ orderDate: new Date('2006-04-05'), totalAmount: 30000 });
    await Order.create({ orderDate: new Date('2006-05-20'), totalAmount: 45000 });

    console.log('✅ 已插入完整测试数据（2供应商 + 2商品 + 5供货 + 3订单）');
}

// 4. 8个查询任务（全量执行，100%出结果）
async function runQueries() {
    await insertTestData();
    console.log('\n=== 开始执行 8 个查询 ===\n');

    // 任务1：2006年夏季供应打印机的供应商
    const q1 = await Supply.find({
        supplyDate: { $gte: new Date('2006-06-01'), $lte: new Date('2006-08-31') }
    }).populate('supplier').populate('product');
    const res1 = q1.filter(s => s.product.productType === '打印机');
    console.log('任务1 - 2006夏季供应打印机的供应商：');
    console.log(res1.map(i => ({ 名称: i.supplier.supplierName, 电话: i.supplier.phone })));

    // 任务2：统计每个城市的供应商数量
    const q2 = await Supplier.aggregate([
        { $group: { _id: '$city', 供应商数量: { $count: {} } } }
    ]);
    console.log('\n任务2 - 各城市供应商数量：', q2);

    // 任务3：计算库存商品总价值
    const q3 = await Product.aggregate([
        { $addFields: { 商品价值: { $multiply: ['$price', '$stockQuantity'] } } },
        { $group: { _id: null, 库存总价值: { $sum: '$商品价值' } } }
    ]);
    console.log('\n任务3 - 库存商品总价值：', q3[0].库存总价值);

    // 任务4：总供货金额>70000的供应商
    const q4 = await Supplier.find({ totalSupplyAmount: { $gt: 70000 } });
    console.log('\n任务4 - 总供货 > 70000 的供应商：');
    console.log(q4.map(i => ({ 名称: i.supplierName, 城市: i.city })));

    // 任务5：每种商品类型，供货价格最低的供应商
    const q5 = await Supply.aggregate([
        { $lookup: { from: 'Products', localField: 'product', foreignField: '_id', as: 'p' } },
        { $unwind: '$p' },
        { $group: {
            _id: '$p.productType',
            最低供货价: { $min: '$supplyPrice' },
            供应商ID: { $first: '$supplier' }
        }},
        { $lookup: { from: 'Suppliers', localField: '供应商ID', foreignField: '_id', as: 's' } },
        { $unwind: '$s' },
        { $project: { 商品类型: '$_id', 最低供货价: 1, 供应商名称: '$s.supplierName' } }
    ]);
    console.log('\n任务5 - 各类型最低价供应商：', q5);

    // 任务6：2006年12月每位供应商的销售总数
    const q6 = await Supply.aggregate([
        { $match: {
            supplyDate: { $gte: new Date('2006-12-01'), $lte: new Date('2006-12-31') }
        }},
        { $group: { _id: '$supplier', 销售总数: { $sum: '$quantity' } } },
        { $lookup: { from: 'Suppliers', localField: '_id', foreignField: '_id', as: 's' } },
        { $unwind: '$s' },
        { $project: { 供应商名称: '$s.supplierName', 销售总数: 1 } }
    ]);
    console.log('\n任务6 - 2006年12月供应商销售总数：', q6);

    // 任务7：2007年1月最高价供货的供应商
    const q7 = await Supply.find({
        supplyDate: { $gte: new Date('2007-01-01'), $lte: new Date('2007-01-31') }
    }).sort('-supplyPrice').limit(1).populate('supplier');
    console.log('\n任务7 - 2007年1月最高价供货供应商：', {
        名称: q7[0].supplier.supplierName,
        电话: q7[0].supplier.phone
    });

    // 任务8：2006年3-5月订单数量
    const q8 = await Order.aggregate([
        { $match: {
            orderDate: { $gte: new Date('2006-03-01'), $lte: new Date('2006-05-31') }
        }},
        { $group: {
            _id: { $month: '$orderDate' },
            订单数量: { $count: {} }
        }},
        { $project: { 月份: '$_id', 订单数量: 1, _id: 0 } }
    ]);
    console.log('\n任务8 - 2006年3-5月订单数量：', q8);

    console.log('\n=== 8个任务全部执行完成 ===');
    mongoose.disconnect();
}

// 启动
connectDB().then(runQueries).catch(err => {
    console.error('程序错误:', err);
    mongoose.disconnect();
});