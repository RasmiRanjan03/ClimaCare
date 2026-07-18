  // src/context/AppContext.tsx
import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import axios from 'axios';
import { toast } from '@/components/ui/sonner';

export interface Dustbin {
  _id: string;
  name: string;
  lat: number;
  lng: number;
  imageUrl: string;
  reportedBy: string;
  createdAt: string;
  __v: number;
}
export interface environmentData {
  aqi: number;
  status: string;
  description: string;
  temp: number;
  tdescription:string;
  humidity: number;
  hdescription:string;
  uvIndex:number;
  uvDescription:string;
}
export interface Hospital {
  id: number;
  name: string;
  address: string;
  phone: string;
  lat: number;
  lon: number;
}

type AppContextType = {
  token: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  user?: any;
  setUser: (user: any) => void;
  dustbins: Dustbin[];
  setDustbins: (dustbins: Dustbin[]) => void;
  addDustbin: (form: FormData) => Promise<any>;
  fetchAllDustbins: () => Promise<void>;
  fetchNearbyDustbins: (lat: number, lng: number) => Promise<Dustbin[]>;
  hospitals: Hospital[];
  fetchAllHospitals: () => Promise<void>;
  fetchNearbyHospitals: (lat: number, lon: number, radius?: number) => Promise<Hospital[]>;
  location: { lat: number; lng: number } | null;
  loading: boolean;
  error: string;
  environment: environmentData | null;
  setEnvironment: (data: environmentData) => void;
  fetchProfile: () => Promise<void>;
  updateProfile: (profileData: { name?: string; email?: string; mobile?: string }) => Promise<void>;
};

const AppContext = createContext<AppContextType | undefined>(undefined);

