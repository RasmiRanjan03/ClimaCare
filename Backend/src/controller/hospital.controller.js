// hospital.controller.js
import axios from 'axios';

// Generic fetch with retry using standard headers
const fetchWithRetry = async (url, options = {}, retries = 3, backoff = 1000) => {
  const headers = {
    'Accept': 'application/json',
    'User-Agent': 'ClimaCare/1.0',
    ...options.headers
  };
  
  for (let i = 0; i < retries; i++) {
    try {
      const response = await axios({
        url,
        ...options,
        headers,
        timeout: 10000
      });
      return response;
    } catch (error) {
      if (i === retries - 1) throw error;
      console.warn(`[Overpass/Nominatim] Retry ${i + 1} failed for ${url}. Error: ${error.message}`);
      await new Promise(resolve => setTimeout(resolve, backoff * Math.pow(2, i)));
    }
  }
};

// Nominatim Search fallback query
const queryNominatim = async (lat, lon, type = 'hospital') => {
  try {
    const query = type === 'shelter' ? 'shelter' : 'hospital';
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&lat=${lat}&lon=${lon}&limit=20&addressdetails=1`;
    console.log(`[Nominatim Fallback] Querying: ${url}`);
    
    const response = await fetchWithRetry(url, { method: 'GET' });
    if (!response.data || !Array.isArray(response.data)) {
      throw new Error('Invalid Nominatim response');
    }
    
    return response.data.map(item => ({
      id: item.place_id,
      name: item.address?.amenity || item.address?.hospital || item.address?.shelter || item.display_name.split(',')[0] || (type === 'shelter' ? "Emergency Shelter" : "Medical Center"),
      address: item.display_name || "Location unavailable",
      phone: "N/A",
      lat: parseFloat(item.lat),
      lon: parseFloat(item.lon),
    }));
  } catch (error) {
    console.error('[Nominatim Fallback] Failed:', error.message);
    throw error;
  }
};

const formatOSMData = (elements, type = 'hospital') => {
  return elements.map(h => ({
    id: h.id,
    name: h.tags?.name || (type === 'shelter' ? "Emergency Shelter" : "Medical Center"),
    address: h.tags?.["addr:full"] || h.tags?.["addr:street"] || "Location unavailable",
    phone: h.tags?.phone || h.tags?.["contact:phone"] || "N/A",
    lat: h.lat || h.center?.lat,
    lon: h.lon || h.center?.lon,
  }));
};

export const getAllRegionHospitals = async (req, res) => {
  try {
    const bbox = "20.0,85.4,20.4,85.9";
    const osmQuery = `[out:json];
(
  node["amenity"="hospital"](${bbox});
  way["amenity"="hospital"](${bbox});
  relation["amenity"="hospital"](${bbox});
);
out center;`;

    console.log(`[Overpass] Fetching region hospitals...`);
    const response = await fetchWithRetry('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      data: `data=${encodeURIComponent(osmQuery)}`,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });

    if (!response.data || !response.data.elements) {
      throw new Error('Invalid Overpass response data');
    }

    const hospitals = formatOSMData(response.data.elements, 'hospital');
    return res.status(200).json({ success: true, count: hospitals.length, data: hospitals });
  } catch (error) {
    console.error('❌ Error in getAllRegionHospitals:', error.message);
    
    // Attempt fallback using central region coordinate
    try {
      const fallbackData = await queryNominatim(20.296059, 85.824539, 'hospital');
      return res.status(200).json({ success: true, count: fallbackData.length, data: fallbackData, fallback: true });
    } catch (fallbackError) {
      return res.status(500).json({
        success: false,
        message: "Unable to fetch nearby locations."
      });
    }
  }
};

export const getNearbyRadiusHospitals = async (req, res) => {
  try {
    const { lat, lon, radius = 10000, type = 'hospital' } = req.query;
    if (!lat || !lon) {
      return res.status(400).json({ success: false, message: "Lat and Lon required" });
    }

    let osmQuery = '';
    if (type === 'shelter') {
      osmQuery = `[out:json];
(
  node["amenity"="shelter"](around:${radius}, ${lat}, ${lon});
  way["amenity"="shelter"](around:${radius}, ${lat}, ${lon});
  relation["amenity"="shelter"](around:${radius}, ${lat}, ${lon});
  node["social_facility"="shelter"](around:${radius}, ${lat}, ${lon});
  way["social_facility"="shelter"](around:${radius}, ${lat}, ${lon});
  relation["social_facility"="shelter"](around:${radius}, ${lat}, ${lon});
);
out center;`;
    } else {
      osmQuery = `[out:json];
(
  node["amenity"="hospital"](around:${radius}, ${lat}, ${lon});
  way["amenity"="hospital"](around:${radius}, ${lat}, ${lon});
  relation["amenity"="hospital"](around:${radius}, ${lat}, ${lon});
);
out center;`;
    }

    console.log(`[Overpass] Searching nearby ${type}: lat=${lat}, lon=${lon}, radius=${radius}`);

    let locations = [];
    try {
      const response = await fetchWithRetry('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        data: `data=${encodeURIComponent(osmQuery)}`,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });
      
      if (response.data && response.data.elements) {
        locations = formatOSMData(response.data.elements, type);
      } else {
        throw new Error('Invalid Overpass response data');
      }
    } catch (overpassErr) {
      console.warn(`[Overpass] Overpass failed. Falling back to Nominatim... Error: ${overpassErr.message}`);
      locations = await queryNominatim(lat, lon, type);
    }

    return res.status(200).json({ success: true, count: locations.length, data: locations });
  } catch (error) {
    console.error('❌ Error in getNearbyRadiusHospitals:', error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch nearby locations."
    });
  }
};