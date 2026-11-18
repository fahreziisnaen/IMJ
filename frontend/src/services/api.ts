import { HealthInfo, Product, Truck } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

// Health Check
export async function getHealthStatus(): Promise<HealthInfo> {
  const response = await fetch(`${API_BASE_URL}/health`);
  if (!response.ok) {
    throw new Error(`Health check failed with status: ${response.status}`);
  }
  return response.json();
}

// Products API
export interface GetProductsParams {
  search?: string;
  profile_type?: string;
  include_inactive?: boolean;
}

export async function getProducts(params?: GetProductsParams): Promise<Product[]> {
  const query = new URLSearchParams();
  if (params?.search) query.append('search', params.search);
  if (params?.profile_type && params.profile_type !== 'all') {
    query.append('profile_type', params.profile_type);
  }
  if (params?.include_inactive) query.append('include_inactive', 'true');

  const url = `${API_BASE_URL}/products${query.toString() ? `?${query.toString()}` : ''}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch products: ${response.status}`);
  }
  return response.json();
}

export async function getProduct(id: string): Promise<Product> {
  const response = await fetch(`${API_BASE_URL}/products/${id}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch product: ${response.status}`);
  }
  return response.json();
}

export async function createProduct(productData: Partial<Product>): Promise<Product> {
  const response = await fetch(`${API_BASE_URL}/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(productData),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Failed to create product (${response.status})`);
  }
  return response.json();
}

export async function updateProduct(id: string, productData: Partial<Product>): Promise<Product> {
  const response = await fetch(`${API_BASE_URL}/products/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(productData),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Failed to update product (${response.status})`);
  }
  return response.json();
}

export async function deleteProduct(id: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/products/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error(`Failed to delete product (${response.status})`);
  }
}

// Trucks API
export async function getTrucks(include_inactive: boolean = false): Promise<Truck[]> {
  const query = include_inactive ? '?include_inactive=true' : '';
  const response = await fetch(`${API_BASE_URL}/trucks${query}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch trucks: ${response.status}`);
  }
  return response.json();
}

export async function getTruck(id: string): Promise<Truck> {
  const response = await fetch(`${API_BASE_URL}/trucks/${id}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch truck: ${response.status}`);
  }
  return response.json();
}

export async function createTruck(truckData: Partial<Truck>): Promise<Truck> {
  const response = await fetch(`${API_BASE_URL}/trucks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(truckData),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Failed to create truck (${response.status})`);
  }
  return response.json();
}

export async function updateTruck(id: string, truckData: Partial<Truck>): Promise<Truck> {
  const response = await fetch(`${API_BASE_URL}/trucks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(truckData),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Failed to update truck (${response.status})`);
  }
  return response.json();
}

export async function deleteTruck(id: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/trucks/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error(`Failed to delete truck (${response.status})`);
  }
}

// Loading Sessions API
export async function createLoadingSession(payload: {
  truck_id: string;
  mode?: string;
  requested_objective?: string;
  items?: any[];
}): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/loading-sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Failed to create loading session (${response.status})`);
  }
  return response.json();
}

export async function getLoadingSession(id: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/loading-sessions/${id}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch loading session: ${response.status}`);
  }
  return response.json();
}

export async function replaceLoadingSessionItems(id: string, items: any[]): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/loading-sessions/${id}/items`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Failed to update session items (${response.status})`);
  }
  return response.json();
}

export async function validateLoadingSession(id: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/loading-sessions/${id}/validate`, {
    method: 'POST',
  });
  if (!response.ok) {
    throw new Error(`Failed to validate session: ${response.status}`);
  }
  return response.json();
}

export async function completeLoadingSession(id: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/loading-sessions/${id}/complete`, {
    method: 'POST',
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Failed to complete session (${response.status})`);
  }
  return response.json();
}

// Optimization API
export async function solveOptimization(payload: any): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/optimization/solve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Optimization request failed (${response.status})`);
  }
  return response.json();
}

export async function getLoadingSessions(statusFilter?: string): Promise<any[]> {
  const query = statusFilter && statusFilter !== 'all' ? `?status=${statusFilter}` : '';
  const response = await fetch(`${API_BASE_URL}/loading-sessions${query}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch loading sessions: ${response.status}`);
  }
  return response.json();
}

export function getLoadingSessionReportUrl(sessionId: string, format: 'pdf' | 'xlsx' | 'csv' = 'pdf'): string {
  return `${API_BASE_URL}/loading-sessions/${sessionId}/report?format=${format}`;
}
