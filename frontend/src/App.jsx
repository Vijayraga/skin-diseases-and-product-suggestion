import React, { useState } from 'react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown'; // 1. Import the library
import { Upload, Activity, ShieldAlert, FileText, CheckCircle, RefreshCcw, AlertTriangle } from 'lucide-react';

function App() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setResult(null);
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true);
    
    const formData = new FormData();
    formData.append('image', file);

    try {
      const response = await axios.post('http://localhost:5000/analyze', formData);
      setResult(response.data);
    } catch (error) {
      console.error("Connection Error:", error);
      alert("System Offline: Unable to reach the diagnostic server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 font-sans text-slate-900 p-4 md:p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        
        {/* Header */}
        <header className="flex items-center justify-between bg-white p-5 rounded-2xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-3">
            <Activity className="text-blue-600" size={24} />
            <h1 className="text-lg font-bold tracking-tight text-gray-800 uppercase">DERMA-LOGIC <span className="text-blue-600 font-black">AI</span></h1>
          </div>
          <span className="text-[10px] bg-gray-100 px-2 py-1 rounded font-mono text-gray-500">VERSION 2026.1</span>
        </header>

        {/* Imaging Section */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6">
            {!preview ? (
              <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:bg-blue-50 transition-all">
                <Upload className="text-gray-300 mb-2" size={32} />
                <p className="text-sm font-medium text-gray-400">Upload Clinical Image</p>
                <input type="file" className="hidden" onChange={handleFileChange} accept="image/*" />
              </label>
            ) : (
              <div className="space-y-4">
                <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-black">
                  <img src={preview} alt="Scan Preview" className="w-full max-h-96 object-contain" />
                  <button onClick={() => {setPreview(null); setResult(null);}} className="absolute top-4 right-4 bg-white/90 p-2 rounded-full shadow-md text-red-500">
                    <RefreshCcw size={18} />
                  </button>
                </div>
                <button onClick={handleAnalyze} disabled={loading} className="w-full py-4 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 disabled:bg-gray-300 transition-all">
                  {loading ? "Analyzing..." : "Generate AI Report"}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Results Section */}
        {result && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
            
            {/* Condition Header */}
            <div className="bg-white rounded-2xl shadow-sm border-l-4 border-l-blue-600 p-6 border border-gray-200">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Diagnostic Impression:</h3>
              <p className="text-3xl font-black text-gray-900 mt-1 uppercase italic tracking-tight">{result.disease}</p>
            </div>

            {/* Markdown Advice Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-4 border-b border-gray-100 bg-gray-50 flex items-center gap-2">
                <FileText size={16} className="text-gray-400" />
                <h2 className="text-xs font-bold uppercase tracking-widest text-gray-500">Clinical Management Guidance</h2>
              </div>
              
              {/* 2. RENDER THE MARKDOWN HERE */}
              <div className="p-8 prose prose-slate max-w-none text-gray-700 leading-relaxed">
                <ReactMarkdown
                  components={{
                    // Style markdown elements with Tailwind
                    strong: ({node, ...props}) => <span className="font-bold text-slate-900 underline decoration-blue-200 decoration-2" {...props} />,
                    p: ({node, ...props}) => <p className="mb-4 last:mb-0" {...props} />,
                    li: ({node, ...props}) => <li className="list-disc ml-4 mb-2" {...props} />,
                  }}
                >
                  {result.recommendation}
                </ReactMarkdown>
              </div>

              <div className="p-4 bg-amber-50 border-t border-amber-100 flex items-start gap-3">
                <AlertTriangle className="text-amber-600 shrink-0" size={18} />
                <p className="text-[11px] text-amber-800 leading-tight">
                  NOTICE: This computational analysis requires confirmation via clinical pathology. Contact a specialist immediately if the lesion exhibits rapid morphological changes.
                </p>
              </div>
            </div>

            {/* Disclaimer Footer */}
            <div className="p-6 bg-slate-800 rounded-2xl text-[10px] text-slate-400 uppercase tracking-tighter leading-normal text-justify">
              <p className="font-bold text-white mb-2 underline decoration-red-500">REGULATORY DISCLAIMER</p>
              This report is generated by a generative AI model (Gemini 3 Flash). It does not substitute for a biopsy or a professional dermatological diagnosis. The accuracy of "SkinScan AI" has not been evaluated by the FDA or local health authorities.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;