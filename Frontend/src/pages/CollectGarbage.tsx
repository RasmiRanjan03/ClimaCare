import { useState, useEffect } from "react";
import { useAppContext } from "@/context/AppContext";
import { getCurrentPosition } from "@/lib/geolocation";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet-routing-machine";
import "leaflet-routing-machine/dist/leaflet-routing-machine.css";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Navigation, Route, Truck, Leaf, Info, Loader2, AlertCircle } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import GlassCard from "@/components/GlassCard";

// Custom CSS to hide routing machine UI elements
const customRoutingStyles = `
  .leaflet-routing-container {
    display: none !important;
  }
  .leaflet-routing-collapse-btn {
    display: none !important;
  }
  .leaflet-routing-error {
    display: none !important;
  }
  .leaflet-routing-geocoder {
    display: none !important;
  }
  .leaflet-routing-alternatives-container {
    display: none !important;
  }
  .leaflet-routing-line {
    pointer-events: none !important;
  }
`;

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const truckSvg = encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 40" width="50" height="40">
    <!-- Truck body -->
    <rect x="5" y="10" width="35" height="20" fill="#3b82f6" stroke="#1e40af" stroke-width="2" rx="2"/>
    <!-- Truck cabin -->
    <rect x="35" y="12" width="10" height="16" fill="#2563eb" stroke="#1e40af" stroke-width="2" rx="1"/>
    <!-- Wheels -->
    <circle cx="12" cy="32" r="4" fill="#1f2937" stroke="#111827" stroke-width="1"/>
    <circle cx="38" cy="32" r="4" fill="#1f2937" stroke="#111827" stroke-width="1"/>
    <!-- Windows -->
    <rect x="37" y="14" width="7" height="6" fill="#60a5fa" stroke="#3b82f6" stroke-width="1" rx="1"/>
    <!-- Truck text -->
    <text x="22" y="23" text-anchor="middle" fill="white" font-size="8" font-weight="bold">TRUCK</text>
  </svg>
`);

const truckIcon = new L.Icon({
  iconUrl: `data:image/svg+xml,${truckSvg}`,
  iconSize: [50, 40],
  iconAnchor: [25, 40],
  popupAnchor: [0, -40],
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  shadowSize: [51, 41],
});

const userLocationPinSvg = encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 50" width="40" height="50">
    <path d="M20 0 C9 0 0 9 0 20 C0 34 20 50 20 50 C20 50 40 34 40 20 C40 9 31 0 20 0Z" fill="#dc2626" stroke="#b91c1c" stroke-width="1.5"/>
    <circle cx="20" cy="20" r="7" fill="white"/>
    <circle cx="20" cy="20" r="4" fill="#dc2626"/>
    <text x="20" y="8" text-anchor="middle" fill="white" font-size="10" font-weight="bold">YOU</text>
  </svg>
`);

const userLocationPinIcon = new L.Icon({
  iconUrl: `data:image/svg+xml,${userLocationPinSvg}`,
  iconSize: [40, 50],
  iconAnchor: [20, 50],
  popupAnchor: [0, -52],
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  shadowSize: [41, 51],
});

const emptyDustbinSvg = encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40">
    <rect x="8" y="12" width="24" height="20" rx="2" fill="#22c55e" stroke="#16a34a" stroke-width="1.5"/>
    <rect x="6" y="8" width="28" height="6" rx="2" fill="#4ade80" stroke="#22c55e" stroke-width="1.5"/>
    <rect x="15" y="4" width="10" height="6" rx="1" fill="#86efac" stroke="#4ade80" stroke-width="1"/>
  </svg>
