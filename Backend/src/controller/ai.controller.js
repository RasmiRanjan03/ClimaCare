// backend/controller/ai.controller.js
import axios from 'axios';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';
import { successResponse, errorResponse } from '../utils/response.js';

const FASTAPI_URL = "http://127.0.0.1:8000/predict-carbon";

// ── Zod Validation Schemas ──────────────────────────────────────────────────

export const aqiInputSchema = z.object({
  latitude: z.number({ required_error: 'latitude is required' }).min(-90).max(90),
  longitude: z.number({ required_error: 'longitude is required' }).min(-180).max(180)
});

export const chatInputSchema = z.object({
  message: z.string({ required_error: 'message is required' }).min(1, 'message cannot be empty')
});

export const carbonInputSchema = z.object({
  meat_meals_per_week: z.number({ required_error: 'meat_meals_per_week is required' }).min(0),
  dairy_consumption: z.number({ required_error: 'dairy_consumption is required' }).min(0),
  veg_consumption: z.number({ required_error: 'veg_consumption is required' }).min(0),
  car_km_per_week: z.number({ required_error: 'car_km_per_week is required' }).min(0),
  public_transport_km: z.number({ required_error: 'public_transport_km is required' }).min(0),
  electricity_kwh: z.number({ required_error: 'electricity_kwh is required' }).min(0),
  plastic_waste_kg: z.number({ required_error: 'plastic_waste_kg is required' }).min(0),
});

const carbonResponseSchema = z.object({
  annual_carbon_emission_kg: z.number(),
  impact_level: z.string(),
  sustainability_score: z.number(),
});

// ── AQI Calculation Helper ──────────────────────────────────────────────────

function calculateAQI_PM25(pm25) {
  let mockdata = {
    aqi: 54,
    status: "Moderate",
    description: "Air quality is acceptable.",
    temp: 30,
    tdescription: "Normal",
    humidity: 70,
    hdescription: "Normal",
    uvIndex: 5,
    uvDescription: "Moderate"
  };
  if (pm25 <= 30) {
    mockdata.aqi = Math.round((50 / 30) * pm25 * 1.7);
    mockdata.status = "Good";
    mockdata.description = "Air quality is satisfactory, and air pollution poses little or no risk.";
  } else if (pm25 <= 60) {
    mockdata.aqi = Math.round((((100 - 51) / (60 - 31)) * (pm25 - 31) + 51) * 1.7);
    mockdata.status = "Moderate";
    mockdata.description = "Air quality is acceptable. However, there may be a risk for some people, particularly those who are unusually sensitive to air pollution.";
  } else if (pm25 <= 90) {
    mockdata.aqi = Math.round((((200 - 101) / (90 - 61)) * (pm25 - 61) + 101) * 1.7);
    mockdata.status = "Unhealthy for Sensitive Groups";
    mockdata.description = "Members of sensitive groups may experience health effects. The general public is less likely to be affected.";
  } else if (pm25 <= 120) {
    mockdata.aqi = Math.round((((300 - 201) / (120 - 91)) * (pm25 - 91) + 201) * 1.7);
    mockdata.status = "Unhealthy";
    mockdata.description = "Some members of the general public may experience health effects; members of sensitive groups may experience more serious health effects.";
  } else if (pm25 <= 250) {
    mockdata.aqi = Math.round((((400 - 301) / (250 - 121)) * (pm25 - 121) + 301) * 1.7);
    mockdata.status = "Very Unhealthy";
    mockdata.description = "Health alert: The risk of health effects is increased for everyone.";
  } else {
    mockdata.aqi = Math.round((((500 - 401) / (500 - 251)) * (pm25 - 251) + 401) * 1.7);
    mockdata.status = "Hazardous";
    mockdata.description = "Health warning of emergency conditions: everyone is more likely to be affected.";
  }

  return mockdata;
}

// ── Controllers ─────────────────────────────────────────────────────────────

