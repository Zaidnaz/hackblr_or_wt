'use client';
import { useState, useEffect } from 'react';
import Vapi from '@vapi-ai/web';
import { Mic, MicOff, Search, FileText } from 'lucide-react';

// IMPORTANT: Paste your actual Public Key here
const vapi = new Vapi('d6b96334-a9ae-4df1-b742-b98a83f058f5');

export default function Home() {
  const [callStatus, setCallStatus] = useState('inactive');
  const [transcript, setTranscript] = useState('');

  useEffect(() => {
    vapi.on('call-start', () => setCallStatus('active'));
    vapi.on('call-end', () => setCallStatus('inactive'));
    
    vapi.on('message', (message) => {
      if (message.type === 'transcript' && message.transcriptType === 'final') {
        setTranscript((prev) => prev + '\nUser: ' + message.transcript);
      }
      if (message.type === 'tool-calls') {
         setTranscript((prev) => prev + '\nSystem: [Initiating Vector Search in local Qdrant...]');
      }
    });

    vapi.on('error', (e) => {
      console.error('Vapi Error:', e);
      setTranscript((prev) => prev + '\nSystem Error: ' + e.message);
    });

    // TypeScript Fix: Wrapped in curly braces so it returns void
    return () => {
      vapi.removeAllListeners();
    };
  }, []);

  const toggleCall = () => {
    if (callStatus === 'active') {
      vapi.stop();
    } else {
      // IMPORTANT: Paste your actual Agent/Assistant ID here
      vapi.start('0cd90f1d-ddd3-4041-945b-53f6fd1c11ec');
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-10 flex flex-col items-center justify-center font-sans">
      <div className="max-w-4xl w-full grid grid-cols-2 gap-8">
        
        <div className="flex flex-col items-center justify-center space-y-8 bg-gray-800 p-10 rounded-2xl border border-gray-700 shadow-2xl">
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-cyan-400">
            Civic Access AI
          </h1>
          <p className="text-gray-400 text-center">Tap to ask about healthcare schemes.</p>
          
          <button onClick={toggleCall} className={`p-8 rounded-full transition-all duration-300 ${callStatus === 'active' ? 'bg-red-500 hover:bg-red-600 animate-pulse' : 'bg-emerald-500 hover:bg-emerald-600'}`}>
            {callStatus === 'active' ? <MicOff size={48} /> : <Mic size={48} />}
          </button>
        </div>

        <div className="bg-gray-800 p-8 rounded-2xl border border-gray-700 flex flex-col h-[500px]">
          <div className="flex items-center space-x-2 border-b border-gray-700 pb-4 mb-4">
            <Search className="text-cyan-400" />
            <h2 className="text-xl font-semibold">Live System Logs</h2>
          </div>
          <div className="flex-1 overflow-y-auto space-y-4 text-sm font-mono text-gray-300 whitespace-pre-wrap">
            {transcript || "Backend: Local Qdrant RAG ready. Waiting for voice..."}
          </div>
        </div>

      </div>
    </div>
  );
}