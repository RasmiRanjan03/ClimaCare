import { useState, useEffect } from "react";
import { useAppContext } from "@/context/AppContext";
import { getCurrentPosition } from "@/lib/geolocation";
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Plus, Navigation, X, Info, Edit2, Save, AlertCircle, Trash2 } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import GlassCard from "@/components/GlassCard";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// Color-coded dustbin icons
const emptyDustbinSvg = encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40">
    <rect x="5" y="10" width="30" height="25" fill="#22c55e" stroke="#16a34a" stroke-width="2" rx="3"/>
    <rect x="8" y="5" width="6" height="8" fill="#22c55e" stroke="#16a34a" stroke-width="1" rx="1"/>
    <rect x="26" y="5" width="6" height="8" fill="#22c55e" stroke="#16a34a" stroke-width="1" rx="1"/>
    <text x="20" y="25" text-anchor="middle" fill="white" font-size="8" font-weight="bold">E</text>
  </svg>
`);

const midDustbinSvg = encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40">
    <rect x="5" y="10" width="30" height="25" fill="#f59e0b" stroke="#d97706" stroke-width="2" rx="3"/>
    <rect x="8" y="5" width="6" height="8" fill="#f59e0b" stroke="#d97706" stroke-width="1" rx="1"/>
    <rect x="26" y="5" width="6" height="8" fill="#f59e0b" stroke="#d97706" stroke-width="1" rx="1"/>
    <text x="20" y="25" text-anchor="middle" fill="white" font-size="8" font-weight="bold">M</text>
  </svg>
`);

const fullDustbinSvg = encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40">
    <rect x="5" y="10" width="30" height="25" fill="#dc2626" stroke="#b91c1c" stroke-width="2" rx="3"/>
    <rect x="8" y="5" width="6" height="8" fill="#dc2626" stroke="#b91c1c" stroke-width="1" rx="1"/>
    <rect x="26" y="5" width="6" height="8" fill="#dc2626" stroke="#b91c1c" stroke-width="1" rx="1"/>
    <text x="20" y="25" text-anchor="middle" fill="white" font-size="8" font-weight="bold">F</text>
  </svg>
`);

const emptyDustbinIcon = new L.Icon({
  iconUrl: `data:image/svg+xml,${emptyDustbinSvg}`,
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40],
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  shadowSize: [41, 41],
});

const midDustbinIcon = new L.Icon({
  iconUrl: `data:image/svg+xml,${midDustbinSvg}`,
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40],
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  shadowSize: [41, 41],
});

const fullDustbinIcon = new L.Icon({
  iconUrl: `data:image/svg+xml,${fullDustbinSvg}`,
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40],
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  shadowSize: [41, 41],
});

const dustbinIcon = new L.Icon({
  iconUrl: "/dustbin.svg",
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40],
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  shadowSize: [41, 41],
});

const userLocationSvg = encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 50" width="40" height="50">
    <path d="M20 0 C9 0 0 9 0 20 C0 34 20 50 20 50 C20 50 40 34 40 20 C40 9 31 0 20 0Z" fill="#dc2626" stroke="#b91c1c" stroke-width="1.5"/>
    <circle cx="20" cy="20" r="7" fill="white"/>
    <circle cx="20" cy="20" r="4" fill="#dc2626"/>
  </svg>
`);

const userLocationIcon = new L.Icon({
  iconUrl: `data:image/svg+xml,${userLocationSvg}`,
  iconSize: [40, 50], iconAnchor: [20, 50], popupAnchor: [0, -52],
});

const selectedLocationSvg = encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 50" width="40" height="50">
    <path d="M20 0 C9 0 0 9 0 20 C0 34 20 50 20 50 C20 50 40 34 40 20 C40 9 31 0 20 0Z" fill="#16a34a" stroke="#15803d" stroke-width="1.5"/>
    <circle cx="20" cy="20" r="7" fill="white"/>
    <circle cx="20" cy="20" r="4" fill="#16a34a"/>
  </svg>
