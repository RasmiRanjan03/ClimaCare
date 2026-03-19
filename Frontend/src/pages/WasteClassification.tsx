import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Trash2, 
  Recycle, 
  Leaf, 
  Cpu, 
  Upload, 
  CheckCircle2, 
  AlertCircle, 
  Info, 
  Camera,
  X,
  ArrowRight,
  Loader2,
  Activity
} from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import GlassCard from "@/components/GlassCard";

const wasteCategories = [
  { id: "recyclable", label: "Recyclable", icon: Recycle, color: "#3b82f6", desc: "Paper, plastic, glass, and metal." },
  { id: "organic", label: "Organic", icon: Leaf, color: "#10b981", desc: "Food scraps, garden waste, and biodegradable items." },
  { id: "e-waste", label: "E-Waste", icon: Cpu, color: "#f59e0b", desc: "Batteries, old electronics, and cables." },
  { id: "general", label: "General", icon: Trash2, color: "#6b7280", desc: "Non-recyclable items and hazardous materials." },
];

const WasteClassification = () => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.; // Fixed syntax error here
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
      analyzeWaste(file);
    }
  };

  const analyzeWaste = async (file: File) => {
    setIsAnalyzing(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("image", file); 

      const response = await fetch("https://wasteclassificationan.onrender.com/classify-waste", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) throw new Error("Classification failed");

      const data = await response.json();

      // Find matched category or default to the "General" object
      const matchedCategory = wasteCategories.find(
        (cat) => 
          data.label && (
            cat.id === data.label.toLowerCase() || 
            cat.label.toLowerCase() === data.label.toLowerCase()
          )
      ) || wasteCategories; // Default to General

      setResult({
        category: matchedCategory,
        confidence: data.confidence ? (data.confidence * 100).toFixed(1) : "90.0",
        tips: data.tips || [
          "Ensure the item is empty and dry.",
          "Check local disposal rules for this specific material.",
          "Keep hazardous materials separate from general waste."
        ],
        sustainabilityScore: data.sustainability_score || 80
      });

    } catch (error) {
      console.error("API Error:", error);
      // Fallback result for demo/error purposes if needed
    } finally {
      setIsAnalyzing(false);
    }
  };

  const reset = () => {
    setSelectedImage(null);
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <DashboardLayout>
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">AI Waste Classification</h1>
        <p className="text-muted-foreground">Upload or take a photo to identify waste type and disposal instructions.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Upload Section */}
        <div className="space-y-6">
          <GlassCard className="relative overflow-hidden min-h-[400px] flex flex-col items-center justify-center border-2 border-dashed border-primary/20 hover:border-primary/40 transition-colors" hover={false}>
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleImageUpload}
            />
            
            <AnimatePresence mode="wait">
              {!selectedImage ? (
                <motion.div 
                  key="empty"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="text-center p-8"
                >
                  <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Camera className="w-10 h-10 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Snap or Upload Waste</h3>
                  <p className="text-muted-foreground mb-8 max-w-xs mx-auto text-sm">
                    Our AI will analyze the item and tell you exactly how to dispose of it sustainably.
                  </p>
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="px-8 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity flex items-center gap-2 mx-auto"
                  >
                    <Upload className="w-4 h-4" />
                    Upload Image
                  </button>
                </motion.div>
              ) : (
                <motion.div 
                  key="image"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative w-full h-full flex items-center justify-center p-4"
                >
                  <img 
                    src={selectedImage} 
                    alt="Selected waste" 
                    className="max-h-[350px] w-full object-contain rounded-xl shadow-2xl" 
                  />
                  
                  {isAnalyzing && (
                    <div className="absolute inset-0 bg-background/40 backdrop-blur-[2px] rounded-xl flex flex-col items-center justify-center">
                      <div className="relative">
                        <Loader2 className="w-12 h-12 text-primary animate-spin" />
                        <motion.div 
                          animate={{ opacity: [0.3, 1, 0.3] }}
                          transition={{ repeat: Infinity, duration: 1.5 }}
                          className="absolute inset-0 bg-primary/20 rounded-full blur-xl"
                        />
                      </div>
                      <p className="mt-4 font-semibold text-primary animate-pulse">Analyzing Material...</p>
                    </div>
                  )}

                  {!isAnalyzing && (
                    <button 
                      onClick={reset}
                      className="absolute top-6 right-6 p-2 rounded-full bg-background/80 text-foreground hover:bg-background transition-colors shadow-lg z-10"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </GlassCard>

          <div className="grid grid-cols-2 gap-4">
            {wasteCategories.map((cat) => (
              <GlassCard key={cat.id} className="p-4" delay={0.1}>
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg" style={{ backgroundColor: `${cat.color}20` }}>
                    <cat.icon className="w-4 h-4" style={{ color: cat.color }} />
                  </div>
                  <span className="text-sm font-medium">{cat.label}</span>
                </div>
              </GlassCard>
            ))}
          </div>
        </div>

        {/* Results Section */}
        <div className="space-y-6">
          <AnimatePresence mode="wait">
            {result ? (
              <motion.div
                key="result"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <GlassCard glowColor={result.category.id === 'recyclable' ? 'primary' : result.category.id === 'organic' ? 'secondary' : 'warning'} className="p-6">
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <h3 className="text-sm text-muted-foreground uppercase tracking-wider font-bold mb-1">AI Classification</h3>
                      <div className="flex items-center gap-3">
                        <div className="p-3 rounded-xl" style={{ backgroundColor: `${result.category.color}20` }}>
                          <result.category.icon className="w-6 h-6" style={{ color: result.category.color }} />
                        </div>
                        <span className="text-2xl font-bold" style={{ color: result.category.color }}>{result.category.label}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-3xl font-bold">{result.confidence}%</div>
                      <div className="text-xs text-muted-foreground">Confidence Score</div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-muted/30 border border-border/50">
                      <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                        <Info className="w-4 h-4 text-primary" />
                        Disposal Instructions
                      </h4>
                      <div className="space-y-2">
                        {result.tips.map((tip: string, i: number) => (
                          <div key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                            <p className="text-sm text-muted-foreground">{tip}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 rounded-xl bg-primary/5 border border-primary/10">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full border-2 border-primary/20 flex items-center justify-center font-bold text-primary">
                          {result.sustainabilityScore}
                        </div>
                        <div>
                          <div className="text-sm font-semibold">Sustainability Impact</div>
                          <div className="text-xs text-muted-foreground">Positive environmental contribution</div>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-primary" />
                    </div>
                  </div>
                </GlassCard>

                <GlassCard className="p-6" hover={false}>
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-warning" />
                    Why it matters?
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Proper waste classification reduces landfill overflow by up to 60%. Your specific item, when disposed of as {result.category.label.toLowerCase()}, helps in reducing methane emissions and supports the circular economy.
                  </p>
                </GlassCard>
              </motion.div>
            ) : (
              <motion.div
                key="placeholder"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full flex flex-col items-center justify-center text-center p-12 glass rounded-3xl opacity-50 border border-dashed border-border"
              >
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                  <Activity className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-medium text-muted-foreground">Awaiting Analysis</h3>
                <p className="text-sm text-muted-foreground max-w-[200px]">Upload an image to see detailed AI insights and disposal tips.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default WasteClassification;