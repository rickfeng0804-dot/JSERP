import { collection, doc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';

const pumpTypes = ['離心泵', '沉水泵', '真空泵', '隔膜泵', '齒輪泵', '磁力泵', '螺旋泵', '柱塞泵', '計量泵', '渦流泵'];
const applications = ['化工', '水處理', '食品', '醫藥', '建築', '農業', '半導體', '石化', '造紙', '船舶'];
const parts = ['葉輪', '機械軸封', '軸承', '馬達', '泵殼', '聯軸器', 'O型環', '墊片', '軸心', '法蘭'];
const companies = ['水務', '化工', '科技', '營造', '工程', '生技', '食品', '環保', '鋼鐵', '塑膠'];
const statuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

export const generateMockData = async () => {
  const batch = writeBatch(db);
  
  const products = [];
  const customers = [];

  // 產生 50 筆產品資料 (泵浦與零配件)
  for (let i = 1; i <= 50; i++) {
    const isPump = Math.random() > 0.4;
    let name, category, price, stock;
    
    if (isPump) {
      const type = pumpTypes[Math.floor(Math.random() * pumpTypes.length)];
      const app = applications[Math.floor(Math.random() * applications.length)];
      name = `高階${app}用${type} - 型號${Math.floor(Math.random() * 1000)}X`;
      category = '泵浦主機';
      price = Math.floor(Math.random() * 50000) + 15000;
      stock = Math.floor(Math.random() * 50) + 5;
    } else {
      const part = parts[Math.floor(Math.random() * parts.length)];
      name = `原廠替換件 - ${part} ${Math.floor(Math.random() * 500)}mm`;
      category = '零配件';
      price = Math.floor(Math.random() * 5000) + 500;
      stock = Math.floor(Math.random() * 200) + 20;
    }
    
    const prodRef = doc(collection(db, 'products'));
    const prodData = {
      name,
      sku: `PMP-${new Date().getFullYear()}-${i.toString().padStart(4, '0')}`,
      category,
      price,
      stock,
      description: `高品質${name}，適用於各種嚴苛的工業環境，提供穩定可靠的流體傳輸解決方案。`,
      createdAt: new Date().toISOString()
    };
    products.push({ id: prodRef.id, ...prodData });
    batch.set(prodRef, prodData);
  }

  // 產生 30 筆客戶資料
  for (let i = 1; i <= 30; i++) {
    const compType = companies[Math.floor(Math.random() * companies.length)];
    const custRef = doc(collection(db, 'customers'));
    const custData = {
      name: `採購經理 ${String.fromCharCode(65 + Math.floor(Math.random() * 26))}先生/小姐`,
      company: `台灣${compType}工業股份有限公司 ${i}廠`,
      email: `contact${i}@company${Math.floor(Math.random() * 1000)}.com.tw`,
      phone: `09${Math.floor(Math.random() * 89999999 + 10000000)}`,
      address: `台灣某某市某某區工業路 ${i} 號`,
      createdAt: new Date().toISOString()
    };
    customers.push({ id: custRef.id, ...custData });
    batch.set(custRef, custData);
  }

  // 產生 100 筆訂單資料
  for (let i = 1; i <= 100; i++) {
    const orderRef = doc(collection(db, 'orders'));
    const customer = customers[Math.floor(Math.random() * customers.length)];
    
    const numItems = Math.floor(Math.random() * 4) + 1;
    const items = [];
    let totalAmount = 0;
    
    for (let j = 0; j < numItems; j++) {
      const product = products[Math.floor(Math.random() * products.length)];
      const quantity = Math.floor(Math.random() * 10) + 1;
      items.push({
        productId: product.id,
        productName: product.name,
        price: product.price,
        quantity
      });
      totalAmount += product.price * quantity;
    }
    
    // 隨機產生過去 6 個月內的日期
    const date = new Date();
    date.setDate(date.getDate() - Math.floor(Math.random() * 180));
    
    const orderData = {
      customerId: customer.id,
      customerName: customer.company, // B2B 訂單通常顯示公司名稱
      date: date.toISOString().split('T')[0],
      status: statuses[Math.floor(Math.random() * statuses.length)],
      items,
      totalAmount,
      createdAt: date.toISOString()
    };
    batch.set(orderRef, orderData);
  }

  // 執行批次寫入
  await batch.commit();
};
