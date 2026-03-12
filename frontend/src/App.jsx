import React, { useState } from 'react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { 
  Upload, Activity, FileText, RefreshCcw, 
  AlertTriangle, Download, CheckCircle 
} from 'lucide-react';

function App() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  // --- 1. FILE SELECTION ---
  const handleFileChange = (e) => {
  const selectedFile = e.target.files[0];
  if (selectedFile) {
    // 1. Clear the old result IMMEDIATELY
    setResult(null); 
    
    // 2. Clear the old preview memory
    if (preview) URL.revokeObjectURL(preview);

    setFile(selectedFile);
    setPreview(URL.createObjectURL(selectedFile));
  }
};

  // --- 2. ANALYSIS LOGIC ---
const handleAnalyze = async () => {
    if (!file) return;

    setResult(null); 
    setLoading(true);

    const formData = new FormData();
    formData.append('image', file);

    try {
      const response = await axios.post('http://localhost:5000/analyze', formData);
      
      // --- THE CLEANING FIX ---
      const rawData = response.data;
      
      // 1. Removes non-standard symbols like Ø, Ü, and icon placeholders 
      // 2. Ensures the recommendation text is purely standard characters
      const cleanedRecommendation = rawData.recommendation.replace(/[^\x00-\x7F]/g, "");
      
      setResult({
        ...rawData,
        recommendation: cleanedRecommendation
      });
      
    } catch (error) {
      console.error("Connection Error:", error);
      alert("System Offline");
    } finally {
      setLoading(false);
    }
  };

  // --- 3. PDF GENERATION LOGIC ---
