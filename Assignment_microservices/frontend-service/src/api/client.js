import axios from "axios";

export const userApi = axios.create({
  baseURL: import.meta.env.VITE_USER_API_URL || "http://localhost:5001",
});

export const productApi = axios.create({
  baseURL: import.meta.env.VITE_PRODUCT_API_URL || "http://localhost:5002",
});

export const orderApi = axios.create({
  baseURL: import.meta.env.VITE_ORDER_API_URL || "http://localhost:5003",
});

export function applyAuthToken(token) {
  const header = token ? `Bearer ${token}` : "";
  userApi.defaults.headers.common.Authorization = header;
  orderApi.defaults.headers.common.Authorization = header;
}
