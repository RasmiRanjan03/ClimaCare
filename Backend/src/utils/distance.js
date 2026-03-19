/**
 * Distance Utility Functions for Route Optimization
 * Uses Haversine Formula to calculate distances between coordinates
 */

/**
 * Calculate distance between two points using Haversine Formula
 * @param {number} lat1 - Latitude of point 1
 * @param {number} lng1 - Longitude of point 1  
 * @param {number} lat2 - Latitude of point 2
 * @param {number} lng2 - Longitude of point 2
 * @returns {number} Distance in kilometers
 */
export const getDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371; // Earth's radius in kilometers
  
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * 
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
    
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return Math.round(distance * 100) / 100; // Round to 2 decimal places
};

/**
 * Convert degrees to radians
 * @param {number} degrees - Angle in degrees
 * @returns {number} Angle in radians
 */
const toRadians = (degrees) => {
  return degrees * (Math.PI / 180);
};

/**
 * Calculate total distance for a route (array of coordinates)
 * @param {Array} route - Array of dustbin objects with lat/lng
 * @returns {number} Total distance in kilometers
 */
export const calculateTotalDistance = (route) => {
  if (!route || route.length < 2) return 0;
  
  let totalDistance = 0;
  
  for (let i = 0; i < route.length - 1; i++) {
    const current = route[i];
    const next = route[i + 1];
    
    totalDistance += getDistance(
      current.lat, 
      current.lng, 
      next.lat, 
      next.lng
    );
  }
  
  return Math.round(totalDistance * 100) / 100; // Round to 2 decimal places
};

/**
 * Calculate carbon emissions for a given distance
 * @param {number} distanceKm - Distance in kilometers
 * @param {number} emissionFactor - CO2 emission factor per km (default: 0.12 kg CO2/km)
 * @returns {number} Carbon emissions in kg
 */
export const calculateCarbonEmissions = (distanceKm, emissionFactor = 0.12) => {
  return Math.round(distanceKm * emissionFactor * 100) / 100; // Round to 2 decimal places
};

/**
 * Calculate efficiency gain percentage
 * @param {number} optimizedDistance - Distance of optimized route
 * @param {number} naiveDistance - Distance of naive route
 * @returns {string} Efficiency gain as percentage
 */
export const calculateEfficiencyGain = (optimizedDistance, naiveDistance) => {
  if (naiveDistance === 0) return "0%";
  
  const savings = ((naiveDistance - optimizedDistance) / naiveDistance) * 100;
  return `${Math.round(savings)}%`;
};