`);

const selectedLocationIcon = new L.Icon({
  iconUrl: `data:image/svg+xml,${selectedLocationSvg}`,
  iconSize: [40, 50], iconAnchor: [20, 50], popupAnchor: [0, -52],
});

// Handles map click to pick location
const MapClickHandler = ({
  enabled,
  onLocationPick,
}: {
  enabled: boolean;
  onLocationPick: (lat: number, lng: number) => void;
}) => {
  useMapEvents({
    click(e) {
      if (enabled) {
        onLocationPick(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
};

const DustbinLocator = () => {
  const { dustbins, addDustbin, fetchNearbyDustbins, loading, error, token } = useAppContext();
  const [selected, setSelected] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [addForm, setAddForm] = useState({ name: "", image: null, status: "empty" });
  const [addLoading, setAddLoading] = useState(false);
  const [nearest, setNearest] = useState<any[]>([]);

  // New states for editing
  const [editingDustbin, setEditingDustbin] = useState<any>(null);
  const [editForm, setEditForm] = useState({ name: "", status: "" });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  // New states for map-click location picking
  const [pickingLocation, setPickingLocation] = useState(false);
  const [pickedLocation, setPickedLocation] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    getCurrentPosition()
      .then(setUserLocation)
      .catch(() => setUserLocation({ lat: 20.317, lng: 85.731 }));
  }, []);

  const handleAddDustbinClick = () => {
    setPickingLocation(true);
    setPickedLocation(null);
    setShowAddForm(false);
  };

  const handleLocationPick = (lat: number, lng: number) => {
    setPickedLocation({ lat, lng });
    setPickingLocation(false);
    setShowAddForm(true);
  };

  const handleAddDustbin = async (e: React.FormEvent) => {
    e.preventDefault();
    const location = pickedLocation || userLocation;
    if (!addForm.name || !addForm.image || !location) return;
    setAddLoading(true);
    const formData = new FormData();
    formData.append("name", addForm.name);
    formData.append("lat", String(location.lat));
    formData.append("lng", String(location.lng));
    formData.append("image", addForm.image);
    formData.append("status", addForm.status);
    formData.append("reportedBy", "Anonymous");
    await addDustbin(formData);
    setShowAddForm(false);
    setPickedLocation(null);
    setAddForm({ name: "", image: null, status: "empty" });
    setAddLoading(false);
  };

  const handleFindNearest = async () => {
    if (!userLocation) return;
    const bins = await fetchNearbyDustbins(userLocation.lat, userLocation.lng);
    setNearest(bins);
  };

  const handleEditDustbin = (dustbin: any) => {
    setEditingDustbin(dustbin);
    setEditForm({ name: dustbin.name, status: dustbin.status });
    setEditError("");
  };

  const handleUpdateDustbin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDustbin) return;
    
    setEditLoading(true);
    setEditError("");
    
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/dustbins/${editingDustbin._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(editForm)
      });
      
      const data = await response.json();
      
      if (data.status === 'success') {
        // Update the dustbin in the local state
        const updatedDustbins = dustbins.map((d: any) => 
          d._id === editingDustbin._id ? data.data : d
        );
        // Update context if available
        if (window.location.pathname === '/dustbin') {
          window.location.reload();
        }
        setEditingDustbin(null);
        setEditForm({ name: "", status: "" });
      } else {
        setEditError(data.message || 'Failed to update dustbin');
      }
    } catch (err) {
      setEditError('Failed to update dustbin. Please try again.');
    } finally {
      setEditLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingDustbin(null);
    setEditForm({ name: "", status: "" });
    setEditError("");
  };

  const handleDeleteDustbin = async (dustbin: any) => {
    if (!window.confirm(`Are you sure you want to delete "${dustbin.name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/dustbins/${dustbin._id}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      
      const data = await response.json();
      
      if (data.status === 'success') {
        // Remove the dustbin from the local state
        const updatedDustbins = dustbins.filter((d: any) => d._id !== dustbin._id);
        // Update context if available
        if (window.location.pathname === '/dustbin') {
          window.location.reload();
        }
      } else {
        alert(data.message || 'Failed to delete dustbin');
      }
    } catch (err) {
      alert('Failed to delete dustbin. Please try again.');
    }
  };

  // Function to get dustbin icon based on status
  const getDustbinIcon = (status: string) => {
    switch (status) {
      case 'full':
        return fullDustbinIcon;
      case 'mid':
        return midDustbinIcon;
      case 'empty':
        return emptyDustbinIcon;
      default:
        return dustbinIcon;
    }
  };

  return (
    <DashboardLayout>
      <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">Dustbin Locator</h1>
          <p className="text-muted-foreground">Find and report nearby waste disposal points</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleAddDustbinClick}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm"
        >
          <Plus className="w-4 h-4" />
          Add Dustbin
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleFindNearest}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-secondary text-secondary-foreground font-semibold text-sm ml-2"
        >
          <Navigation className="w-4 h-4" />
          Find Nearest
        </motion.button>
      </div>

      {/* Picking location banner */}
      <AnimatePresence>
        {pickingLocation && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-4 flex items-center justify-between px-5 py-3 rounded-xl bg-yellow-500/20 border border-yellow-500/40 text-yellow-400 text-sm font-medium"
          >
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              Click on the map to select the dustbin location
            </div>
            <button
              onClick={() => setPickingLocation(false)}
              className="text-yellow-400 hover:text-yellow-200"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid lg:grid-cols-3 gap-6">
        <GlassCard
          className={`lg:col-span-2 min-h-[400px] relative overflow-hidden ${pickingLocation ? "ring-2 ring-yellow-500 cursor-crosshair" : ""}`}
          hover={false}
        >
          <MapContainer
            center={userLocation ? [userLocation.lat, userLocation.lng] : [20.2105266, 85.6812116]}
            zoom={15}
            scrollWheelZoom={true}
            className="h-[400px] w-full rounded-xl z-0"
          >
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {/* Map click handler */}
            <MapClickHandler enabled={pickingLocation} onLocationPick={handleLocationPick} />

            {/* User location marker */}
            {userLocation && (
              <Marker position={[userLocation.lat, userLocation.lng]} icon={userLocationIcon}>
                <Popup>You are here</Popup>
              </Marker>
            )}

            {/* Picked location marker (green) */}
            {pickedLocation && (
              <Marker position={[pickedLocation.lat, pickedLocation.lng]} icon={selectedLocationIcon}>
                <Popup>Selected dustbin location</Popup>
              </Marker>
            )}

            {/* Dustbin markers */}
            {(nearest.length > 0 ? nearest : dustbins).map((d) => (
              <Marker
                key={d._id}
                position={[d.lat, d.lng]}
                icon={getDustbinIcon(d.status)}
                eventHandlers={{ click: () => setSelected(d._id) }}
              >
                <Popup>
                  <div className="p-2">
                    <div className="font-bold text-lg mb-2">{d.name}</div>
                    <img src={d.imageUrl} alt={d.name} className="w-32 h-20 object-cover rounded mb-2" />
                    <div className="text-sm space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">Status:</span>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          d.status === 'full' ? 'bg-red-100 text-red-700' : 
                          d.status === 'mid' ? 'bg-yellow-100 text-yellow-700' : 
                          'bg-green-100 text-green-700'
                        }`}>{d.status}</span>
                      </div>
                      <div>Reported by: {d.reportedBy}</div>
                      <div>{new Date(d.createdAt).toLocaleString()}</div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      {token ? (
                        <>
                          <button
                            className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                            onClick={() => handleEditDustbin(d)}
                          >
                            <Edit2 className="w-3 h-3 inline mr-1" />
                            Edit
                          </button>
                          <button
                            className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
                            onClick={() => handleDeleteDustbin(d)}
                          >
                            <Trash2 className="w-3 h-3 inline mr-1" />
                            Delete
                          </button>
                        </>
                      ) : (
                        <div className="px-3 py-1 bg-gray-400 text-white rounded text-sm">
                          Please login to edit/delete
                        </div>
                      )}
                      <button
                        className="px-3 py-1 bg-primary text-primary-foreground rounded text-sm"
                        onClick={() =>
                          window.open(
                            `https://www.google.com/maps/dir/?api=1&origin=${userLocation?.lat},${userLocation?.lng}&destination=${d.lat},${d.lng}`,
                            "_blank"
                          )
                        }
                      >
                        Get Direction
                      </button>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </GlassCard>

        {/* List */}
        <div className="space-y-3 max-h-[600px] overflow-y-auto w-full overflow-x-hidden">
          <h3 className="text-lg font-semibold text-foreground mb-3">
            {nearest.length > 0 ? "Nearest Dustbins" : "All Dustbins"}
          </h3>
          {(nearest.length > 0 ? nearest : dustbins).map((d, i) => (
            <motion.div
              key={d._id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
            >
              <GlassCard
                className={`cursor-pointer ${selected === d._id ? "glow-primary" : ""}`}
                hover
                glowColor="secondary"
              >
                <div onClick={() => setSelected(d._id)} className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-muted/50">
                    <Trash2 className="w-4 h-4 text-secondary" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-foreground">{d.name}</div>
                    <div className="text-xs text-muted-foreground">Reported by {d.reportedBy}</div>
                  </div>
                  <MapPin className="w-4 h-4 text-muted-foreground" />
                </div>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Details Button */}
      <motion.div className="mt-6">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowDetails(!showDetails)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm"
        >
          <Info className="w-4 h-4" />
          {showDetails ? "Hide Details" : "Details"}
        </motion.button>

        <AnimatePresence>
          {showDetails && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <GlassCard className="mt-4" hover={false}>
                <h3 className="text-lg font-semibold text-foreground mb-4">Search Filters</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Waste Type</label>
                    <select className="w-full bg-muted/50 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
                      <option>All Types</option>
                      <option>Recyclable</option>
                      <option>General Waste</option>
                      <option>E-Waste</option>
                      <option>Organic</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Max Distance (m)</label>
                    <input type="number" className="w-full bg-muted/50 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" placeholder="e.g. 500" />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Condition</label>
                    <select className="w-full bg-muted/50 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
                      <option>Any</option>
                      <option>New</option>
                      <option>Good</option>
                      <option>Fair</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Sort By</label>
                    <select className="w-full bg-muted/50 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
                      <option>Distance</option>
                      <option>Condition</option>
                      <option>Type</option>
                    </select>
                  </div>
                </div>
                <button className="mt-4 px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity">
                  Apply Filters
                </button>
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Add Dustbin Modal */}
      <AnimatePresence>
        {showAddForm && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddForm(false)}
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md"
            >
              <GlassCard hover={false} className="glass-strong">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-foreground">Report New Dustbin</h3>
                  <button onClick={() => setShowAddForm(false)} className="text-muted-foreground hover:text-foreground">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <form className="space-y-4" onSubmit={handleAddDustbin}>
                  <div>
                    <label className="text-sm text-muted-foreground mb-1 block">Name</label>
                    <input
                      className="w-full bg-muted/50 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                      value={addForm.name}
                      onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground mb-1 block">Photo</label>
                    <input
                      type="file"
                      accept="image/*"
                      className="w-full"
                      onChange={e => setAddForm(f => ({ ...f, image: e.target.files?.[0] || null }))}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground mb-1 block">Status</label>
                    <select
                      className="w-full bg-muted/50 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                      value={addForm.status}
                      onChange={e => setAddForm(f => ({ ...f, status: e.target.value }))}
                    >
                      <option value="empty">Empty</option>
                      <option value="mid">Mid Level</option>
                      <option value="full">Full</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground mb-1 block">Selected Location</label>
                    <div className="flex items-center gap-2 bg-muted/50 border border-border rounded-lg px-3 py-2.5">
                      <MapPin className="w-4 h-4 text-green-500" />
                      <span className="text-sm text-muted-foreground">
                        {pickedLocation
                          ? `${pickedLocation.lat.toFixed(5)}, ${pickedLocation.lng.toFixed(5)}`
                          : "No location selected"}
                      </span>
                      {/* Allow re-picking */}
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddForm(false);
                          setPickingLocation(true);
                        }}
                        className="ml-auto text-xs text-primary underline"
                      >
                        Change
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
                    disabled={addLoading || !pickedLocation}
                  >
                    {addLoading ? "Submitting..." : "Submit Report"}
                  </button>
                </form>
              </GlassCard>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Edit Dustbin Modal */}
      <AnimatePresence>
        {editingDustbin && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingDustbin(null)}
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md"
            >
              <GlassCard hover={false} className="glass-strong">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-foreground">Edit Dustbin</h3>
                  <button onClick={handleCancelEdit} className="text-muted-foreground hover:text-foreground">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <form className="space-y-4" onSubmit={handleUpdateDustbin}>
                  <div>
                    <label className="text-sm text-muted-foreground mb-1 block">Name</label>
                    <input
                      className="w-full bg-muted/50 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                      value={editForm.name}
                      onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground mb-1 block">Status</label>
                    <select
                      className="w-full bg-muted/50 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                      value={editForm.status}
                      onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))}
                    >
                      <option value="empty">Empty</option>
                      <option value="mid">Mid Level</option>
                      <option value="full">Full</option>
                    </select>
                  </div>
                  {editError && (
                    <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <AlertCircle className="w-4 h-4 text-red-600" />
                      <span className="text-sm text-red-700">{editError}</span>
                    </div>
                  )}
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
                      disabled={editLoading}
                    >
                      {editLoading ? "Updating..." : "Update"}
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="flex-1 py-3 rounded-xl bg-secondary text-secondary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </GlassCard>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
};

export default DustbinLocator;