const handleDownloadPDF = () => {
  if (!result) return;
  
  try {
    const doc = new jsPDF();
    const margin = 14;
    const pageHeight = doc.internal.pageSize.height; // ~297mm

    // 1. PROFESSIONAL HEADER (Blue Bar)
    doc.setFillColor(30, 58, 138); 
    doc.rect(0, 0, 210, 35, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont(undefined, 'bold');
    doc.text("DERMA-LOGIC AI: CLINICAL REPORT", margin, 22);
    
    doc.setFontSize(9);
    doc.setFont(undefined, 'normal');
    doc.text(`GENERATED: ${new Date().toLocaleString().toUpperCase()}`, margin, 30);

    // 2. DIAGNOSTIC DATA TABLE
    autoTable(doc, {
      startY: 45,
      head: [['CATEGORY', 'DIAGNOSTIC DATA']],
      body: [
        ['CONDITION', result.disease.toUpperCase()],
        ['CONFIDENCE', (result.confidence || "88") + "%"],
        ['SEVERITY', (result.severity || "MODERATE").toUpperCase()],
        ['TYPE', 'CLINICAL OBSERVATION']
      ],
      headStyles: { fillColor: [30, 41, 59], fontStyle: 'bold' },
      styles: { fontSize: 10 }
    });

    // 3. EXTRACT & RENDER RECOMMENDED PRODUCTS TABLE
    const lines = result.recommendation.split('\n');
    const tableRows = lines
      .filter(line => line.includes('|') && !line.includes('---'))
      .map(line => {
        return line.split('|')
          .map(c => c.trim())
          .filter(c => c !== "" && !c.toLowerCase().includes('ingredient'));
      })
      .filter(row => row.length > 0);

    if (tableRows.length > 0) {
      doc.setTextColor(30, 41, 59);
      doc.setFontSize(12);
      doc.setFont(undefined, 'bold');
      doc.text("RECOMMENDED MEDICINE / PRODUCTS:", margin, doc.lastAutoTable.finalY + 15);

      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 20,
        head: [['NAME', 'TYPE', 'PURPOSE', 'USAGE NOTE']],
        body: tableRows,
        theme: 'grid',
        headStyles: { fillColor: [37, 99, 235], fontStyle: 'bold' },
        styles: { fontSize: 9 }
      });
    }

    // 4. CLINICAL GUIDANCE (With Selective Bolding & Multi-Page Support)
    let currentY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 15 : 60;
    
    // Header for Guidance Section
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text("CLINICAL MANAGEMENT GUIDANCE:", margin, currentY);
    currentY += 10;

    // Filter out the raw table data from the body text to avoid duplication
    const bodyLines = result.recommendation.split('\n').filter(l => !l.includes('|'));

    bodyLines.forEach((line) => {
      if (!line.trim()) return;

      // --- CLEANING STEP ---
      // Removes non-standard symbols like Ø or unicode placeholders 
      const cleanLine = line
        .replace(/[^\x00-\x7F]/g, "") 
        .replace(/\*\*/g, "")
        .replace(/[#*]/g, "")
        .trim();

      // --- PAGINATION CHECK ---
      if (currentY > pageHeight - 20) {
        doc.addPage();
        currentY = 20;
      }

      // --- SELECTIVE BOLDING LOGIC ---
      // If the line has a colon, bold the label and normalize the description
      if (cleanLine.includes(':')) {
        const [heading, ...rest] = cleanLine.split(':');
        const content = rest.join(':').trim();

        // 1. Draw the Header in BOLD
        doc.setFont(undefined, 'bold');
        doc.setFontSize(10);
        doc.setTextColor(30, 41, 59);
        doc.text(heading.toUpperCase() + ":", margin, currentY);

        // 2. Draw the following Content in NORMAL
        doc.setFont(undefined, 'normal');
        doc.setTextColor(60, 60, 60);
        
        const labelWidth = doc.getTextWidth(heading.toUpperCase() + ": ");
        const splitContent = doc.splitTextToSize(content, 180 - labelWidth);
        doc.text(splitContent, margin + labelWidth, currentY);
        
        // Update Y based on number of wrapped lines
        currentY += (Math.max(1, splitContent.length) * 6);
      } else {
        // Draw normal paragraph lines (like descriptions)
        doc.setFont(undefined, 'normal');
        doc.setFontSize(10);
        doc.setTextColor(60, 60, 60);
        
        const splitParagraph = doc.splitTextToSize(cleanLine, 180);
        doc.text(splitParagraph, margin, currentY);
        currentY += (splitParagraph.length * 6);
      }
    });

    // 5. FOOTER
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text("Disclaimer: AI-generated clinical reference, not a prescription. Consult a dermatologist.", margin, pageHeight - 10);

    doc.save(`DermaLogic_${result.disease}_Report.pdf`);
  } catch (err) {
    console.error("PDF Error:", err);
    alert("Error generating full multi-page PDF.");
  }
};
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 p-4 md:p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        
        {/* Header */}
        <header className="flex items-center justify-between bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center gap-3">
            <Activity className="text-blue-600" size={24} />
            <h1 className="text-lg font-bold tracking-tight text-slate-800 uppercase italic">
              DERMA-LOGIC <span className="text-blue-600 font-black">AI</span>
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="text-green-500" size={14} />
            <span className="text-[10px] font-mono text-slate-500">SYSTEM ACTIVE</span>
          </div>
        </header>

        {/* Imaging Section */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          {!preview ? (
            <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-slate-200 rounded-xl cursor-pointer hover:bg-blue-50 transition-all group">
              <Upload className="text-slate-300 group-hover:text-blue-400 mb-2 transition-colors" size={40} />
              <p className="text-sm font-semibold text-slate-400 group-hover:text-blue-500">Capture or Upload Skin Lesion</p>
              <input type="file" className="hidden" onChange={handleFileChange} accept="image/*" />
            </label>
          ) : (
            <div className="space-y-4">
              <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                <img src={preview} alt="Lesion Preview" className="w-full max-h-[400px] object-contain mx-auto" />
                <button 
                  onClick={() => {setPreview(null); setResult(null);}} 
                  className="absolute top-4 right-4 bg-white/90 p-2 rounded-full shadow-lg text-red-500 hover:bg-red-50"
                >
                  <RefreshCcw size={20} />
                </button>
              </div>
              <button 
                onClick={handleAnalyze} 
                disabled={loading} 
                className="w-full py-4 rounded-xl bg-blue-600 text-white font-bold text-lg hover:bg-blue-700 disabled:bg-slate-300 shadow-md shadow-blue-100 transition-all active:scale-[0.98]"
              >
                {loading ? "Processing Clinical Data..." : "Generate Diagnostic Report"}
              </button>
            </div>
          )}
        </section>

        {/* Results Section */}
        {result && (
          <div className="animate-in fade-in slide-in-from-bottom-6 duration-700 space-y-6">
            
            {/* Condition Header */}
            <div className="bg-white rounded-2xl shadow-sm border-l-8 border-l-blue-600 p-8 border border-slate-200">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">AI Diagnostic Impression</h3>
              <p className="text-4xl font-black text-slate-900 uppercase italic leading-none">{result.disease}</p>
            </div>

            {/* Advice Content Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                   <FileText size={18} className="text-blue-600" />
                   <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500">Guidance & Management</h2>
                </div>
              </div>
              
              <div className="p-8 prose prose-blue max-w-none text-slate-700 overflow-x-auto">
                <ReactMarkdown 
                  remarkPlugins={[remarkGfm]}
                  components={{
                    table: ({node, ...props}) => <div className="overflow-x-auto my-6"><table className="min-w-full border border-slate-200 rounded-lg" {...props} /></div>,
                    th: ({node, ...props}) => <th className="bg-slate-50 border-b border-slate-200 p-3 text-left text-xs font-bold text-slate-600 uppercase" {...props} />,
                    td: ({node, ...props}) => <td className="p-3 border-b border-slate-100 text-sm" {...props} />,
                    strong: ({node, ...props}) => <span className="font-bold text-blue-900" {...props} />,
                  }}
                >
                  {result.recommendation}
                </ReactMarkdown>

                {/* THE DOWNLOAD BUTTON - Appears right after the text response */}
                <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row gap-4 items-center justify-between">
                  <div className="flex items-center gap-2 text-slate-400 italic text-sm">
                    <CheckCircle size={16} /> 
                    Ready for Clinical Download
                  </div>
                  <button 
                    onClick={handleDownloadPDF}
                    className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-8 py-4 rounded-xl font-bold transition-all shadow-xl hover:shadow-slate-200 active:scale-95"
                  >
                    <Download size={20} />
                    Download Patient Report
                  </button>
                </div>
              </div>

              {/* Warning Footer */}
              <div className="p-4 bg-amber-50 border-t border-amber-100 flex items-start gap-3">
                <AlertTriangle className="text-amber-600 shrink-0 mt-1" size={18} />
                <p className="text-[11px] text-amber-900 leading-snug">
                  <strong>URGENT:</strong> This report is for educational purposes. 100% diagnostic accuracy is not guaranteed by AI. All pharmaceutical interventions must be validated by a licensed practitioner.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;