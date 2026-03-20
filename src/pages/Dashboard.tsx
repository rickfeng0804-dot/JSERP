import { useEffect, useState } from 'react';
import { collection, getDocs, query, limit, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { Package, Users, ShoppingCart, TrendingUp, Database } from 'lucide-react';
import { generateMockData } from '../utils/mockData';

export default function Dashboard() {
  const [stats, setStats] = useState({
    products: 0,
    customers: 0,
    orders: 0,
    revenue: 0,
  });
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [message, setMessage] = useState<{text: string, type: 'success' | 'error'} | null>(null);

  const fetchStats = async () => {
    try {
      const productsSnap = await getDocs(collection(db, 'products'));
      const customersSnap = await getDocs(collection(db, 'customers'));
      const ordersSnap = await getDocs(collection(db, 'orders'));
      
      let totalRevenue = 0;
      ordersSnap.forEach(doc => {
        totalRevenue += doc.data().totalAmount || 0;
      });

      setStats({
        products: productsSnap.size,
        customers: customersSnap.size,
        orders: ordersSnap.size,
        revenue: totalRevenue,
      });
    } catch (error) {
      console.error("Error fetching stats:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleGenerateData = async () => {
    setGenerating(true);
    setMessage(null);
    try {
      await generateMockData();
      setMessage({ text: '測試資料產生成功！', type: 'success' });
      await fetchStats(); // Refresh stats
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error("Error generating mock data:", error);
      setMessage({ text: '產生資料失敗，請確認權限或查看控制台。', type: 'error' });
    } finally {
      setGenerating(false);
    }
  };

  const statCards = [
    { title: '總庫存品項', value: stats.products, icon: Package, color: 'bg-blue-500' },
    { title: '客戶總數', value: stats.customers, icon: Users, color: 'bg-emerald-500' },
    { title: '訂單總數', value: stats.orders, icon: ShoppingCart, color: 'bg-violet-500' },
    { title: '總營業額', value: `$${stats.revenue.toLocaleString()}`, icon: TrendingUp, color: 'bg-amber-500' },
  ];

  if (loading) {
    return <div className="animate-pulse flex space-x-4">載入中...</div>;
  }

  return (
    <div className="space-y-6">
      {message && (
        <div className={`p-4 rounded-lg flex items-center ${message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
          {message.text}
        </div>
      )}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-900">系統總覽</h1>
        <button
          onClick={handleGenerateData}
          disabled={generating}
          className="bg-slate-800 text-white px-4 py-2 rounded-lg flex items-center hover:bg-slate-700 transition-colors disabled:opacity-50"
        >
          <Database className="w-4 h-4 mr-2" />
          {generating ? '產生中...' : '產生測試資料'}
        </button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <div key={index} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center">
            <div className={`${stat.color} w-12 h-12 rounded-lg flex items-center justify-center text-white shadow-sm`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-slate-500">{stat.title}</p>
              <h3 className="text-2xl font-bold text-slate-900">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">最新訂單</h2>
          <div className="text-sm text-slate-500 flex items-center justify-center h-32 bg-slate-50 rounded-lg border border-dashed border-slate-300">
            尚無近期訂單資料
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">庫存警告</h2>
          <div className="text-sm text-slate-500 flex items-center justify-center h-32 bg-slate-50 rounded-lg border border-dashed border-slate-300">
            目前庫存充足
          </div>
        </div>
      </div>
    </div>
  );
}
