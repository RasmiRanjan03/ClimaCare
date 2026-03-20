import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Trash2, Recycle, Leaf, Cpu, Upload, CheckCircle2, 
  AlertCircle, Info, Camera, X, ArrowRight, Loader2, Activity, FlaskConical
} from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import GlassCard from "@/components/GlassCard";

const wasteCategories = [
  { id: "recyclable", label: "Recyclable", icon: Recycle, color: "#3b82f6", bin: "Blue" },
  { id: "organic",    label: "Organic",    icon: Leaf,    color: "#10b981", bin: "Green" },
  { id: "e-waste",    label: "E-Waste",    icon: Cpu,     color: "#f59e0b", bin: "Yellow" },
  { id: "general",    label: "General",    icon: Trash2,  color: "#6b7280", bin: "Black" },
];

const defaultCategory = wasteCategories[3];

// Bin color → tailwind/hex mapping for the bin badge
const binColors: Record<string, string> = {
  Blue:   "#3b82f6",
  Green:  "#10b981",
  Yellow: "#f59e0b",
  Black:  "#6b7280",
  Red:    "#ef4444",
  Brown:  "#92400e",
};

const WasteClassification = () => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing]     = useState(false);
  const [result, setResult]               = useState<any>(null);
  const [apiError, setApiError]           = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setSelectedImage(reader.result as string);
    reader.readAsDataURL(file);
    analyzeWaste(file);
  };

  const analyzeWaste = async (file: File) => {
    setIsAnalyzing(true);
    setResult(null);
    setApiError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("https://wasteclassificationan.onrender.com/classify-waste", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) throw new Error(`Server error: ${response.status}`);

      const data = await response.json();

      // Map waste_type → category object
      const matchedCategory =
        wasteCategories.find(
          (cat) =>
            data.waste_type &&
            (cat.id === data.waste_type.toLowerCase() ||
              cat.label.toLowerCase() === data.waste_type.toLowerCase())
        ) ?? defaultCategory;

      // Split disposal_instruction into an array of steps (split by ". " or newline)
      const disposalSteps: string[] = data.disposal_instruction
        ? data.disposal_instruction
            .split(/(?<=\.)\s+/)
            .map((s: string) => s.trim())
            .filter((s: string) => s.length > 0)
        : ["Follow local waste disposal guidelines."];

      setResult({
        isWaste:             data.is_waste,
        category:            matchedCategory,
        wasteType:           data.waste_type       ?? matchedCategory.label,
        recommendedBin:      data.recommended_bin  ?? matchedCategory.bin,
        decompositionMethod: data.decomposition_method ?? "",
        disposalSteps,
      });

    } catch (err: any) {
      console.error("Classification error:", err);
      setApiError(err.message || "Classification failed. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const reset = () => {
    setSelectedImage(null);
    setResult(null);
    setApiError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <DashboardLayout>
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">AI Waste Classification</h1>
        <p className="text-muted-foreground">Upload or take a photo to identify waste type and disposal instructions.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* ── Upload Section ── */}
        <div className="space-y-6">
          <GlassCard
            className="relative overflow-hidden min-h-[400px] flex flex-col items-center justify-center border-2 border-dashed border-primary/20 hover:border-primary/40 transition-colors"
            hover={false}
          >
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

          {/* API error banner */}
          <AnimatePresence>
            {apiError && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-sm"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                {apiError}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Category legend */}
          <div className="grid grid-cols-2 gap-4">
            {wasteCategories.map((cat) => (
              <GlassCard key={cat.id} className="p-4" delay={0.1}>
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg" style={{ backgroundColor: `${cat.color}20` }}>
                    <cat.icon className="w-4 h-4" style={{ color: cat.color }} />
                  </div>
                  <div>
                    <div className="text-sm font-medium">{cat.label}</div>
                    <div className="text-xs text-muted-foreground">{cat.bin} bin</div>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        </div>

        {/* ── Results Section ── */}
        <div className="space-y-6">
          <AnimatePresence mode="wait">
            {result ? (
              <motion.div
                key="result"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                {/* Classification header card */}
                <GlassCard
                  glowColor={
                    result.category.id === "recyclable" ? "primary"
                    : result.category.id === "organic"   ? "secondary"
                    : "warning"
                  }
                  className="p-6"
                >
                  <h3 className="text-xs text-muted-foreground uppercase tracking-wider font-bold mb-4">
                    AI Classification
                  </h3>

                  <div className="flex items-center justify-between mb-5">
                    {/* Category */}
                    <div className="flex items-center gap-3">
                      <div className="p-3 rounded-xl" style={{ backgroundColor: `${result.category.color}20` }}>
                        <result.category.icon className="w-6 h-6" style={{ color: result.category.color }} />
                      </div>
                      <div>
                        <div className="text-xl font-bold" style={{ color: result.category.color }}>
                          {result.wasteType}
                        </div>
                        <div className="text-xs text-muted-foreground">Waste Type</div>
                      </div>
                    </div>

                    {/* Recommended bin badge */}
                    <div
                      className="flex flex-col items-center justify-center px-4 py-2 rounded-xl border text-sm font-semibold"
                      style={{
                        borderColor: `${binColors[result.recommendedBin] ?? "#6b7280"}40`,
                        backgroundColor: `${binColors[result.recommendedBin] ?? "#6b7280"}15`,
                        color: binColors[result.recommendedBin] ?? "#6b7280",
                      }}
                    >
                      <Trash2 className="w-4 h-4 mb-1" />
                      {result.recommendedBin} Bin
                    </div>
                  </div>

                  {/* Disposal steps */}
                  <div className="p-4 rounded-xl bg-muted/30 border border-border/50">
                    <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                      <Info className="w-4 h-4 text-primary" />
                      Disposal Instructions
                    </h4>
                    <div className="space-y-2">
                      {result.disposalSteps.map((step: string, i: number) => (
                        <div key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                          <p className="text-sm text-muted-foreground">{step}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </GlassCard>

                {/* Decomposition method card */}
                {result.decompositionMethod && (
                  <GlassCard className="p-6" hover={false}>
                    <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                      <FlaskConical className="w-4 h-4 text-primary" />
                      Decomposition Method
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {result.decompositionMethod}
                    </p>
                  </GlassCard>
                )}

                {/* Why it matters */}
                <GlassCard className="p-6" hover={false}>
                  <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-warning" />
                    Why it matters?
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Proper waste classification reduces landfill overflow by up to 60%. Disposing of{" "}
                    <strong>{result.wasteType.toLowerCase()}</strong> waste correctly reduces methane
                    emissions and supports the circular economy.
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
                <p className="text-sm text-muted-foreground max-w-[200px]">
                  Upload an image to see detailed AI insights and disposal tips.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default WasteClassification;