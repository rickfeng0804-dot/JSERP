import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, deleteDoc, doc, updateDoc, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { Plus, Edit2, Trash2, Search, FileText, ChevronDown, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';

export default function Orders() {
  const [orders, setOrders] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    customerId: '',
    customerName: '',
    date: new Date().toISOString().split('T')[0],
    status: 'pending',
    items: [{ productId: '', productName: '', quantity: 1, price: 0 }]
  });

  useEffect(() => {
    const fetchData = async () => {
      const custSnap = await getDocs(collection(db, 'customers'));
      setCustomers(custSnap.docs.map(d => ({ id: d.id, ...d.data() })));
      
      const prodSnap = await getDocs(collection(db, 'products'));
      setProducts(prodSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    };
    fetchData();

    const unsubscribe = onSnapshot(collection(db, 'orders'), (snapshot) => {
      const ordersData: any[] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // Sort by date descending
      ordersData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setOrders(ordersData);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const calculateTotal = (items: any[]) => {
    return items.reduce((sum, item) => sum + (Number(item.quantity) * Number(item.price)), 0);
  };

  const handleCustomerChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const custId = e.target.value;
    const cust = customers.find(c => c.id === custId);
    setFormData({ ...formData, customerId: custId, customerName: cust ? cust.name : '' });
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const newItems = [...formData.items];
    if (field === 'productId') {
      const prod = products.find(p => p.id === value);
      newItems[index] = { ...newItems[index], productId: value, productName: prod?.name || '', price: prod?.price || 0 };
    } else {
      newItems[index] = { ...newItems[index], [field]: value };
    }
    setFormData({ ...formData, items: newItems });
  };

  const addItem = () => {
    setFormData({ ...formData, items: [...formData.items, { productId: '', productName: '', quantity: 1, price: 0 }] });
  };

  const removeItem = (index: number) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customerId || formData.items.length === 0 || !formData.items[0].productId) {
      alert('請填寫完整訂單資訊');
      return;
    }

    const totalAmount = calculateTotal(formData.items);
    
    try {
      if (editingId) {
        await updateDoc(doc(db, 'orders', editingId), {
          ...formData,
          totalAmount,
          updatedAt: new Date().toISOString()
        });
      } else {
        await addDoc(collection(db, 'orders'), {
          ...formData,
          totalAmount,
          createdAt: new Date().toISOString()
        });
      }
      setIsModalOpen(false);
      resetForm();
    } catch (error) {
      console.error("Error saving order:", error);
      alert("儲存失敗，請確認權限或資料格式");
    }
  };

  const resetForm = () => {
    setFormData({
      customerId: '', customerName: '', date: new Date().toISOString().split('T')[0],
      status: 'pending', items: [{ productId: '', productName: '', quantity: 1, price: 0 }]
    });
    setEditingId(null);
  };

  const handleEdit = (order: any) => {
    setFormData({
      customerId: order.customerId, customerName: order.customerName,
      date: order.date.split('T')[0], status: order.status, items: order.items
    });
    setEditingId(order.id);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('確定要刪除此訂單嗎？')) {
      try {
        await deleteDoc(doc(db, 'orders', id));
      } catch (error) {
        console.error("Error deleting order:", error);
        alert("刪除失敗，請確認權限");
      }
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedOrderId(prev => prev === id ? null : id);
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-amber-100 text-amber-800',
      processing: 'bg-blue-100 text-blue-800',
      shipped: 'bg-indigo-100 text-indigo-800',
      delivered: 'bg-emerald-100 text-emerald-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    const labels: Record<string, string> = {
      pending: '待處理', processing: '處理中', shipped: '已出貨', delivered: '已送達', cancelled: '已取消'
    };
    return (
      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${styles[status] || 'bg-slate-100 text-slate-800'}`}>
        {labels[status] || status}
      </span>
    );
  };

  const filteredOrders = orders.filter(o => {
    const term = searchTerm.toLowerCase();
    return (
      o.customerName.toLowerCase().includes(term) || 
      o.id.toLowerCase().includes(term) ||
      (o.customerId && o.customerId.toLowerCase().includes(term)) ||
      (o.items && o.items.some((item: any) => item.productName && item.productName.toLowerCase().includes(term)))
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-900">訂單管理</h1>
        <button
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="bg-violet-600 text-white px-4 py-2 rounded-lg flex items-center hover:bg-violet-700 transition-colors"
        >
          <Plus className="w-4 h-4 mr-2" />
          新增訂單
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="搜尋訂單編號、客戶名稱/ID 或產品名稱..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-violet-500 focus:border-violet-500 outline-none transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-700 font-medium border-b border-slate-200">
              <tr>
                <th className="px-6 py-3">訂單編號</th>
                <th className="px-6 py-3">日期</th>
                <th className="px-6 py-3">客戶</th>
                <th className="px-6 py-3">總金額</th>
                <th className="px-6 py-3">狀態</th>
                <th className="px-6 py-3 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr><td colSpan={6} className="px-6 py-4 text-center">載入中...</td></tr>
              ) : filteredOrders.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-4 text-center">尚無訂單資料</td></tr>
              ) : (
                filteredOrders.map((order) => (
                  <React.Fragment key={order.id}>
                    <tr 
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                      onClick={() => toggleExpand(order.id)}
                    >
                      <td className="px-6 py-4 font-mono text-xs text-slate-500 flex items-center">
                        {expandedOrderId === order.id ? (
                          <ChevronDown className="w-4 h-4 mr-2 text-slate-400" />
                        ) : (
                          <ChevronRight className="w-4 h-4 mr-2 text-slate-400" />
                        )}
                        {order.id.slice(0, 8)}...
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">{format(new Date(order.date), 'yyyy-MM-dd')}</td>
                      <td className="px-6 py-4 font-medium text-slate-900">{order.customerName}</td>
                      <td className="px-6 py-4 font-medium">${order.totalAmount.toLocaleString()}</td>
                      <td className="px-6 py-4">{getStatusBadge(order.status)}</td>
                      <td className="px-6 py-4 text-right space-x-2" onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => handleEdit(order)} className="text-violet-600 hover:text-violet-900 p-1">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(order.id)} className="text-red-600 hover:text-red-900 p-1">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                    {expandedOrderId === order.id && (
                      <tr className="bg-slate-50 border-b border-slate-200">
                        <td colSpan={6} className="px-6 py-4">
                          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
                            <h4 className="text-sm font-semibold text-slate-800 mb-3">訂單明細</h4>
                            <table className="w-full text-sm text-left text-slate-600">
                              <thead className="bg-slate-50 text-slate-500">
                                <tr>
                                  <th className="px-4 py-2 font-medium">產品名稱</th>
                                  <th className="px-4 py-2 font-medium text-right">單價</th>
                                  <th className="px-4 py-2 font-medium text-right">數量</th>
                                  <th className="px-4 py-2 font-medium text-right">小計</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {order.items.map((item: any, idx: number) => (
                                  <tr key={idx}>
                                    <td className="px-4 py-2">{item.productName}</td>
                                    <td className="px-4 py-2 text-right">${Number(item.price).toLocaleString()}</td>
                                    <td className="px-4 py-2 text-right">{item.quantity}</td>
                                    <td className="px-4 py-2 text-right font-medium text-slate-700">${(Number(item.price) * Number(item.quantity)).toLocaleString()}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-xl font-bold">{editingId ? '編輯訂單' : '新增訂單'}</h2>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              <form id="orderForm" onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">客戶 *</label>
                    <select required value={formData.customerId} onChange={handleCustomerChange} className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-violet-500 outline-none bg-white">
                      <option value="">選擇客戶...</option>
                      {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">訂單日期 *</label>
                    <input required type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-violet-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">狀態 *</label>
                    <select required value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-violet-500 outline-none bg-white">
                      <option value="pending">待處理</option>
                      <option value="processing">處理中</option>
                      <option value="shipped">已出貨</option>
                      <option value="delivered">已送達</option>
                      <option value="cancelled">已取消</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-medium text-slate-700">訂單項目 *</label>
                    <button type="button" onClick={addItem} className="text-sm text-violet-600 hover:text-violet-800 flex items-center">
                      <Plus className="w-4 h-4 mr-1" /> 新增項目
                    </button>
                  </div>
                  
                  <div className="space-y-3">
                    {formData.items.map((item, index) => (
                      <div key={index} className="flex items-center space-x-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
                        <div className="flex-1">
                          <select required value={item.productId} onChange={(e) => handleItemChange(index, 'productId', e.target.value)} className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-violet-500 outline-none bg-white">
                            <option value="">選擇產品...</option>
                            {products.map(p => <option key={p.id} value={p.id}>{p.name} (${p.price})</option>)}
                          </select>
                        </div>
                        <div className="w-24">
                          <input required type="number" min="1" value={item.quantity} onChange={(e) => handleItemChange(index, 'quantity', Number(e.target.value))} className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-violet-500 outline-none" placeholder="數量" />
                        </div>
                        <div className="w-32">
                          <input required type="number" min="0" value={item.price} onChange={(e) => handleItemChange(index, 'price', Number(e.target.value))} className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-violet-500 outline-none" placeholder="單價" />
                        </div>
                        <button type="button" onClick={() => removeItem(index)} disabled={formData.items.length === 1} className="p-2 text-red-500 hover:text-red-700 disabled:opacity-50">
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-4 text-right text-lg font-bold text-slate-900">
                    總計: ${calculateTotal(formData.items).toLocaleString()}
                  </div>
                </div>
              </form>
            </div>
            
            <div className="p-6 border-t border-slate-200 flex justify-end space-x-3 bg-slate-50 rounded-b-xl">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg transition-colors">取消</button>
              <button type="submit" form="orderForm" className="px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors shadow-sm">儲存訂單</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
