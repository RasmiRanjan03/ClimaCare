import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { TreePine, Wind, Thermometer, Droplets, Sun, CloudRain, AlertTriangle, Building2, Info } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import GlassCard from "@/components/GlassCard";
import CircularProgress from "@/components/CircularProgress";
import { useAppContext } from "@/context/AppContext";



const Environment = () => {
  const navigate = useNavigate();
  const { location, environment, loading, error } = useAppContext();
  const [showDetails, setShowDetails] = useState(false);
  const [showRiskAlert, setShowRiskAlert] = useState(true);
  const [forecast, setForecast] = useState<any[]>([]);
  const [forecastLoading, setForecastLoading] = useState(true);
  const riskScore = 45;
  const isHighRisk = riskScore > 40;
  const envMetrics = [
  { label: "AQI", value:  environment?.aqi? environment.aqi.toString() : "N/A", status: environment?.status, icon: Wind, color: "warning" as const },
  { label: "Temperature", value: environment?.temp ? `${environment.temp}°C` : "N/A", status: environment?.tdescription, icon: Thermometer, color: "danger" as const },
  { label: "Humidity", value: environment?.humidity ? `${environment.humidity}%` : "N/A", status: environment?.hdescription, icon: Droplets, color: "secondary" as const },
  { label: "UV Index", value: environment?.uvIndex ? environment.uvIndex.toString() : "N/A", status: environment?.uvDescription, icon: Sun, color: "warning" as const },
];

  useEffect(() => {
    const fetchForecast = async () => {
      try {
        setForecastLoading(true);
        // Default coordinates for the API call if location is not available
        const lat = location?.lat || 20.2105;
        const lon = location?.lng || 85.6812;
        const response = await fetch(`http://localhost:5000/api/weather/forecast?lat=${lat}&lon=${lon}`);
        const data = await response.json();
        if (data.status === 'success') {
          setForecast(data.data);
        }
      } catch (err) {
        console.error("Failed to fetch forecast:", err);
      } finally {
        setForecastLoading(false);
      }
    };

    fetchForecast();
  }, [location]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-muted-foreground font-medium">Loading environment data...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      {/* High Risk Popup */}
      <AnimatePresence>
        {isHighRisk && showRiskAlert && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            onClick={() => navigate("/hospital")}
            className="mb-6 cursor-pointer"
          >
            <div className="bg-destructive/10 border border-destructive/20 rounded-2xl p-4 flex items-center gap-4 hover:bg-destructive/20 transition-colors">
              <div className="p-2 bg-destructive/20 rounded-xl">
                <AlertTriangle className="w-6 h-6 text-destructive" />
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-destructive">High Environmental Risk Alert!</h4>
                <p className="text-sm text-destructive/80">The risk score is elevated in your area. Click here to see nearby hospitals.</p>
              </div>
              <button 
                onClick={(e) => { e.stopPropagation(); setShowRiskAlert(false); }}
                className="p-1 hover:bg-black/5 rounded-full"
              >
                <Info className="w-4 h-4 text-destructive/60" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          {error}
        </div>
      )}

      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">Environment Monitor</h1>
        <p className="text-muted-foreground">Real-time environmental conditions in your area</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <GlassCard className="flex flex-col items-center justify-center" hover={false}>
          <h3 className="text-lg font-semibold text-foreground mb-6">Environmental Risk</h3>
          <CircularProgress value={riskScore} label="Risk Score" size={180} color="hsl(158, 100%, 50%)" />
          <div className="mt-6 flex items-center gap-2 px-4 py-2 rounded-full bg-secondary/10 text-secondary">
            <TreePine className="w-4 h-4" />
            <span className="text-sm font-medium">{isHighRisk ? "Elevated Risk" : "Low Risk"}</span>
          </div>
        </GlassCard>

        <div className="lg:col-span-2 grid sm:grid-cols-2 gap-4">
          {envMetrics.map((m, i) => (
            <GlassCard key={m.label} glowColor={m.color} delay={i * 0.1}>
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-muted/50">
                  <m.icon className="w-5 h-5 text-primary" />
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  m.color === "danger" ? "bg-destructive/10 text-destructive" : 
                  m.color === "warning" ? "bg-warning/10 text-warning" : 
                  "bg-secondary/10 text-secondary"
                }`}>
                  {m.status}
                </span>
              </div>
              <div className="text-3xl font-bold text-foreground mb-1">{m.value}</div>
              <div className="text-sm text-muted-foreground">{m.label}</div>
            </GlassCard>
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
                <h3 className="text-lg font-semibold text-foreground mb-4">Enter Your Location Details</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">City</label>
                    <input className="w-full bg-muted/50 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" placeholder="Enter city" />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Pin Code</label>
                    <input className="w-full bg-muted/50 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" placeholder="Enter pin code" />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Latitude</label>
                    <input type="number" className="w-full bg-muted/50 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" placeholder="e.g. 28.6139" />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Longitude</label>
                    <input type="number" className="w-full bg-muted/50 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" placeholder="e.g. 77.2090" />
                  </div>
                </div>
                <button className="mt-4 px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity">
                  Update Location
                </button>
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mt-8">
        <GlassCard hover={false}>
          <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <CloudRain className="w-5 h-5 text-primary" />
            7-Day Forecast
          </h3>
          <div className="grid grid-cols-7 gap-2">
            {forecastLoading ? (
              <div className="col-span-7 flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : forecast && forecast.length > 0 ? (
              forecast.map((day, i) => {
                const date = new Date(day.date);
                const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
                return (
                  <motion.div
                    key={day.date}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.05 }}
                    className="flex flex-col items-center gap-2 py-3 rounded-lg hover:bg-muted/30 transition-colors"
                  >
                    <span className="text-xs text-muted-foreground">{dayName}</span>
                    <span className="text-lg">{day.condition.icon}</span>
                    <div className="flex flex-col items-center">
                      <span className="text-sm font-bold text-foreground">{Math.round(day.maxTemp)}°</span>
                      <span className="text-xs text-muted-foreground">{Math.round(day.minTemp)}°</span>
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <div className="col-span-7 text-center py-8 text-muted-foreground text-sm">
                No forecast data available
              </div>
            )}
          </div>
        </GlassCard>
      </motion.div>
    </DashboardLayout>
  );
};

export default Environment;
