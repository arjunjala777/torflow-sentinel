import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { TraceSession } from '../types';
import { analyzeTraceWithGemini } from '../services/geminiService';

interface Props {
  trace: TraceSession;
}

const AnalysisPanel: React.FC<Props> = ({ trace }) => {
  const [analysis, setAnalysis] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchAnalysis = async () => {
      setLoading(true);
      const result = await analyzeTraceWithGemini(trace);
      setAnalysis(result);
      setLoading(false);
    };

    if (trace) {
      fetchAnalysis();
    }
  }, [trace.id]); 

  return (
    <div className="bg-tor-panel rounded border border-tor-border p-6 mt-6">
      <div className="flex items-start justify-between">
        <div className="flex gap-3">
             <div className="mt-1">
                <svg className="w-5 h-5 text-blue-400" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5zm0 9l2.5-1.25L12 8.5l-2.5 1.25L12 11zm0 2.5l-5-2.5-5 2.5L12 22l10-8.5-5-2.5-5 2.5z"/></svg>
             </div>
             <div>
                <h3 className="text-white font-bold text-lg">Gemini AI Traffic Forensics</h3>
                <p className="text-gray-400 text-sm mt-1 max-w-2xl">
                    Use Google Gemini models to correlate packet sizes, hop latencies, and ASN reputation against known TOR relay lists. 
                    Detect correlation attacks and potential deanonymization attempts.
                </p>
             </div>
        </div>
        
        <button className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded font-bold text-sm shadow-lg shadow-blue-900/50 transition-all">
            Run Deep Analysis
        </button>
      </div>

      {loading ? (
           <div className="mt-6 p-4 border border-tor-border bg-black/50 rounded animate-pulse">
               <div className="h-4 bg-tor-border rounded w-3/4 mb-2"></div>
               <div className="h-4 bg-tor-border rounded w-1/2"></div>
           </div>
      ) : analysis && (
          <div className="mt-6 p-4 border border-tor-border bg-black/30 rounded">
             <div className="prose prose-invert prose-sm max-w-none font-mono text-gray-300">
                <ReactMarkdown>{analysis}</ReactMarkdown>
             </div>
          </div>
      )}
    </div>
  );
};

export default AnalysisPanel;