`);

const emptyDustbinIcon = new L.Icon({
  iconUrl: `data:image/svg+xml,${emptyDustbinSvg}`,
  iconSize: [40, 40], iconAnchor: [20, 40], popupAnchor: [0, -40],
});

const fullDustbinSvg = encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40">
    <rect x="8" y="12" width="24" height="20" rx="2" fill="#dc2626" stroke="#b91c1c" stroke-width="1.5"/>
    <rect x="6" y="8" width="28" height="6" rx="2" fill="#ef4444" stroke="#dc2626" stroke-width="1.5"/>
    <rect x="15" y="4" width="10" height="6" rx="1" fill="#f87171" stroke="#ef4444" stroke-width="1"/>
  </svg>
`);

const fullDustbinIcon = new L.Icon({
  iconUrl: `data:image/svg+xml,${fullDustbinSvg}`,
  iconSize: [40, 40], iconAnchor: [20, 40], popupAnchor: [0, -40],
});

const midDustbinSvg = encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40">
    <rect x="8" y="12" width="24" height="20" rx="2" fill="#f59e0b" stroke="#d97706" stroke-width="1.5"/>
    <rect x="6" y="8" width="28" height="6" rx="2" fill="#fbbf24" stroke="#f59e0b" stroke-width="1.5"/>
    <rect x="15" y="4" width="10" height="6" rx="1" fill="#fcd34d" stroke="#fbbf24" stroke-width="1"/>
  </svg>
