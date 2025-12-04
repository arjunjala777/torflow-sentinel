export enum NodeType {
  SOURCE = 'Source',
  GUARD = 'Guard',
  MIDDLE = 'Middle',
  EXIT = 'Exit',
  DESTINATION = 'Destination'
}

export enum TrafficStatus {
  CLEAN = 'Clean',
  SUSPICIOUS = 'Suspicious',
  MALICIOUS = 'Malicious',
  UNKNOWN = 'Analyzing'
}

export interface GeoLocation {
  lat: number;
  lng: number;
  country: string;
  city: string;
}

export interface TorNode {
  id: string;
  type: NodeType;
  ip: string;
  asn: string;
  org: string;
  category: 'ISP' | 'Hosting' | 'Business' | 'Education';
  geo: GeoLocation;
  latencyMs: number;
  bandwidth: number; // Mbps
  uptime: number; // percentage
  flags: string[];
}

export interface PacketMetric {
  hopId: number;
  nodeId: string;
  timestamp: number;
  sizeBytes: number;
  protocol: string;
  encrypted: boolean;
  entropy: number; // 0-8 (8 is high entropy/encrypted)
  flags: string[]; // e.g., "SYN", "ACK", "PSH"
}

export interface TraceSession {
  id: string;
  targetQuery: string;
  timestamp: number;
  status: TrafficStatus;
  nodes: TorNode[];
  packets: PacketMetric[];
  anomalies: string[];
  features: string[]; // e.g., "VPN Tunneled", "Cloud Hosting Exit"
  aiAnalysis?: string;
}