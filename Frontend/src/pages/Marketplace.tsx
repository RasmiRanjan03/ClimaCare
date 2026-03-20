import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ShoppingBag, 
  Search, 
  Plus, 
  Filter, 
  Package, 
  Tag, 
  Trash2, 
  CheckCircle,
  AlertCircle,
  X,
  History,
  TrendingUp,
  Store,
  MapPin,
  Phone,
  Mail
} from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import GlassCard from "@/components/GlassCard";
import { useAppContext } from "@/context/AppContext";

import axios from 'axios';

const categories = ['All', 'Plastic', 'Metal', 'Glass', 'Paper', 'Others'];

const Marketplace = () => {
  const { token, user, location: userLocation } = useAppContext();
  const [products, setProducts] = useState<any[]>([]);
  const [myListings, setMyListings] = useState<any[]>([]);
  const [myPurchases, setMyPurchases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'browse' | 'my-activity'>('browse');
  const [filter, setFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isNearbyFilterActive, setIsNearbyFilterActive] = useState(false);
  const [radius, setRadius] = useState(10); // Default 10km
  const [showContactModal, setShowContactModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [sellerContact, setSellerContact] = useState<any>(null);
  const [loadingContact, setLoadingContact] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category: 'Plastic',
    condition: 'Used',
    image: null as File | null
  });

  const API_URL = 'http://localhost:5000';

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get(`${API_URL}/api/products`);
      if (data.status === 'success') {
        setProducts(data.data);
      }
    } catch (err) {
      console.error("Error fetching products:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyActivity = async () => {
    try {
      // Fetch Listings
      const resList = await axios.get(`${API_URL}/api/products/my-listings`);
      if (resList.data.status === 'success') setMyListings(resList.data.data);

      // Fetch Purchases
      const resPurch = await axios.get(`${API_URL}/api/products/my-purchases`);
      if (resPurch.data.status === 'success') setMyPurchases(resPurch.data.data);
    } catch (err) {
      console.error("Error fetching activity:", err);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (isNearbyFilterActive && userLocation) {
        fetchNearbyProducts();
      } else {
        fetchProducts();
      }
    }, 300); // 300ms debounce
    
    if (token) fetchMyActivity();
    return () => clearTimeout(timer);
  }, [token, isNearbyFilterActive, radius]);

  const fetchNearbyProducts = async () => {
    if (!userLocation) return;
    try {
      setLoading(true);
      const { data } = await axios.post(`${API_URL}/api/products/nearby`, {
        lat: userLocation.lat,
        lng: userLocation.lng,
        radius: radius
      });
      if (data.status === 'success') {
        setProducts(data.data);
      }
    } catch (err) {
      console.error("Error fetching nearby products:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      const dataToSend = new FormData();
      dataToSend.append('name', formData.name);
      dataToSend.append('description', formData.description);
      dataToSend.append('price', formData.price);
      dataToSend.append('category', formData.category);
      dataToSend.append('condition', formData.condition);
      
      // Use current location
      if (userLocation) {
        dataToSend.append('lat', String(userLocation.lat));
        dataToSend.append('lng', String(userLocation.lng));
      } else {
        // Fallback for Bhubaneswar if no location
        dataToSend.append('lat', "20.296");
        dataToSend.append('lng', "85.824");
      }

      if (formData.image) {
        dataToSend.append('image', formData.image);
      }

      const { data } = await axios.post(`${API_URL}/api/products`, dataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (data.status === 'success') {
        setShowAddModal(false);
        setFormData({ name: '', description: '', price: '', category: 'Plastic', condition: 'Used', image: null });
        fetchProducts();
        fetchMyActivity();
      }
    } catch (err) {
      console.error("Error creating product:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBuyProduct = async (productId: string) => {
    if (!token) {
      alert('Please login to view seller contact details');
      return;
    }

    try {
      setLoadingContact(true);
      const { data } = await axios.get(`${API_URL}/api/products/${productId}/contact`, {
        withCredentials: true
      });
      
      if (data.status === 'success') {
        setSelectedProduct(products.find(p => p._id === productId));
        setSellerContact(data.data.seller);
        setShowContactModal(true);
      }
    } catch (err: any) {
      console.error("Error fetching seller contact:", err);
      alert(err.response?.data?.message || "Failed to fetch seller contact details");
    } finally {
      setLoadingContact(false);
    }
  };

  const handleConfirmPurchase = async () => {
    if (!selectedProduct) return;

    try {
      const { data } = await axios.patch(`${API_URL}/api/products/${selectedProduct._id}/buy`);
      if (data.status === 'success') {
        setShowContactModal(false);
        setSelectedProduct(null);
        setSellerContact(null);
        fetchProducts();
        fetchMyActivity();
      }
    } catch (err: any) {
      console.error("Error buying product:", err);
      alert(err.response?.data?.message || "Failed to buy product");
    }
  };

  const filteredProducts = products.filter(p => 
    (filter === 'All' || p.category === filter) &&
    (p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
     p.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-3">
              <ShoppingBag className="w-8 h-8 text-primary" />
              Marketplace
            </h1>
            <p className="text-muted-foreground">Buy and sell recycled products to help the environment</p>
          </div>
          <button 
            onClick={() => setShowAddModal(true)}
            className="flex items-center justify-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-2xl font-bold shadow-lg shadow-primary/20 hover:scale-105 transition-transform"
          >
            <Plus className="w-5 h-5" />
            Sell Item
          </button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <GlassCard className="flex flex-col gap-2" hover={false}>
             <div className="p-2 w-fit rounded-lg bg-primary/10 text-primary">
                <Store className="w-5 h-5" />
             </div>
             <div className="text-2xl font-bold">{products.length}</div>
             <div className="text-sm text-muted-foreground">Items available</div>
          </GlassCard>
          <GlassCard className="flex flex-col gap-2" hover={false}>
             <div className="p-2 w-fit rounded-lg bg-secondary/10 text-secondary">
                <CheckCircle className="w-5 h-5" />
             </div>
             <div className="text-2xl font-bold">{myPurchases.length}</div>
             <div className="text-sm text-muted-foreground">Your Purchases</div>
          </GlassCard>
          <GlassCard className="flex flex-col gap-2" hover={false}>
             <div className="p-2 w-fit rounded-lg bg-warning/10 text-warning">
                <TrendingUp className="w-5 h-5" />
             </div>
             <div className="text-2xl font-bold">{myListings.length}</div>
             <div className="text-sm text-muted-foreground">Your Listings</div>
          </GlassCard>
        </div>

        {/* Tabs and Search */}
        <div className="flex flex-col gap-6">
          <div className="flex items-center border-b border-border/50 p-1 bg-muted/30 rounded-xl w-fit">
            <button 
              onClick={() => setActiveTab('browse')}
              className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === 'browse' ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Browse
            </button>
            <button 
              onClick={() => setActiveTab('my-activity')}
              className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === 'my-activity' ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:text-foreground'}`}
            >
              My Activity
            </button>
          </div>

          {activeTab === 'browse' && (
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input 
                  type="text" 
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-muted/30 border border-border/50 focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                />
              </div>
              <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0 no-scrollbar items-center">
                <button 
                  onClick={() => setIsNearbyFilterActive(!isNearbyFilterActive)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2 ${isNearbyFilterActive ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-105' : 'bg-muted/30 text-muted-foreground hover:bg-muted/50 border border-primary/20'}`}
                >
                  <MapPin className={`w-3.5 h-3.5 ${isNearbyFilterActive ? 'animate-pulse' : ''}`} />
                  Nearby
                </button>
                
                {isNearbyFilterActive && (
                  <motion.div 
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: 'auto' }}
                    className="flex items-center gap-3 bg-primary/5 px-4 py-2 rounded-xl border border-primary/10 ml-2"
                  >
                    <span className="text-[10px] font-bold text-primary uppercase whitespace-nowrap">Distance: {radius}km</span>
                    <input 
                      type="range" 
                      min="1" 
                      max="100" 
                      step="1"
                      value={radius}
                      onChange={(e) => setRadius(parseInt(e.target.value))}
                      className="w-24 sm:w-32 h-1.5 bg-primary/20 rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                  </motion.div>
                )}

                <div className="w-px h-6 bg-border/50 mx-1 hidden sm:block"></div>
                {categories.map(cat => (
                  <button 
                    key={cat}
                    disabled={isNearbyFilterActive && cat !== 'All'}
                    onClick={() => {
                        setFilter(cat);
                        // If we choose a category, we might want to stay in nearby mode?
                        // For now let's keep them separate for simplicity or combined.
                        // Let's allow combining: the backend already returns only 'Available' products.
                        // Frontend already filters by 'filter' state.
                    }}
                    className={`px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${filter === cat ? 'bg-secondary text-secondary-foreground' : 'bg-muted/30 text-muted-foreground hover:bg-muted/50'} ${isNearbyFilterActive && cat !== 'All' ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Products Grid */}
        {activeTab === 'browse' ? (
          loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              <p className="text-muted-foreground font-medium">Fetching available items...</p>
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredProducts.map((product, i) => (
                <motion.div
                  key={product._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <GlassCard className="group h-full flex flex-col p-0 overflow-hidden border-border/50" hover={true}>
                    <div className="aspect-[4/3] bg-muted/30 relative">
                      {product.image ? (
                        <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground/30">
                          <Package className="w-16 h-16" />
                        </div>
                      )}
                      <div className="absolute top-3 left-3 flex gap-2">
                        <span className="px-2 py-1 bg-background/80 backdrop-blur-md rounded-lg text-[10px] font-bold text-primary uppercase tracking-wider border border-primary/20">
                          {product.category}
                        </span>
                        <span className={`px-2 py-1 bg-background/80 backdrop-blur-md rounded-lg text-[10px] font-bold uppercase tracking-wider border ${
                          product.condition === 'New' ? 'text-green-500 border-green-500/20' : 
                          product.condition === 'Refurbished' ? 'text-blue-500 border-blue-500/20' : 
                          'text-orange-500 border-orange-500/20'
                        }`}>
                          {product.condition}
                        </span>
                      </div>
                    </div>
                    <div className="p-4 flex-1 flex flex-col">
                      <div className="flex justify-between items-start mb-2 gap-2">
                        <h3 className="font-bold text-foreground line-clamp-1">{product.name}</h3>
                        <div className="text-lg font-bold text-primary">₹{product.price}</div>
                      </div>
                      <p className="text-xs text-muted-foreground mb-4 line-clamp-2 flex-1">
                        {product.description}
                      </p>
                      <div className="flex items-center justify-between mt-auto pt-4 border-t border-border/30">
                        <div className="flex items-center gap-2">
                           <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-[10px] font-bold text-primary italic">
                              {product.seller?.name?.charAt(0) || 'S'}
                           </div>
                           <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-tight">
                              {product.seller?.name || 'Seller'}
                           </span>
                        </div>
                        <button 
                          onClick={() => handleBuyProduct(product._id)}
                          disabled={loadingContact}
                          className="px-4 py-1.5 bg-primary text-primary-foreground rounded-lg text-xs font-bold hover:opacity-90 transition-opacity disabled:opacity-50"
                        >
                          {loadingContact ? 'Loading...' : 'View Contact'}
                        </button>
                      </div>
                    </div>
                  </GlassCard>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-muted/10 rounded-3xl border-2 border-dashed border-border/50">
              <Package className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-foreground opacity-50">No products found</h3>
              <p className="text-muted-foreground text-sm">Be the first one to list an item in this category!</p>
            </div>
          )
        ) : (
          /* My Activity Content */
          <div className="grid lg:grid-cols-2 gap-8">
            {/* My Listings */}
            <div className="flex flex-col gap-4">
               <h3 className="text-xl font-bold flex items-center gap-2">
                  <Tag className="w-5 h-5 text-warning" />
                  Your Listings
               </h3>
               <div className="flex flex-col gap-3">
                  {myListings.length > 0 ? (
                    myListings.map(p => (
                      <GlassCard key={p._id} className="p-4 flex items-center justify-between border-border/30" hover={false}>
                        <div className="flex items-center gap-4">
                           <div className="w-12 h-12 rounded-xl bg-muted/50 flex items-center justify-center">
                              <Package className="w-6 h-6 text-muted-foreground/50" />
                           </div>
                           <div>
                              <div className="font-bold text-sm">{p.name}</div>
                              <div className="text-xs text-muted-foreground">₹{p.price} • {p.status}</div>
                           </div>
                        </div>
                        {p.status === 'Available' && (
                          <div className="flex items-center gap-2">
                             <div className="px-2 py-1 bg-green-500/10 text-green-500 rounded text-[10px] font-bold">LIVE</div>
                          </div>
                        )}
                        {p.status === 'Sold' && (
                           <div className="px-2 py-1 bg-secondary/10 text-secondary rounded text-[10px] font-bold">SOLD</div>
                        )}
                      </GlassCard>
                    ))
                  ) : (
                    <div className="p-8 text-center bg-muted/10 rounded-2xl border border-dashed border-border/50">
                      <p className="text-xs text-muted-foreground">You haven't listed anything yet.</p>
                    </div>
                  )}
               </div>
            </div>

            {/* My Purchases */}
            <div className="flex flex-col gap-4">
               <h3 className="text-xl font-bold flex items-center gap-2">
                  <History className="w-5 h-5 text-secondary" />
                  Recent Purchases
               </h3>
               <div className="flex flex-col gap-3">
                  {myPurchases.length > 0 ? (
                    myPurchases.map(p => (
                      <GlassCard key={p._id} className="p-4 flex items-center justify-between border-border/30" hover={false}>
                        <div className="flex items-center gap-4">
                           <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center">
                              <CheckCircle className="w-6 h-6 text-secondary" />
                           </div>
                           <div>
                              <div className="font-bold text-sm">{p.name}</div>
                              <div className="text-xs text-muted-foreground">₹{p.price} • Bought from {p.seller?.name || 'Seller'}</div>
                           </div>
                        </div>
                      </GlassCard>
                    ))
                  ) : (
                    <div className="p-8 text-center bg-muted/10 rounded-2xl border border-dashed border-border/50">
                      <p className="text-xs text-muted-foreground">No purchases yet. Start shopping!</p>
                    </div>
                  )}
               </div>
            </div>
          </div>
        )}

        {/* Add Product Modal */}
        <AnimatePresence>
          {showAddModal && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowAddModal(false)}
                className="absolute inset-0 bg-background/80 backdrop-blur-md"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative w-full max-w-xl bg-card border border-border rounded-3xl overflow-hidden shadow-2xl"
              >
                <div className="p-6 border-b border-border/50 flex items-center justify-between bg-primary/5">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/20 rounded-xl text-primary">
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    <h2 className="text-xl font-bold">List Recycled Product</h2>
                  </div>
                  <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-muted rounded-full transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleCreateProduct} className="p-6 flex flex-col gap-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider ml-1">Product Name</label>
                      <input 
                        type="text" 
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                        className="w-full bg-muted/30 border border-border/50 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                        placeholder="e.g. Recycled Glass Vase"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider ml-1">Price (₹)</label>
                      <input 
                        type="number" 
                        required
                        value={formData.price}
                        onChange={(e) => setFormData({...formData, price: e.target.value})}
                        className="w-full bg-muted/30 border border-border/50 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                        placeholder="0.00"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider ml-1">Category</label>
                      <select 
                        value={formData.category}
                        onChange={(e) => setFormData({...formData, category: e.target.value})}
                        className="w-full bg-muted/30 border border-border/50 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                      >
                        {categories.filter(c => c !== 'All').map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider ml-1">Condition</label>
                      <select 
                        value={formData.condition}
                        onChange={(e) => setFormData({...formData, condition: e.target.value})}
                        className="w-full bg-muted/30 border border-border/50 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                      >
                        <option value="New">New</option>
                        <option value="Used">Used</option>
                        <option value="Refurbished">Refurbished</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider ml-1">Description</label>
                    <textarea 
                      required
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                      className="w-full bg-muted/30 border border-border/50 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 min-h-[100px] resize-none"
                      placeholder="Describe the product and its recycled content..."
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider ml-1">Product Image</label>
                    <div className="relative group/file">
                      <input 
                        type="file" 
                        accept="image/*"
                        required
                        onChange={(e) => setFormData({...formData, image: e.target.files?.[0] || null})}
                        className="w-full bg-muted/30 border border-border/50 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 file:mr-4 file:py-1 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider ml-1">Listing Location</label>
                    <div className="flex items-center gap-2 bg-muted/30 border border-border/50 rounded-xl px-4 py-3 text-sm text-muted-foreground">
                      <MapPin className="w-4 h-4 text-primary" />
                      {userLocation ? (
                        <span>{userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)} (Current Location)</span>
                      ) : (
                        <span>Detecting location...</span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex gap-4">
                    <button 
                      type="button"
                      onClick={() => setShowAddModal(false)}
                      className="flex-1 py-4 px-6 rounded-2xl font-bold bg-muted/50 text-foreground hover:bg-muted transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 py-4 px-6 rounded-2xl font-bold bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                    >
                      {isSubmitting ? (
                        <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin"></div>
                      ) : (
                        <>
                          <Tag className="w-5 h-5" />
                          List Product
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Seller Contact Modal */}
        <AnimatePresence>
          {showContactModal && sellerContact && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowContactModal(false)}
                className="absolute inset-0 bg-background/80 backdrop-blur-md"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative w-full max-w-md bg-card border border-border rounded-3xl overflow-hidden shadow-2xl"
              >
                <div className="p-6 border-b border-border/50 flex items-center justify-between bg-primary/5">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/20 rounded-xl text-primary">
                      <Phone className="w-5 h-5" />
                    </div>
                    <h2 className="text-xl font-bold">Seller Contact Details</h2>
                  </div>
                  <button onClick={() => setShowContactModal(false)} className="p-2 hover:bg-muted rounded-full transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 flex flex-col gap-6">
                  {selectedProduct && (
                    <div className="bg-muted/30 rounded-xl p-4">
                      <h3 className="font-bold text-sm text-muted-foreground mb-2">Product Details</h3>
                      <div className="space-y-1">
                        <div className="font-semibold">{selectedProduct.name}</div>
                        <div className="text-lg font-bold text-primary">₹{selectedProduct.price}</div>
                        <div className="text-sm text-muted-foreground">{selectedProduct.description}</div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-4">
                    <h3 className="font-bold text-sm text-muted-foreground">Contact Information</h3>
                    
                    <div className="flex items-center gap-3 bg-muted/30 rounded-xl p-4">
                      <div className="p-2 bg-primary/10 rounded-lg text-primary">
                        <Store className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-semibold">{sellerContact.name}</div>
                        <div className="text-sm text-muted-foreground">Seller</div>
                      </div>
                    </div>

                    {sellerContact.mobile && (
                      <div className="flex items-center gap-3 bg-muted/30 rounded-xl p-4">
                        <div className="p-2 bg-green-500/10 rounded-lg text-green-500">
                          <Phone className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-semibold">{sellerContact.mobile}</div>
                          <div className="text-sm text-muted-foreground">Mobile Number</div>
                        </div>
                        <button
                          onClick={() => navigator.clipboard.writeText(sellerContact.mobile)}
                          className="ml-auto px-3 py-1 bg-green-500/10 text-green-500 rounded-lg text-xs font-medium hover:bg-green-500/20 transition-colors"
                        >
                          Copy
                        </button>
                      </div>
                    )}

                    <div className="flex items-center gap-3 bg-muted/30 rounded-xl p-4">
                      <div className="p-2 bg-blue-500/10 rounded-lg text-blue-500">
                        <Mail className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-semibold">{sellerContact.email}</div>
                        <div className="text-sm text-muted-foreground">Email Address</div>
                      </div>
                      <button
                        onClick={() => navigator.clipboard.writeText(sellerContact.email)}
                        className="ml-auto px-3 py-1 bg-blue-500/10 text-blue-500 rounded-lg text-xs font-medium hover:bg-blue-500/20 transition-colors"
                      >
                        Copy
                      </button>
                    </div>
                  </div>

                  <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
                      <div className="text-sm text-yellow-800">
                        <div className="font-semibold mb-1">Contact the seller directly</div>
                        <div>Use the contact details above to reach out to the seller about this product.</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <button 
                      onClick={() => setShowContactModal(false)}
                      className="flex-1 py-4 px-6 rounded-2xl font-bold bg-muted/50 text-foreground hover:bg-muted transition-colors"
                    >
                      Close
                    </button>
                    <button 
                      onClick={handleConfirmPurchase}
                      className="flex-1 py-4 px-6 rounded-2xl font-bold bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity"
                    >
                      Mark as Purchased
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
};

export default Marketplace;