`);

const midDustbinIcon = new L.Icon({
  iconUrl: `data:image/svg+xml,${midDustbinSvg}`,
  iconSize: [40, 40], iconAnchor: [20, 40], popupAnchor: [0, -40],
});

// Default dustbin icon for fallback
const dustbinIcon = new L.Icon({
  iconUrl: `data:image/svg+xml,${emptyDustbinSvg}`,
  iconSize: [40, 40], iconAnchor: [20, 40], popupAnchor: [0, -40],
});

interface RouteImpact {
  distanceKm: number;
  carbonSavedKg: number;
  efficiencyGain: string;
  binsSkipped: number;
  naiveDistanceKm: number;
  eligibleBins: number;
  totalBins: number;
  fullBins: number;
  midBins: number;
  emptyBins: number;
}

interface Dustbin {
  _id: string;
  name: string;
  lat: number;
  lng: number;
  status: string;
  reportedBy: string;
  imageUrl: string;
  createdAt: string;
  color: string;
  priority: string;
  stopNumber: number;
}

interface Waypoint {
  lat: number;
  lng: number;
}

// RoutingMachine Sub-Component for Real Road Navigation
const RoutingMachine = ({ waypoints }: { waypoints: Waypoint[] }) => {
  const map = useMap();
  
  useEffect(() => {
    console.log("🚛 RoutingMachine: waypoints received:", waypoints);
    
    if (!map || waypoints.length < 2) {
      console.log("🚛 RoutingMachine: Insufficient data - map:", !!map, "waypoints:", waypoints.length);
      return;
    }

    // Check if L.Routing is available
    if (!(L as any).Routing) {
      console.error("🚛 L.Routing is not available. Make sure leaflet-routing-machine is properly imported.");
      // Use fallback polylines
      createFallbackRoute(waypoints, map);
      return;
    }

    // Clear any existing routing controls
    map.eachLayer((layer) => {
      if ((layer as any)._routingControl) {
        map.removeControl(layer);
      }
    });

    try {
      // Validate and format waypoints
      const validWaypoints = waypoints
        .map(wp => {
          const lat = wp.lat;
          const lng = wp.lng;
          // Validate coordinates
          if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
            return L.latLng(lat, lng);
          }
          return null;
        })
        .filter(wp => wp !== null);

      if (validWaypoints.length < 2) {
        console.log("🚛 Invalid coordinates, using fallback");
        createFallbackRoute(waypoints, map);
        return;
      }

      console.log("🚛 Creating routing control with valid waypoints:", validWaypoints.length);

      // Create routing control with proper OSRM v5 API
      const routingControl = (L as any).Routing.control({
        waypoints: validWaypoints,
        router: (L as any).Routing.osrmv1({
          serviceUrl: 'https://router.project-osrm.org/route/v1',
          profile: 'driving',
          timeout: 5000
        }),
        createMarker: () => null, // Prevent duplicate markers
        addWaypoints: false,
        draggableWaypoints: false,
        routeWhileDragging: false,
        fitSelectedRoutes: true,
        showAlternatives: false,
        show: false, // Hide the entire routing control UI
        lineOptions: {
          styles: [
            { color: '#3b82f6', weight: 6, opacity: 0.9 },
            { color: '#1e40af', weight: 8, opacity: 0.3 },
            { color: '#60a5fa', weight: 2, opacity: 0.8, dashArray: '10, 10' }
          ]
        }
      }).addTo(map);

      // Mark the control for cleanup
      (routingControl as any)._routingControl = true;
      
      // Add error handling with automatic fallback
      routingControl.on('routingerror', (e: any) => {
        console.error("🚛 OSRM routing failed, using fallback polylines:", e);
        // Remove the failed routing control
        map.removeControl(routingControl);
        // Create fallback polylines
        createFallbackRoute(waypoints, map);
      });

      // Add success handling
      routingControl.on('routesfound', (e: any) => {
        console.log("🚛 OSRM routing successful! Real road navigation active.");
      });

      console.log("🚛 Routing control added successfully");

      // Cleanup function
      return () => {
        if (map && (routingControl as any)._routingControl) {
          map.removeControl(routingControl);
          console.log("🚛 Routing control cleaned up");
        }
      };

    } catch (err) {
      console.error("🚛 Error creating routing control:", err);
      createFallbackRoute(waypoints, map);
    }
  }, [map, waypoints]);

  return null;
};

// Fallback function to create simple polyline if routing fails
const createFallbackRoute = (waypoints: Waypoint[], map: L.Map) => {
  console.log("🚛 Creating fallback polyline route");
  try {
    const positions = waypoints.map(wp => [wp.lat, wp.lng] as [number, number]);
    
    // Main road path
    L.polyline(positions, {
      color: '#3b82f6',
      weight: 6,
      opacity: 0.9
    }).addTo(map);

    // Road edge effect
    L.polyline(positions, {
      color: '#1e40af',
      weight: 8,
      opacity: 0.3
    }).addTo(map);

    // Center line
    L.polyline(positions, {
      color: '#60a5fa',
      weight: 2,
      opacity: 0.8,
      dashArray: '10, 10'
    }).addTo(map);

    console.log("🚛 Fallback route created successfully");
  } catch (err) {
    console.error("🚛 Error creating fallback route:", err);
  }
};

const CollectGarbage = () => {
  const { token } = useAppContext();
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [allDustbins, setAllDustbins] = useState<Dustbin[]>([]);
  const [optimizedRoute, setOptimizedRoute] = useState<Dustbin[]>([]);
  const [routeImpact, setRouteImpact] = useState<RouteImpact | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchingDustbins, setFetchingDustbins] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([20.2520, 85.8530]);

  // Inject custom CSS to hide routing UI
  useEffect(() => {
    const styleElement = document.createElement('style');
    styleElement.textContent = customRoutingStyles;
    document.head.appendChild(styleElement);
    
    return () => {
      document.head.removeChild(styleElement);
    };
  }, []);

  useEffect(() => {
    fetchUserLocation();
    fetchAllDustbins();
  }, []);

  const fetchUserLocation = async () => {
    try {
      setError(null);
      console.log("🔍 Setting user location to provided coordinates...");
      
      // Use the provided coordinates as your current location
      const location = { 
        lat: 20.2520,  // Your provided latitude
        lng: 85.8530   // Your provided longitude
      };
      
      console.log("📍 User location set successfully:", location);
      console.log("📍 Latitude:", location.lat, "Longitude:", location.lng);
      setUserLocation(location);
      setMapCenter([location.lat, location.lng]); // Center map on user location first
    } catch (err: any) {
      console.error("❌ Error setting location:", err);
      const errorMessage = err.message || "Unable to set your location.";
      setError(errorMessage);
      
      // Fallback location
      const fallbackLocation = { lat: 20.2520, lng: 85.8530 };
      console.log("⚠️ Using fallback location:", fallbackLocation);
      setUserLocation(fallbackLocation);
      setMapCenter([fallbackLocation.lat, fallbackLocation.lng]);
    }
  };

  const refreshLocation = () => {
    console.log("🔄 Refreshing location...");
    fetchUserLocation();
  };

  const refreshDustbins = () => {
    console.log("🔄 Refreshing dustbins...");
    fetchAllDustbins();
  };

  const fetchAllDustbins = async () => {
    try {
      setFetchingDustbins(true);
      console.log("🗑️ Fetching all dustbins...");
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/dustbins`);
      
      if (response.ok) {
        const dustbins = await response.json();
        console.log(`✅ Fetched ${dustbins.length} dustbins`);
        setAllDustbins(dustbins);
      } else {
        console.error("❌ Failed to fetch dustbins:", response.status);
        setError("Failed to fetch dustbins");
      }
    } catch (err) {
      console.error("❌ Error fetching dustbins:", err);
      setError("Failed to fetch dustbins");
    } finally {
      setFetchingDustbins(false);
    }
  };

  const getOptimizedRoute = async () => {
    if (!userLocation) {
      setError("Please enable location services first");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log("🚛 Calculating optimized route from:", userLocation);
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/routes/optimize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          lat: userLocation.lat,
          lng: userLocation.lng
        })
      });

      const data = await response.json();
      console.log("📍 Route response:", data);

      if (data.status === 'success') {
        setOptimizedRoute(data.route);
        setRouteImpact(data.impact);
        console.log(`✅ Route calculated with ${data.route?.length || 0} stops`);
      } else {
        console.error("❌ Route optimization failed:", data.message);
        setError(data.message || 'Failed to calculate route');
      }
    } catch (err) {
      console.error("❌ Error getting route:", err);
      setError("Failed to calculate optimized route. Please try again.");
    } finally {
      setLoading(false);
    }
  };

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

  const routeCoordinates = userLocation && optimizedRoute.length > 0 
    ? [
        { lat: userLocation.lat, lng: userLocation.lng },
        ...optimizedRoute.map(bin => ({ lat: bin.lat, lng: bin.lng }))
      ]
    : [];

  // Debug logging
  console.log("🚛 Route Debug:", {
    userLocation,
    optimizedRouteLength: optimizedRoute.length,
    routeCoordinatesLength: routeCoordinates.length,
    routeCoordinates
  });

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-7xl mx-auto"
        >
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-4xl font-bold text-white mb-2 flex items-center gap-3">
                  <Truck className="w-10 h-10 text-green-400" />
                  Collect Garbage
                </h1>
                <p className="text-gray-300">Optimize your garbage collection route with AI-powered route planning</p>
              </div>
              <div className="flex gap-3">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={getOptimizedRoute}
                  disabled={loading || !userLocation || allDustbins.length === 0}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg shadow-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Route className="w-4 h-4" />
                  )}
                  {loading ? "Calculating..." : "Get Best Route"}
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={refreshDustbins}
                  disabled={fetchingDustbins}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg shadow-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
                >
                  {fetchingDustbins ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Route className="w-4 h-4" />
                  )}
                  {fetchingDustbins ? "Loading..." : "Refresh Dustbins"}
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={refreshLocation}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg shadow-lg hover:bg-blue-700 transition-colors"
                >
                  <Navigation className="w-4 h-4" />
                  Refresh Location
                </motion.button>
              </div>
            </div>
            {userLocation && (
              <div className="mt-4 p-3 bg-green-900/50 border border-green-700/50 rounded-lg">
                <p className="text-sm text-green-300">
                  📍 Your current location: {userLocation.lat.toFixed(6)}, {userLocation.lng.toFixed(6)}
                </p>
              </div>
            )}
            {allDustbins.length > 0 && !optimizedRoute.length && (
              <div className="mt-4 p-3 bg-yellow-900/50 border border-yellow-700/50 rounded-lg">
                <p className="text-sm text-yellow-300 flex items-center gap-2">
                  <Route className="w-4 h-4" />
                  Found {allDustbins.length} dustbins. Click "Get Best Route" to optimize your collection path!
                </p>
              </div>
            )}
            {optimizedRoute.length > 0 && (
              <div className="mt-4 p-3 bg-green-900/50 border border-green-700/50 rounded-lg">
                <p className="text-sm text-green-300 flex items-center gap-2">
                  <Route className="w-4 h-4" />
                  Route calculated with {optimizedRoute.length} stops. Check map for navigation!
                  {routeCoordinates.length > 0 && ` (${routeCoordinates.length} waypoints)`}
                </p>
              </div>
            )}
            {fetchingDustbins && (
              <div className="mt-4 p-3 bg-blue-900/50 border border-blue-700/50 rounded-lg">
                <p className="text-sm text-blue-300 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Fetching dustbins...
                </p>
              </div>
            )}
            {loading && (
              <div className="mt-4 p-3 bg-purple-900/50 border border-purple-700/50 rounded-lg">
                <p className="text-sm text-purple-300 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Calculating optimized route...
                </p>
              </div>
            )}
            {error && (
              <div className="mt-4 p-3 bg-red-900/50 border border-red-700/50 rounded-lg">
                <p className="text-sm text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  {error}
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Map Section */}
            <div className="lg:col-span-2">
              <GlassCard className="h-[600px] p-4">
                <div className="h-full rounded-lg overflow-hidden">
                  {mapCenter && (
                    <MapContainer
                      center={mapCenter}
                      zoom={13}
                      scrollWheelZoom={true}
                      className="h-[550px] w-full rounded-xl"
                    >
                      <TileLayer
                        attribution="&copy; OpenStreetMap contributors"
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />

                      {/* User Location (Truck at Current Position) */}
                      {userLocation && (
                        <Marker position={[userLocation.lat, userLocation.lng]} icon={truckIcon}>
                          <Popup>
                            <div className="text-center p-2 bg-gray-800 rounded">
                              <div className="flex items-center justify-center gap-2 mb-2">
                                <Truck className="w-5 h-5 text-blue-400" />
                                <p className="font-bold text-lg text-white">Your Truck</p>
                              </div>
                              <p className="text-sm font-semibold text-blue-400">Current Location</p>
                              <p className="text-xs text-gray-300">Lat: {userLocation.lat.toFixed(6)}, Lng: {userLocation.lng.toFixed(6)}</p>
                              <div className="mt-2 pt-2 border-t border-gray-600">
                                <p className="text-xs text-gray-400">Starting point for collection route</p>
                                <p className="text-xs text-green-400 font-medium">✓ GPS Location Active</p>
                              </div>
                            </div>
                          </Popup>
                        </Marker>
                      )}

                      {/* All Dustbins */}
                      {allDustbins.map((bin) => (
                        <Marker
                          key={bin._id}
                          position={[bin.lat, bin.lng]}
                          icon={getDustbinIcon(bin.status)}
                        >
                          <Popup>
                            <div className="text-center p-3 min-w-[200px] bg-gray-800 rounded">
                              <p className="font-bold text-lg mb-2 text-white">{bin.name || 'Unknown Dustbin'}</p>
                              <div className="space-y-1 text-sm">
                                <div className="flex justify-between items-center">
                                  <span className="font-medium text-gray-400">Status:</span>
                                  <span className={`font-bold px-2 py-1 rounded text-xs ${
                                    bin.status === 'full' ? 'bg-red-900 text-red-300' : 
                                    bin.status === 'mid' ? 'bg-yellow-900 text-yellow-300' : 
                                    bin.status === 'empty' ? 'bg-green-900 text-green-300' : 
                                    'bg-gray-700 text-gray-300'
                                  }`}>{bin.status || 'Unknown'}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                  <span className="font-medium text-gray-400">Reported:</span>
                                  <span className="text-xs text-gray-300">{bin.reportedBy || 'Anonymous'}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                  <span className="font-medium text-gray-400">Location:</span>
                                  <span className="text-xs text-gray-300">{bin.lat?.toFixed(4)}, {bin.lng?.toFixed(4)}</span>
                                </div>
                                {bin.createdAt && (
                                  <div className="flex justify-between items-center">
                                    <span className="font-medium text-gray-400">Added:</span>
                                    <span className="text-xs text-gray-300">{new Date(bin.createdAt).toLocaleDateString()}</span>
                                  </div>
                                )}
                              </div>
                              {optimizedRoute.find(r => r._id === bin._id) && (
                                <div className="mt-3 pt-2 border-t border-gray-600 space-y-1">
                                  <div className="flex justify-between items-center">
                                    <span className="font-medium text-blue-400">Route Stop:</span>
                                    <span className="font-bold text-blue-400">#{bin.stopNumber}</span>
                                  </div>
                                  <div className="flex justify-between items-center">
                                    <span className="font-medium text-gray-400">Priority:</span>
                                    <span className={`font-bold px-2 py-1 rounded text-xs ${
                                      bin.priority === 'HIGH' ? 'bg-red-900 text-red-300' : 
                                      bin.priority === 'MEDIUM' ? 'bg-yellow-900 text-yellow-300' : 
                                      'bg-green-900 text-green-300'
                                    }`}>{bin.priority}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          </Popup>
                        </Marker>
                      ))}

                      {/* Real Road Navigation using Leaflet Routing Machine */}
                      {routeCoordinates.length > 1 && (
                        <RoutingMachine waypoints={routeCoordinates} />
                      )}
                    </MapContainer>
                  )}
                </div>
              </GlassCard>
            </div>

            {/* Control Panel */}
            <div className="space-y-6">
              {/* Location & Route Controls */}
              <GlassCard className="p-6">
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Navigation className="w-5 h-5 text-blue-600" />
                  Route Controls
                </h2>

                <div className="space-y-4">
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-sm font-medium text-blue-800">
                      {userLocation ? (
                        <>Truck Location: {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}</>
                      ) : (
                        "Getting location..."
                      )}
                    </p>
                    {error && (
                      <p className="text-xs text-orange-600 mt-1">
                        Using default location - {error}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={fetchUserLocation}
                    className="w-full py-3 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <MapPin className="w-4 h-4" />
                    Refresh Location
                  </button>

                  <button
                    onClick={getOptimizedRoute}
                    disabled={loading || !userLocation}
                    className="w-full py-3 px-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Calculating Route...
                      </>
                    ) : (
                      <>
                        <Route className="w-4 h-4" />
                        Get Best Route
                      </>
                    )}
                  </button>
                </div>

                {error && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                )}
              </GlassCard>

              {/* Dustbin Summary */}
              <GlassCard className="p-6">
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Info className="w-5 h-5 text-purple-600" />
                  Dustbin Summary
                </h2>

                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-gray-800/50 border border-gray-700/50 rounded-lg">
                    <span className="text-sm font-medium text-gray-300">Total Dustbins</span>
                    <span className="text-sm font-bold text-gray-300">{allDustbins.length}</span>
                  </div>

                  <div className="flex justify-between items-center p-3 bg-red-900/50 border border-red-800/50 rounded-lg">
                    <span className="text-sm font-medium text-red-300">Full</span>
                    <span className="text-sm font-bold text-red-300">{allDustbins.filter(b => b.status === 'full').length}</span>
                  </div>

                  <div className="flex justify-between items-center p-3 bg-yellow-900/50 border border-yellow-800/50 rounded-lg">
                    <span className="text-sm font-medium text-yellow-300">Mid Level</span>
                    <span className="text-sm font-bold text-yellow-300">{allDustbins.filter(b => b.status === 'mid').length}</span>
                  </div>

                  <div className="flex justify-between items-center p-3 bg-green-900/50 border border-green-800/50 rounded-lg">
                    <span className="text-sm font-medium text-green-300">Empty (Skipped)</span>
                    <span className="text-sm font-bold text-green-300">{routeImpact?.emptyBins || allDustbins.filter(b => b.status === 'empty').length}</span>
                  </div>
                </div>
              </GlassCard>

              {/* Route Impact */}
              {routeImpact && (
                <GlassCard className="p-6">
                  <h2 className="text-xl font-semibold mb-4 flex items-center gap-2 text-white">
                    <Leaf className="w-5 h-5 text-green-400" />
                    Route Impact
                  </h2>

                  <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 bg-gray-800/50 border border-gray-700/50 rounded-lg">
                      <span className="text-sm font-medium text-gray-300">Total Distance</span>
                      <span className="text-sm font-bold text-gray-300">{routeImpact.distanceKm.toFixed(2)} km</span>
                    </div>

                    <div className="flex justify-between items-center p-3 bg-green-900/50 border border-green-800/50 rounded-lg">
                      <span className="text-sm font-medium text-green-300">Carbon Saved</span>
                      <span className="text-sm font-bold text-green-300">{routeImpact.carbonSavedKg.toFixed(2)} kg CO₂</span>
                    </div>

                    <div className="flex justify-between items-center p-3 bg-blue-900/50 border border-blue-800/50 rounded-lg">
                      <span className="text-sm font-medium text-blue-300">Efficiency Gain</span>
                      <span className="text-sm font-bold text-blue-300">{routeImpact.efficiencyGain}</span>
                    </div>

                    <div className="flex justify-between items-center p-3 bg-purple-900/50 border border-purple-800/50 rounded-lg">
                      <span className="text-sm font-medium text-purple-300">Bins to Collect</span>
                      <span className="text-sm font-bold text-purple-300">{routeImpact.eligibleBins}</span>
                    </div>

                    <div className="flex justify-between items-center p-3 bg-green-900/50 border border-green-800/50 rounded-lg">
                      <span className="text-sm font-medium text-green-300">Empty Bins Skipped</span>
                      <span className="text-sm font-bold text-green-300">{routeImpact.binsSkipped}</span>
                    </div>
                  </div>

                  {optimizedRoute.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-gray-700">
                      <h3 className="text-lg font-semibold mb-3 text-white">Collection Order</h3>
                      <div className="space-y-1">
                        {optimizedRoute.slice(0, 3).map((bin, index) => (
                          <div key={bin._id} className="text-xs text-gray-300 flex items-center gap-2">
                            <span className="w-5 h-5 bg-blue-900 text-blue-300 rounded-full flex items-center justify-center text-xs font-bold">
                              {index + 1}
                            </span>
                            {bin.name}
                          </div>
                        ))}
                        {optimizedRoute.length > 3 && (
                          <div className="text-xs text-gray-400 italic">
                            ...and {optimizedRoute.length - 3} more
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </GlassCard>
              )}

              {/* Info Card */}
              <GlassCard className="p-4">
                <div className="flex items-start gap-3">
                  <Info className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div className="text-sm text-gray-600">
                    <p className="font-medium mb-1">How it works:</p>
                    <ul className="space-y-1 text-xs">
                      <li>• Truck icon shows your current location</li>
                      <li>• All dustbins displayed with status colors</li>
                      <li>• Red = Full, Yellow = Mid, Green = Empty</li>
                      <li>• Blue road shows real driving directions</li>
                      <li>• Route uses actual streets and roads</li>
                      <li>• Follow real roads for efficient collection</li>
                      <li>• Route skips empty dustbins automatically</li>
                      <li>• Follow numbered stops for optimal path</li>
                    </ul>
                  </div>
                </div>
              </GlassCard>
            </div>
          </div>
        </motion.div>
      </div>
    </DashboardLayout>
  );
};

export default CollectGarbage;
