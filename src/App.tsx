import React, { useState } from 'react';
import { Upload, FileText, Download, Loader2, Sparkles, Palette, Presentation, Layout, Copy, RefreshCw } from 'lucide-react';
import { extractPPTData, StyleProfile, PPTElement } from './lib/pptxReader';
import { analyzePPTStyle, generatePPTStructure, imitatePPT, PresentationData } from './lib/gemini';
import { createPPTX } from './lib/pptxGenerator';
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [pptData, setPptData] = useState<PPTElement | null>(null);
  const [styleAnalysis, setStyleAnalysis] = useState<string | null>(null);
  const [generatedData, setGeneratedData] = useState<PresentationData | null>(null);
  const [prompt, setPrompt] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'study' | 'generate'>('study');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (!uploadedFile) return;

    if (!uploadedFile.name.endsWith('.pptx')) {
      setError('Please upload a valid .pptx file');
      return;
    }

    setFile(uploadedFile);
    setError(null);
    setIsAnalyzing(true);
    setStyleAnalysis(null);
    setPptData(null);
    setGeneratedData(null);

    try {
      const data = await extractPPTData(uploadedFile);
      setPptData(data);
      const result = await analyzePPTStyle(data.style);
      setStyleAnalysis(result || 'No style analysis available.');
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to analyze PPT');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleImitate = async () => {
    if (!pptData) return;
    setIsGenerating(true);
    setError(null);
    try {
      const data = await imitatePPT(pptData.text, pptData.style);
      setGeneratedData(data);
      setActiveTab('generate');
    } catch (err) {
      console.error(err);
      setError('Failed to imitate presentation');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setError(null);
    try {
      const data = await generatePPTStructure(prompt, pptData?.style || undefined);
      setGeneratedData(data);
    } catch (err) {
      console.error(err);
      setError('Failed to generate presentation structure');
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadPPT = () => {
    if (generatedData) {
      createPPTX(generatedData);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] font-sans">
      {/* Header */}
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <Presentation className="text-white w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F172A]">PPT Cloner & AI</h1>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setActiveTab('study')}
              className={cn("px-4 py-2 rounded-lg text-sm font-medium transition-all", activeTab === 'study' ? "bg-indigo-50 text-indigo-600" : "text-slate-500 hover:bg-slate-50")}
            >
              Learn & Extract
            </button>
            <button 
              onClick={() => setActiveTab('generate')}
              className={cn("px-4 py-2 rounded-lg text-sm font-medium transition-all", activeTab === 'generate' ? "bg-indigo-50 text-indigo-600" : "text-slate-500 hover:bg-slate-50")}
            >
              Generate & Clone
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {activeTab === 'study' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left: Upload & Extraction */}
            <section className="space-y-6">
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-[#E2E8F0]">
                <div className="flex items-center gap-2 mb-4">
                  <Palette className="text-indigo-600 w-5 h-5" />
                  <h2 className="text-lg font-semibold">Extract Elements</h2>
                </div>
                
                <label className="relative group cursor-pointer block">
                  <div className={cn(
                    "border-2 border-dashed rounded-xl p-8 transition-all flex flex-col items-center justify-center gap-3",
                    file ? "border-indigo-200 bg-indigo-50" : "border-[#CBD5E1] hover:border-indigo-400 hover:bg-slate-50"
                  )}>
                    <Upload className={cn("w-10 h-10 transition-colors", file ? "text-indigo-600" : "text-[#94A3B8] group-hover:text-indigo-500")} />
                    <div className="text-center">
                      <p className="font-medium text-[#334155]">
                        {file ? file.name : "Upload PPT to extract all elements"}
                      </p>
                      <p className="text-sm text-[#64748B]">Text, Style, and Layout will be captured</p>
                    </div>
                  </div>
                  <input type="file" className="hidden" accept=".pptx" onChange={handleFileUpload} />
                </label>

                {file && pptData && (
                  <button
                    onClick={handleImitate}
                    disabled={isGenerating}
                    className="w-full mt-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-100"
                  >
                    {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Copy className="w-4 h-4" />}
                    Imitate & Clone this PPT
                  </button>
                )}

                {error && (
                  <div className="mt-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100">
                    {error}
                  </div>
                )}
              </div>

              {isAnalyzing && (
                <div className="bg-white rounded-2xl p-12 shadow-sm border border-[#E2E8F0] flex flex-col items-center justify-center gap-4">
                  <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                  <p className="text-[#64748B] font-medium animate-pulse">Extracting elements...</p>
                </div>
              )}

              {pptData && !isAnalyzing && (
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-[#E2E8F0] animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <h3 className="font-semibold text-[#0F172A] mb-4 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-600" />
                    Extracted Content
                  </h3>
                  <div className="bg-slate-50 rounded-xl p-4 max-h-[400px] overflow-y-auto text-xs font-mono text-slate-600 whitespace-pre-wrap custom-scrollbar">
                    {pptData.text}
                  </div>
                </div>
              )}
            </section>

            {/* Right: Style Profile */}
            <section className="space-y-6">
              {styleAnalysis && (
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-[#E2E8F0] animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <h3 className="font-semibold text-[#0F172A] mb-4 flex items-center gap-2">
                    <Layout className="w-4 h-4 text-indigo-600" />
                    Visual Elements
                  </h3>

                  {pptData?.style && (
                    <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
                      {pptData.style.themeColors.map((clr, i) => (
                        <div key={i} className="flex flex-col items-center gap-1">
                          <div 
                            className="w-10 h-10 rounded-full border border-slate-200 shadow-sm" 
                            style={{ backgroundColor: `#${clr}` }}
                          />
                          <span className="text-[10px] font-mono text-slate-400">#{clr}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="prose prose-slate max-w-none text-sm leading-relaxed prose-headings:text-[#0F172A] prose-strong:text-[#0F172A]">
                    <Markdown>{styleAnalysis}</Markdown>
                  </div>
                </div>
              )}
            </section>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left: Generation Controls */}
            <section className="space-y-6">
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-[#E2E8F0]">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="text-purple-600 w-5 h-5" />
                  <h2 className="text-lg font-semibold">AI Generation</h2>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-[#64748B] mb-2">
                      New Content Prompt
                    </label>
                    <textarea
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="Describe the content for your new presentation..."
                      className="w-full min-h-[120px] p-4 rounded-xl border border-[#E2E8F0] focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all resize-none text-sm"
                    />
                  </div>

                  <button
                    onClick={handleGenerate}
                    disabled={isGenerating || !prompt.trim()}
                    className="w-full bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold py-3 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-slate-200"
                  >
                    {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    Generate New Presentation
                  </button>
                </div>
              </div>
            </section>

            {/* Right: Preview & Download */}
            <section className="space-y-6">
              {generatedData && (
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-[#E2E8F0] animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h3 className="font-bold text-[#0F172A] text-lg">{generatedData.title}</h3>
                      <p className="text-sm text-[#64748B]">Cloned with extracted elements</p>
                    </div>
                    <button
                      onClick={downloadPPT}
                      className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-all shadow-md"
                    >
                      <Download className="w-4 h-4" />
                      Download PPTX
                    </button>
                  </div>

                  <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                    {generatedData.slides.map((slide, idx) => (
                      <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                        <h4 className="font-semibold text-indigo-600 mb-2 text-sm">Slide {idx + 1}: {slide.title}</h4>
                        <ul className="space-y-1">
                          {slide.content.map((bullet, bIdx) => (
                            <li key={bIdx} className="text-sm text-[#475569] flex gap-2">
                              <span className="text-indigo-400 mt-1">•</span>
                              {bullet}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #E2E8F0;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #CBD5E1;
        }
      `}} />
    </div>
  );
}
