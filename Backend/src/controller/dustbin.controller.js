import Dustbin from '../models/dustbin.model.js';

export const getAllDustbins = async (req, res) => {
  try {
    const bins = await Dustbin.find().sort({ createdAt: -1 });

    console.log('✅ Found', bins.length, 'dustbins');

    res.status(200).json(bins);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createDustbin = async (req, res) => {
  try {
    const { name, lat, lng, reportedBy, status } = req.body;

    console.log('📋 Request body:', { name, lat, lng, reportedBy, status });
    console.log('📸 File received:', req.file ? `${req.file.fieldname} - ${req.file.originalname}` : 'MISSING');
    if (req.file) {
      console.log('📸 Full file object:', JSON.stringify(req.file, null, 2));
    }
    console.log('📸 Content-Type:', req.get('Content-Type'));

    
    if (!req.file) {
      return res.status(400).json({ 
        status: 'error', 
        message: 'Photo is mandatory! Please send the file with field name "image"' 
      });
    }

    if (!name || !lat || !lng) {
      return res.status(400).json({ status: 'error', message: 'Name, latitude, and longitude are required' });
    }

    const newBin = await Dustbin.create({
      name: name.trim(),
      lat: Number(lat),
      lng: Number(lng),
      status: status || 'empty',
      reportedBy: reportedBy?.trim() || 'Anonymous',
      imageUrl: req.file.path || req.file.url || req.file.secure_url || req.file.filename
    });

    res.status(201).json({ status: 'success', message: 'Dustbin added successfully!', data: newBin });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ status: 'error', message: 'Invalid data provided' });
    }
    if (error.code === 11000) {
      return res.status(400).json({ status: 'error', message: 'Dustbin already exists at this location' });
    }
    
    res.status(500).json({ status: 'error', message: 'Server error - please try again' });
  }
};

export const getNearbyDustbins = async (req, res) => {
  try {
    const { lat, lng } = req.body;
    
    if (!lat || !lng) {
      return res.status(400).json({ message: 'Coordinates required' });
    }

    const userLat = parseFloat(lat);
    const userLng = parseFloat(lng);
    const range = 0.05; // ~5km range for better coverage

    const bins = await Dustbin.find({
      lat: { $gte: userLat - range, $lte: userLat + range },
      lng: { $gte: userLng - range, $lte: userLng + range }
    });
    
    res.status(200).json(bins);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateDustbinStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['empty', 'mid', 'full'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ 
        status: 'error', 
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` 
      });
    }

    const updatedBin = await Dustbin.findByIdAndUpdate(
      id, 
      { status }, 
      { new: true, runValidators: true }
    );

    if (!updatedBin) {
      return res.status(404).json({ status: 'error', message: 'Dustbin not found' });
    }

    res.status(200).json({ 
      status: 'success', 
      message: `Status updated to ${status}`, 
      data: updatedBin 
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

export const updateDustbin = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, status } = req.body;

    const validStatuses = ['empty', 'mid', 'full'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ 
        status: 'error', 
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` 
      });
    }

    const updateData = {};
    if (name) updateData.name = name.trim();
    if (status) updateData.status = status;

    const updatedBin = await Dustbin.findByIdAndUpdate(
      id, 
      updateData, 
      { new: true, runValidators: true }
    );

    if (!updatedBin) {
      return res.status(404).json({ status: 'error', message: 'Dustbin not found' });
    }

    res.status(200).json({ 
      status: 'success', 
      message: 'Dustbin updated successfully', 
      data: updatedBin 
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

export const deleteDustbin = async (req, res) => {
  try {
    const { id } = req.params;
    
    const dustbin = await Dustbin.findById(id);
    if (!dustbin) {
      return res.status(404).json({ status: 'error', message: 'Dustbin not found' });
    }

    await Dustbin.findByIdAndDelete(id);
    
    res.status(200).json({ 
      status: 'success', 
      message: 'Dustbin deleted successfully!' 
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Server error - please try again' });
  }
};