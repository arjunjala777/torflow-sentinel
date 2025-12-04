import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { TraceSession } from '../types';

interface Props {
  trace: TraceSession;
}

const PacketChart: React.FC<Props> = ({ trace }) => {
  const data = trace.packets.map((p, i) => ({
    name: i * 150, // Approximation of time
    timeStr: (i * 150).toString(),
    size: p.sizeBytes,
    hop: p.hopId
  }));

  return (
    <div className="w-full h-full bg-tor-panel rounded border border-tor-border p-4 flex flex-col">
       <div className="flex justify-between items-center mb-4">
            <h3 className="text-gray-400 text-xs font-bold font-mono">PACKET LENGTH ANALYSIS</h3>
            <span className="text-gray-600 text-[10px] font-mono">X: Time (ms) | Y: Size (Bytes)</span>
       </div>
       
       <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
            <defs>
                <linearGradient id="colorSizeGreen" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00ff00" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#00ff00" stopOpacity={0}/>
                </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={true} />
            <XAxis 
                dataKey="timeStr" 
                stroke="#444" 
                fontSize={10} 
                tick={{fill: '#666'}} 
                interval={1}
            />
            <YAxis 
                stroke="#444" 
                fontSize={10} 
                tick={{fill: '#666'}} 
                domain={[0, 'auto']}
            />
            <Tooltip 
                contentStyle={{ backgroundColor: '#000', borderColor: '#333', color: '#00ff00', fontSize: '12px' }}
                itemStyle={{ color: '#00ff00' }}
                cursor={{ stroke: '#444', strokeWidth: 1 }}
            />
            <ReferenceLine y={512} stroke="#ff2a2a" strokeDasharray="5 5" label={{ value: 'TOR Cell (512B)', fill: '#ff2a2a', fontSize: 10, position: 'insideTopRight' }} />
            <Area 
                type="monotone" 
                dataKey="size" 
                stroke="#00ff00" 
                strokeWidth={2}
                fillOpacity={1} 
                fill="url(#colorSizeGreen)" 
                animationDuration={1000}
                isAnimationActive={true}
            />
            </AreaChart>
        </ResponsiveContainer>
      </div>
       <div className="text-right mt-2 text-gray-500 text-[10px] font-mono">Latency (ms)</div>
    </div>
  );
};

export default PacketChart;