export const getAQI = async (req, res) => {
  try {
    const validated = aqiInputSchema.parse(req.body);
    const { latitude, longitude } = validated;

    const aqiResponse = await axios.get(`http://api.openweathermap.org/data/2.5/air_pollution?lat=${latitude}&lon=${longitude}&appid=${process.env.OPENWEATHER_API_KEY}`);
    const mockdata = calculateAQI_PM25(aqiResponse.data.list[0].components.pm2_5);
    
    const gettemp = await axios.get(`https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${process.env.OPENWEATHER_API_KEY}&units=metric`);
    mockdata.temp = gettemp.data.main.temp;
    
    if (mockdata.temp <= 0) {
      mockdata.tdescription = "Freezing";
    } else if (mockdata.temp <= 15) {
      mockdata.tdescription = "Cold";
    } else if (mockdata.temp <= 25) {
      mockdata.tdescription = "Normal";
    } else if (mockdata.temp <= 35) {
      mockdata.tdescription = "Hot";
    } else {
      mockdata.tdescription = "Scorching";
    }
    
    mockdata.humidity = gettemp.data.main.humidity;
    if (mockdata.humidity <= 30) {
      mockdata.hdescription = "Low";
    } else if (mockdata.humidity <= 60) {
      mockdata.hdescription = "Normal";
    } else {
      mockdata.hdescription = "High";
    }
    
    const uvres = await axios.get(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=uv_index`);
    mockdata.uvIndex = uvres.data.current.uv_index;
    
    if (mockdata.uvIndex <= 2) {
      mockdata.uvDescription = "Low";
    } else if (mockdata.uvIndex <= 5) {
      mockdata.uvDescription = "Moderate";
    } else if (mockdata.uvIndex <= 7) {
      mockdata.uvDescription = "High";
    } else {
      mockdata.uvDescription = "Very High";
    }

    return successResponse(res, 'AQI metrics retrieved successfully', mockdata);
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('getAQI Error:', error);
    }
    return errorResponse(res, 'Failed to fetch AQI data', error, 500);
  }
};

// Generative AI Call with Retry
const generateContentWithRetry = async (model, message, retries = 3, backoff = 1000) => {
  for (let i = 0; i < retries; i++) {
    try {
      const result = await model.generateContent(message);
      return result;
    } catch (err) {
      if (i === retries - 1) throw err;
      console.warn(`[AI Chat] Retry ${i + 1} failed. Error: ${err.message}`);
      await new Promise(resolve => setTimeout(resolve, backoff * Math.pow(2, i)));
    }
  }
};

export const chatWithAI = async (req, res) => {
  try {
    const validated = chatInputSchema.parse(req.body);
    const { message } = validated;

    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.trim() === '') {
      console.warn("[AI Chat] GEMINI_API_KEY is empty/missing. Returning friendly response.");
      return res.status(200).json({
        success: false,
        message: "AI service is temporarily unavailable."
      });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction: "You are the ClimaCare AI assistant, an expert in environmental sustainability, carbon footprint reduction, and waste management. You help users navigate the ClimaCare dashboard, analyze their environmental metrics, and offer actionable advice to live more sustainably. Keep responses concise, supportive, and formatted cleanly. Do not use markdown headers unless necessary."
    });

    const result = await generateContentWithRetry(model, message);
    const reply = result.response.text();

    return res.status(200).json({
      success: true,
      reply
    });
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error("[AI Chat] Detailed Error:", error);
    }
    return res.status(200).json({
      success: false,
      message: "AI service is temporarily unavailable."
    });
  }
};

export const calculateCarbonFootprint = async (req, res) => {
  try {
    const validatedPayload = carbonInputSchema.parse(req.body);
    
    console.log("[AI Prediction] Sending request to FastAPI:", validatedPayload);
    const response = await axios.post(FASTAPI_URL, validatedPayload, { timeout: 8000 });
    
    // Validate response schema
    const validatedResponse = carbonResponseSchema.parse(response.data);
    
    return successResponse(res, 'Carbon footprint calculated successfully', validatedResponse);
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error("[AI Prediction] Error:", error);
    }
    
    // Distinguish between validation errors and external FastAPI failures
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payload structure or invalid response from AI model',
        errors: error.errors
      });
    }
    
    return errorResponse(res, 'Failed to calculate carbon footprint', error, 500);
  }
};