const getCookie = (name: string): string | null => {
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  const value = match ? decodeURIComponent(match[2]) : null;
  return value === 'undefined' ? null : value;
};

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [user, setUser] = useState<any>(() => {
    try {
      const stored = getCookie('user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [dustbins, setDustbins] = useState<Dustbin[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [environment, setEnvironment] = useState<environmentData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

  // Configure Axios defaults & interceptors
  axios.defaults.withCredentials = true;

  useEffect(() => {
    const requestInterceptor = axios.interceptors.request.use(
      (config) => {
        const localToken = localStorage.getItem('token');
        if (localToken) {
          config.headers.Authorization = `Bearer ${localToken}`;
        }
        return config;
      },
      (err) => Promise.reject(err)
    );

    const responseInterceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response && error.response.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setToken(false);
          setUser(null);
          
          toast.error("Session expired or unauthorized. Please log in again.");
          
          const path = window.location.pathname;
          if (path !== '/' && path !== '/signin' && path !== '/signup') {
            window.location.href = '/signin';
          }
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.request.eject(requestInterceptor);
      axios.interceptors.response.eject(responseInterceptor);
    };
  }, []);

  const getCurrentLocation = () => {
    if (!navigator.geolocation) { setError("Geolocation not supported"); return; }
    navigator.geolocation.getCurrentPosition(
      (position) => setLocation({ lat: position.coords.latitude, lng: position.coords.longitude }),
      (err) => setError(err.message),
      { enableHighAccuracy: true }
    );
  };
  const fetchEnvironmentData = async (lat: number, lng: number) => {
    setLoading(true); setError("");
    try {
      const res = await axios.post(`${API_URL}/api/ai/aqi`, { latitude: lat, longitude: lng });
      if(res.data.status === 'success' || res.data.success)
      setEnvironment(res.data.data);
    else {  
      setError('Failed to fetch environment data');}
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch environment data');
    } finally { setLoading(false); }
  }
  const checkAuth = async () => {
    const localToken = localStorage.getItem('token');
    const localUser = localStorage.getItem('user');
    if (!localToken || !localUser) {
      setToken(false);
      setUser(null);
      return;
    }

    try {
      setToken(true);
      setUser(JSON.parse(localUser));

      const res = await axios.get(`${API_URL}/api/auth/checkAuth`);
      if (res.data.success || res.data.status === 'success') {
        setUser(res.data.data.user);
        localStorage.setItem('user', JSON.stringify(res.data.data.user));
      } else {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setToken(false);
        setUser(null);
      }
    } catch {
      setToken(true);
      try {
        setUser(JSON.parse(localUser));
      } catch {
        setToken(false);
        setUser(null);
      }
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const { data } = await axios.post(`${API_URL}/api/auth/login`, { email, password });
      if (data.status === 'success' || data.success) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.data.user));
        setToken(true);
        setUser(data.data.user);
        toast.success('Logged in successfully!');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Login failed');
    }
  };

  const logout = async () => {
    try { await axios.post(`${API_URL}/api/auth/logout`); } catch (_) { /* ignore */ }
    document.cookie = 'token=; path=/; max-age=0';
    document.cookie = 'user=; path=/; max-age=0';
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(false);
    setUser(null);
    toast.success('Logged out successfully!');
  };

  const fetchAllDustbins = async () => {
    setLoading(true); setError("");
    try {
      const res = await axios.get(`${API_URL}/api/dustbins/`);
      setDustbins(res.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch dustbins');
    } finally { setLoading(false); }
  };

  const fetchNearbyDustbins = async (lat: number, lng: number): Promise<Dustbin[]> => {
    setLoading(true); setError("");
    try {
      const res = await axios.post(`${API_URL}/api/dustbins/get-bin`, { lat, lng });
      return res.data;
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch nearby dustbins');
      return [];
    } finally { setLoading(false); }
  };

  const addDustbin = async (form: FormData) => {
    setLoading(true); setError("");
    try {
      const res = await axios.post(`${API_URL}/api/dustbins/add`, form, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.data) {
        setDustbins(prev => [res.data.data, ...prev]);
        toast.success('Dustbin added successfully!');
        return res.data;
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to add dustbin';
      setError(msg);
      toast.error(msg);
    } finally { setLoading(false); }
  };

  // ✅ Fetch all hospitals in Bhubaneswar region
  const fetchAllHospitals = async () => {
    setLoading(true); setError("");
    try {
      const res = await axios.get(`${API_URL}/api/hospital/all`);
      if (res.data.success) {
        setHospitals(res.data.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch hospitals');
    } finally { setLoading(false); }
  };

  const fetchNearbyHospitals = async (lat: number, lon: number, radius = 10000, type = 'hospital'): Promise<Hospital[]> => {
    setLoading(true); setError("");
    try {
      const res = await axios.get(`${API_URL}/api/hospital/nearby`, {
        params: { lat, lon, radius, type }
      });
      if (res.data.success) {
        setHospitals(res.data.data);
        return res.data.data;
      }
      return [];
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch emergency locations');
      return [];
    } finally { setLoading(false); }
  };

  // Fetch user profile
  const fetchProfile = async () => {
    setLoading(true); setError("");
    try {
      const res = await axios.get(`${API_URL}/api/users/profile`, { withCredentials: true });
      if (res.data.status === 'success') {
        setUser(res.data.data.user);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch profile');
    } finally { setLoading(false); }
  };

  // Update user profile
  const updateProfile = async (profileData: { name?: string; email?: string; mobile?: string }) => {
    setLoading(true); setError("");
    try {
      const res = await axios.put(`${API_URL}/api/users/profile`, profileData, { withCredentials: true });
      if (res.data.status === 'success') {
        setUser(res.data.data.user);
        toast.success('Profile updated successfully!');
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to update profile';
      setError(msg);
      toast.error(msg);
    } finally { setLoading(false); }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { fetchAllDustbins(); }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (location) { fetchEnvironmentData(location.lat, location.lng); } }, [location]);
  useEffect(() => { getCurrentLocation(); }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { checkAuth(); }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { fetchAllHospitals(); }, []);

  useEffect(() => {
    if (user) {
      document.cookie = `user=${encodeURIComponent(JSON.stringify(user))}; path=/; max-age=${7 * 24 * 60 * 60}`;
    } else {
      document.cookie = 'user=; path=/; max-age=0';
    }
  }, [user]);

  return (
    <AppContext.Provider value={{
      token, login, logout,
      user, setUser,
      dustbins, setDustbins, addDustbin, fetchAllDustbins, fetchNearbyDustbins,
      hospitals, fetchAllHospitals, fetchNearbyHospitals,environment, setEnvironment,
      location, loading, error, fetchProfile, updateProfile,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used within an AppProvider');
  return context;
};