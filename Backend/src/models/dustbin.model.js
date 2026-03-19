import mongoose from 'mongoose';

const dustbinSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: [true, "Name is required"], 
    trim: true 
  },
  lat: { 
    type: Number, 
    required: [true, "Latitude is required"] 
  },
  lng: { 
    type: Number, 
    required: [true, "Longitude is required"] 
  },
  status: { 
    type: String, 
    required: true,
    enum: {
      values: ['empty', 'mid', 'full'],
      message: '{VALUE} is not a valid status'
    },
    default: 'empty' // New bins start as empty by default
  },
  imageUrl: { 
    type: String, 
    default:"https://duytan.com/Data/Sites/1/Product/5907/thung-rac-nap-kin-90-xanhla.png"
  },
  reportedBy: { 
    type: String, 
    default: "Anonymous" 
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
}, {
  timestamps: true // Automatically adds updatedAt for tracking status changes
});

export default mongoose.model('Dustbin', dustbinSchema);