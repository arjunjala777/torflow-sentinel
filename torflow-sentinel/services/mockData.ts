import { NodeType, TorNode, TraceSession, TrafficStatus, PacketMetric } from '../types';

const COUNTRIES = [
  { code: 'US', name: 'United States', lat: 37.0902, lng: -95.7129, city: 'Ashburn' },
  { code: 'DE', name: 'Germany', lat: 51.1657, lng: 10.4515, city: 'Frankfurt' },
  { code: 'NL', name: 'Netherlands', lat: 52.1326, lng: 5.2913, city: 'Amsterdam' },
  { code: 'FR', name: 'France', lat: 46.2276, lng: 2.2137, city: 'Paris' },
  { code: 'RU', name: 'Russia', lat: 61.5240, lng: 105.3188, city: 'Moscow' },
  { code: 'SG', name: 'Singapore', lat: 1.3521, lng: 103.8198, city: 'Singapore' },
  { code: 'GB', name: 'United Kingdom', lat: 55.3781, lng: -3.4360, city: 'London' },
  { code: 'RO', name: 'Romania', lat: 45.9432, lng: 24.9668, city: 'Bucharest' },
  { code: 'IN', name: 'India', lat: 20.5937, lng: 78.9629, city: 'Mumbai' },
  { code: 'JP', name: 'Japan', lat: 36.2048, lng: 138.2529, city: 'Tokyo' },
];

const ASN_DB = [
  { asn: 'AS7922', org: 'Comcast Cable', category: 'ISP' },
  { asn: 'AS3320', org: 'Deutsche Telekom', category: 'ISP' },
  { asn: 'AS6830', org: 'Liberty Global', category: 'ISP' },
  { asn: 'AS16509', org: 'Amazon.com (AWS)', category: 'Hosting' },
  { asn: 'AS15169', org: 'Google LLC', category: 'Hosting' },
  { asn: 'AS14061', org: 'DigitalOcean', category: 'Hosting' },
  { asn: 'AS9009', org: 'M247 Ltd', category: 'Hosting' },
  { asn: 'AS24940', org: 'Hetzner Online', category: 'Hosting' },
  { asn: 'AS1103', org: 'SURFnet', category: 'ISP' }, // Educational ISP often looks like ISP
  { asn: 'AS55836', org: 'ReliableSite', category: 'Hosting' }
];

const generateIP = () => Array.from({ length: 4 }, () => Math.floor(Math.random() * 256)).join('.');
const getRandomItem = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

export const generateRandomTrace = (query: string): TraceSession => {
  const nodes: TorNode[] = [];
  const packets: PacketMetric[] = [];
  const sessionId = crypto.randomUUID();
  const baseTime = Date.now();
  const features: string[] = [];
  const anomalies: string[] = [];

  // Path Generation
  const pathTypes = [NodeType.SOURCE, NodeType.GUARD, NodeType.MIDDLE, NodeType.EXIT, NodeType.DESTINATION];
  
  // Logic: Is this a "Cloud" route?
  let cloudNodeCount = 0;

  pathTypes.forEach((type, index) => {
    const country = getRandomItem(COUNTRIES);
    const lat = country.lat + (Math.random() - 0.5) * 5;
    const lng = country.lng + (Math.random() - 0.5) * 5;
    
    let asnData = getRandomItem(ASN_DB);
    
    // Logic to enforce realistic TOR patterns
    if (type === NodeType.SOURCE || type === NodeType.DESTINATION) {
        // Endpoints are often ISPs (Residential/Commercial)
        // Unless it's a hidden service or VPN exit
        asnData = ASN_DB.filter(a => a.category === 'ISP')[Math.floor(Math.random() * 3)] || asnData;
    } else {
         // Relays are very often Hosting providers
        if (Math.random() > 0.3) {
            asnData = ASN_DB.filter(a => a.category === 'Hosting')[Math.floor(Math.random() * 5)] || asnData;
        }
    }

    if (asnData.category === 'Hosting') cloudNodeCount++;

    nodes.push({
      id: `node-${index}`,
      type,
      ip: generateIP(),
      asn: asnData.asn,
      org: asnData.org,
      category: asnData.category as any,
      geo: { lat, lng, country: country.code, city: country.city },
      latencyMs: Math.floor(Math.random() * 150) + 20,
      bandwidth: Math.floor(Math.random() * 1000) + 10,
      uptime: 90 + Math.random() * 10,
      flags: index === 3 ? ['Exit', 'Fast', 'Valid'] : ['Fast', 'Stable', 'Guard']
    });
  });

  if (cloudNodeCount >= 3) features.push("Cloud-Heavy Route");

  // Packet Simulation
  let currentSize = 586; 
  const isSpoofed = Math.random() > 0.8;
  const isVpn = Math.random() > 0.7;

  if (isVpn) {
    features.push("VPN Encapsulation Suspected");
    currentSize += 68; 
  }

  nodes.forEach((node, idx) => {
    let entropy = 7.8;
    if (node.type === NodeType.SOURCE || node.type === NodeType.DESTINATION) {
      entropy = isVpn ? 7.9 : 4.5; 
    }

    if (isSpoofed && node.type === NodeType.MIDDLE) {
      currentSize += 200; 
      anomalies.push(`Packet correlation mismatch at ${node.type}`);
    }

    if (node.latencyMs > 300) {
      anomalies.push(`Latency Spike at ${node.type}`);
    }

    packets.push({
      hopId: idx,
      nodeId: node.id,
      timestamp: baseTime + (idx * node.latencyMs),
      sizeBytes: currentSize + Math.floor(Math.random() * 5),
      protocol: 'TCP',
      encrypted: node.type !== NodeType.DESTINATION,
      entropy,
      flags: idx === 0 ? ['SYN'] : idx === nodes.length - 1 ? ['ACK', 'FIN'] : ['PSH', 'ACK']
    });
  });

  let status = TrafficStatus.CLEAN;
  if (anomalies.length > 0) status = TrafficStatus.SUSPICIOUS;
  if (anomalies.length > 2 || (isSpoofed && isVpn)) status = TrafficStatus.MALICIOUS;

  return {
    id: sessionId,
    targetQuery: query,
    timestamp: baseTime,
    status,
    nodes,
    packets,
    anomalies,
    features
  };
};