import React, { useState, useEffect } from 'react';
import NetworkGraph from './components/NetworkGraph';
import PacketChart from './components/PacketChart';
import AnalysisPanel from './components/AnalysisPanel';
import { generateRandomTrace } from './services/mockData';
import { TraceSession, NodeType } from './types';

function App() {
  const [query, setQuery] = useState('duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion');
  const [currentTrace, setCurrentTrace] = useState<TraceSession | null>(null);
  const [replayStep, setReplayStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  // Default to 'map' to satisfy user request for World Map visualization
  const [viewMode, setViewMode] = useState<'topology' | 'map'>('map');

  // Initial Load
  useEffect(() => {
    handleSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = () => {
    const newTrace = generateRandomTrace(query);
    setCurrentTrace(newTrace);
    setReplayStep(0);
    setIsPlaying(true);
  };

  // Playback Logic
  useEffect(() => {
    let interval: number;
    if (isPlaying && currentTrace) {
      interval = window.setInterval(() => {
        setReplayStep(prev => {
          if (prev >= currentTrace.nodes.length) { // Allow one step past end to show completion
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 800); 
    }
    return () => clearInterval(interval);
  }, [isPlaying, currentTrace]);

  const togglePlay = () => setIsPlaying(!isPlaying);

  return (
    <div className="min-h-screen bg-tor-black text-tor-text font-sans pb-12">
      
      {/* --- HEADER --- */}
      <header className="border-b border-tor-border bg-black h-14 flex items-center justify-between px-6 sticky top-0 z-50">
        <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-tor-green"></div>
            <h1 className="font-bold text-lg tracking-tight">
                <span className="text-white">TORFLOW</span> 
                <span className="text-tor-green text-xs ml-2 font-mono font-normal opacity-70">v2.0.4-RC</span>
            </h1>
        </div>

        <div className="flex items-center gap-0">
            <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <span className="text-gray-500 text-xs font-mono">TARGET:</span>
                </div>
                <input 
                    type="text" 
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="bg-tor-muted/30 border border-tor-border text-gray-300 text-sm font-mono py-1.5 pl-16 pr-4 w-[450px] focus:outline-none focus:border-gray-500 placeholder-gray-600"
                />
                <div className="absolute inset-y-0 right-2 flex items-center">
                    <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
            </div>
            <button 
                onClick={handleSearch}
                className="bg-tor-muted hover:bg-gray-600 text-white text-xs font-bold px-4 py-2 border-l border-tor-border uppercase tracking-wide transition-colors"
            >
                Intercept
            </button>
        </div>

        <div className="flex gap-3">
             <button className="flex items-center gap-2 text-blue-400 border border-blue-900/50 bg-blue-900/10 px-3 py-1.5 text-xs font-bold rounded hover:bg-blue-900/20 transition-colors">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                UPLOAD DB
             </button>
             <button className="flex items-center gap-2 text-gray-400 border border-tor-border bg-tor-panel px-3 py-1.5 text-xs font-bold rounded hover:text-white transition-colors" onClick={() => window.print()}>
                EXPORT REPORT
             </button>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto p-6 space-y-6">
        
        {/* --- SESSION INFO BAR --- */}
        <div className="grid grid-cols-12 gap-6 h-28">
            {/* Session Controller */}
            <div className="col-span-8 bg-tor-panel border border-tor-border rounded p-4 relative flex flex-col justify-between">
                <div className="flex justify-between items-start">
                    <div>
                        <div className="text-[10px] text-gray-500 font-bold tracking-widest uppercase mb-1">SESSION ID</div>
                        <div className="text-blue-400 font-mono text-xl">sess_{currentTrace?.id.substring(0, 12) || '---'}</div>
                    </div>
                    <div className="text-right">
                        <div className="text-[10px] text-gray-500 font-bold tracking-widest uppercase mb-1">ELAPSED TIME</div>
                        <div className="text-white font-mono text-xl">0ms <span className="text-gray-600 text-sm">/ 3395ms</span></div>
                    </div>
                </div>
                
                {/* Progress Bar & Play Button */}
                <div className="flex items-center gap-4 mt-2">
                    <button 
                        onClick={togglePlay}
                        className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all ${isPlaying ? 'border-tor-green text-tor-green bg-tor-green/10' : 'border-gray-500 text-gray-500 hover:border-white hover:text-white'}`}
                    >
                        {isPlaying ? (
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
                        ) : (
                            <svg className="w-3 h-3 pl-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                        )}
                    </button>
                    
                    <div className="flex-1 h-2 bg-black rounded-full overflow-hidden border border-tor-border relative">
                        <div 
                            className="h-full bg-tor-green transition-all duration-300 ease-linear shadow-[0_0_10px_#00ff00]"
                            style={{ width: `${currentTrace ? (replayStep / currentTrace.nodes.length) * 100 : 0}%` }}
                        ></div>
                    </div>
                </div>
            </div>

            {/* Threat Score */}
            <div className="col-span-4 bg-tor-panel border border-tor-border rounded p-4 flex flex-col items-center justify-center relative overflow-hidden">
                <div className="text-[10px] text-gray-500 font-bold tracking-widest uppercase mb-2">THREAT SCORE</div>
                <div className={`text-6xl font-bold ${
                    (currentTrace?.anomalies.length || 0) > 1 ? 'text-tor-red drop-shadow-[0_0_15px_rgba(255,42,42,0.5)]' : 
                    (currentTrace?.anomalies.length || 0) > 0 ? 'text-tor-yellow' : 'text-tor-green'
                }`}>
                    {currentTrace ? 24 + (currentTrace.anomalies.length * 12) : 0}
                </div>
                <div className="text-gray-500 text-xs mt-2 font-mono">Heuristic Analysis</div>
            </div>
        </div>

        {/* --- TABS --- */}
        <div className="flex border-b border-tor-border">
            <button 
                onClick={() => setViewMode('topology')}
                className={`px-6 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${viewMode === 'topology' ? 'border-tor-green text-tor-green' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
            >
                Circuit Logic
            </button>
            <button 
                onClick={() => setViewMode('map')}
                className={`px-6 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${viewMode === 'map' ? 'border-tor-green text-tor-green' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
            >
                Geo-Location Map
            </button>
            <div className="ml-auto flex items-center gap-4 pr-4 text-[10px] font-mono text-gray-500 uppercase">
                <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-white"></span> Source</div>
                <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-tor-green"></span> Guard Node</div>
                <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-tor-blue"></span> Middle Relay</div>
                <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-tor-red"></span> Exit Node</div>
                <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-tor-yellow"></span> Destination</div>
            </div>
        </div>

        {/* --- MAIN VISUALIZATION AREA --- */}
        <div className="grid grid-cols-12 gap-6 h-[400px]">
            {/* Network Graph */}
            <div className="col-span-7 h-full">
               {currentTrace && (
                   <NetworkGraph trace={currentTrace} currentStep={replayStep} viewMode={viewMode} />
               )}
            </div>

            {/* Analysis Widgets */}
            <div className="col-span-5 flex flex-col gap-6 h-full">
                {/* Packet Chart */}
                <div className="flex-1 min-h-0">
                     {currentTrace && <PacketChart trace={currentTrace} />}
                </div>

                {/* Packet Inspector */}
                <div className="h-40 bg-tor-panel border border-tor-border rounded p-4 font-mono text-xs">
                    <h3 className="text-gray-500 font-bold uppercase text-[10px] mb-4 border-b border-gray-800 pb-2">Real-Time Packet Inspector</h3>
                    
                    {currentTrace && currentTrace.packets[Math.min(replayStep, currentTrace.packets.length - 1)] && (
                        <div className="grid grid-cols-2 gap-y-4">
                            <div>
                                <div className="text-gray-600 mb-1">Source IP</div>
                                <div className="text-blue-400">{currentTrace.nodes[0].ip}</div>
                            </div>
                            <div>
                                <div className="text-gray-600 mb-1">Dest IP</div>
                                <div className="text-tor-red truncate" title={currentTrace.targetQuery}>
                                    {currentTrace.targetQuery.length > 25 ? currentTrace.targetQuery.substring(0, 25) + '...' : currentTrace.targetQuery}
                                </div>
                            </div>
                            <div>
                                <div className="text-gray-600 mb-1">Size</div>
                                <div className="text-white">
                                    {currentTrace.packets[Math.min(replayStep, currentTrace.packets.length - 1)].sizeBytes} Bytes
                                </div>
                            </div>
                            <div>
                                <div className="text-gray-600 mb-1">Flags</div>
                                <div className="text-tor-yellow">
                                    [CLR] {currentTrace.packets[Math.min(replayStep, currentTrace.packets.length - 1)].flags.join(' ')}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>

        {/* --- AI ANALYSIS --- */}
        {currentTrace && <AnalysisPanel trace={currentTrace} />}

        {/* --- PACKET LOG TABLE --- */}
        <div className="bg-tor-panel border border-tor-border rounded overflow-hidden">
            <div className="flex justify-between items-center px-4 py-2 bg-black border-b border-tor-border">
                <h3 className="text-gray-300 text-sm font-bold">Packet Capture Log</h3>
                <span className="text-gray-600 text-xs font-mono">100 Events captured</span>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs">
                    <thead className="bg-black text-gray-500 border-b border-gray-800">
                        <tr>
                            <th className="px-4 py-2 w-12">#</th>
                            <th className="px-4 py-2">Time Offset</th>
                            <th className="px-4 py-2">Source</th>
                            <th className="px-4 py-2">Destination</th>
                            <th className="px-4 py-2">Proto</th>
                            <th className="px-4 py-2">Len</th>
                            <th className="px-4 py-2">Info</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-900">
                        {currentTrace?.packets.map((packet, idx) => (
                            <tr key={idx} className={`hover:bg-gray-900 ${replayStep === idx ? 'bg-tor-green/10 text-tor-green' : 'text-gray-400'}`}>
                                <td className="px-4 py-2">{packet.hopId + 1}</td>
                                <td className="px-4 py-2">{(idx * 29).toFixed(3)}</td>
                                <td className="px-4 py-2 text-blue-400">{currentTrace.nodes[0].ip}</td>
                                <td className="px-4 py-2 text-tor-red truncate max-w-[200px]">{currentTrace.targetQuery}</td>
                                <td className="px-4 py-2">{packet.protocol}</td>
                                <td className="px-4 py-2 text-white">{packet.sizeBytes}</td>
                                <td className="px-4 py-2 uppercase">{packet.flags.length > 0 ? packet.flags.join(' ') : 'PAYLOAD (TLS)'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
        
        <div className="text-center text-gray-600 text-[10px] pt-4 font-mono">
             TOR Traffic Visualizer © 2025. For authorized forensic analysis only. <br/> Generated Data. Do not use for live operations.
        </div>

      </main>
    </div>
  );
}

export default App;