export type ProfileType = 
  | 'SHS' 
  | 'RHS' 
  | 'WF' 
  | 'I_BEAM' 
  | 'ANGLE' 
  | 'CHANNEL' 
  | 'FLAT_BAR' 
  | 'ROUND_BAR' 
  | 'SQUARE_BAR' 
  | 'CUSTOM';

export interface ProductProfileParameters {
  width_mm?: number;
  height_mm?: number;
  thickness_mm?: number;
  web_thickness_mm?: number;
  flange_thickness_mm?: number;
  outer_diameter_mm?: number;
  wall_thickness_mm?: number;
  polygon_vertices?: [number, number][];
  [key: string]: unknown;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  profile_type: ProfileType;
  length_mm: number;
  weight_per_piece_kg: number;
  stock_qty: number;
  material_grade?: string;
  display_color?: string;
  is_active: boolean;
  profile_parameters?: ProductProfileParameters;
}

export interface Truck {
  id: string;
  code: string;
  name: string;
  bed_length_mm: number;
  bed_width_mm: number;
  usable_loading_height_mm: number;
  max_payload_kg: number;
  tare_weight_kg: number;
  max_gross_weight_kg?: number;
  max_front_axle_load_kg?: number;
  max_rear_axle_load_kg?: number;
  wheelbase_mm?: number;
  front_axle_position_mm?: number;
  rear_axle_position_mm?: number;
  max_front_overhang_mm?: number;
  max_rear_overhang_mm?: number;
  sidewall_height_mm?: number;
  configuration: Record<string, unknown>;
  is_active: boolean;
}

export type LoadingMode = 'manual' | 'automatic' | 'mixed';
export type SessionStatus = 'draft' | 'validating' | 'optimized' | 'approved' | 'completed' | 'cancelled';
export type RotationCode = 'R0' | 'R90' | 'R180' | 'R270';

export interface LoadingItem {
  id: string;
  session_id: string;
  product_id?: string;
  product_snapshot: Product;
  quantity: number;
  position_x_mm: number;
  position_y_mm: number;
  position_z_mm: number;
  rotation_code: RotationCode;
  layer_index?: number;
  placement_group?: string;
  validation: {
    is_valid: boolean;
    collision: boolean;
    out_of_bounds: boolean;
    reason?: string;
  };
}

export interface LoadingSession {
  id: string;
  session_number: string;
  truck_id: string;
  mode: LoadingMode;
  status: SessionStatus;
  truck_snapshot: Truck;
  requested_objective?: string;
  items: LoadingItem[];
  created_at: string;
  updated_at: string;
}

export interface HealthInfo {
  status: string;
  app_name: string;
  version: string;
  environment: string;
  database_status: string;
  db_dialect: string;
  timestamp: string;
}

export type NavigationTab = 
  | 'dashboard' 
  | 'simulator' 
  | 'products' 
  | 'trucks' 
  | 'history' 
  | 'reports' 
  | 'settings';



export interface ValidationCheckResult {
  check_name: string;
  status: 'VALID' | 'INVALID' | 'WARNING' | 'NOT_ASSESSED';
  is_valid: boolean;
  details: string;
  metrics: Record<string, any>;
}

export interface CenterOfGravity {
  x_mm: number;
  y_mm: number;
  z_mm: number;
  longitudinal_balance_pct: number;
  lateral_balance_pct: number;
}

export interface ProductBreakdown {
  sku: string;
  name: string;
  count: number;
  mass_kg: number;
  percentage: number;
  color: string;
}

export interface SessionMetrics {
  total_pieces: number;
  product_types_count: number;
  total_cargo_mass_kg: number;
  max_payload_kg: number;
  remaining_payload_kg: number;
  payload_utilization_pct: number;
  occupied_volume_m3: number;
  truck_envelope_volume_m3: number;
  volume_utilization_pct: number;
  layers_count: number;
  center_of_gravity: CenterOfGravity;
  product_breakdown: ProductBreakdown[];
}

export interface FullValidationReport {
  is_overall_valid: boolean;
  metrics: SessionMetrics;
  checks: ValidationCheckResult[];
  warnings: string[];
}


export interface UnplacedItemRecord {
  product_id?: string;
  sku: string;
  name: string;
  requested_qty: number;
  placed_qty: number;
  unplaced_qty: number;
  reason: string;
}

export interface OptimizationResult {
  run_id: string;
  algorithm_name: string;
  algorithm_version: string;
  status: 'succeeded' | 'partial' | 'infeasible' | 'failed';
  objective: string;
  placements: LoadingItem[];
  unplaced_items: UnplacedItemRecord[];
  metrics: SessionMetrics;
  warnings: string[];
  runtime_ms: number;
  message: string;
}

export interface OptimizationSolveRequest {
  truck_id?: string;
  truck_snapshot?: Truck;
  items: Array<{
    product_id?: string;
    product_snapshot: Product;
    requested_qty: number;
    priority: number;
  }>;
  objective: string;
  allowed_rotations?: RotationCode[];
  time_limit_ms?: number;
}
