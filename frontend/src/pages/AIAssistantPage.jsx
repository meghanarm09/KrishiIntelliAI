import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { aiAPI } from '../services/api';
import { 
  Sparkles, 
  Send, 
  Bot, 
  User, 
  HelpCircle, 
  CheckCircle2, 
  Scale, 
  TrendingUp, 
  Warehouse, 
  Calculator,
  AlertCircle,
  Clock,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';
import LoadingSpinner from '../components/common/LoadingSpinner';

const AIAssistantPage = () => {
  const { user, role } = useAuth();
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: `Hello ${user ? user.name : 'Farmer'}! I am **SmartKrishi AI**, your agricultural decision companion.\n\nI analyze your live crops, buyer offers, logistics expenses, and mandi holding fees using our transparent domain rule engine.\n\nYou can ask me questions about:\n- **Evaluating offers & highest profit ranking**\n- **Counter-offer recommendations**\n- **Shared transportation freight matching**\n- **Sell now vs. Cold storage economic simulation**`,
      engine: 'SmartKrishi Domain Rule Engine (Zero-Config Active)',
      recommendations: [
        'Click any suggestion chip below to evaluate your active offers',
        'Use the Sell vs. Store tab on the right to simulate storage economics'
      ],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
  ]);
  const [inputPrompt, setInputPrompt] = useState('');
  const [loading, setLoading] = useState(false);

  // Sell vs Store Simulator State
  const [simQty, setSimQty] = useState(1000);
  const [simSpot, setSimSpot] = useState(25);
  const [simFuture, setSimFuture] = useState(33);
  const [simMonths, setSimMonths] = useState(2);
  const [simStorageRate, setSimStorageRate] = useState(2.0);
  const [simLossPct, setSimLossPct] = useState(6);
  const [simResult, setSimResult] = useState(null);
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState('');

  const promptChips = [
    'Which offer gives me the highest profit?',
    'Should I accept this offer?',
    'Can I share transportation?',
    'How much will I earn on 1000 kg produce at ₹28/kg?',
    'Should I sell or store my crop for 2 months?',
  ];

  const handleSendMessage = async (queryText = null) => {
    const textToSend = queryText || inputPrompt;
    if (!textToSend || textToSend.trim() === '') return;

    const userMessage = {
      sender: 'user',
      text: textToSend,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!queryText) setInputPrompt('');
    setLoading(true);

    try {
      const res = await aiAPI.queryAI(textToSend, {});
      if (res.data?.success && res.data.data) {
        const aiData = res.data.data;
        const botMessage = {
          sender: 'bot',
          text: aiData.reply,
          engine: aiData.engine,
          recommendations: aiData.recommendations,
          data: aiData.data,
          disclaimer: aiData.disclaimer,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, botMessage]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: 'Unable to connect to SmartKrishi backend. Please check that the Express backend server is running.',
          engine: 'Error',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleRunSimulator = async () => {
    setSimLoading(true);
    setSimError('');
    try {
      const res = await aiAPI.calculateSellVsStore({
        quantityKg: simQty,
        currentSpotPrice: simSpot,
        expectedFuturePrice: simFuture,
        holdingMonths: simMonths,
        monthlyStoragePerKg: simStorageRate,
        spoilageLossPercent: simLossPct,
      });
      if (res.data?.success) {
        setSimResult(res.data.calculation);
      }
    } catch (err) {
      setSimError(err.response?.data?.message || 'Unable to run the sell-versus-store simulation.');
    } finally {
      setSimLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full mb-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>SmartKrishi AI Decision Engine</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Agricultural Advisory & Negotiation Assistant
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Rule-based mathematical modeling for net profits, price targets, freight pooling, and storage economics.
            </p>
          </div>

          <div className="bg-white border border-emerald-200 px-3.5 py-2 rounded-xl text-xs flex items-center gap-2 shadow-sm text-emerald-900 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Engine: Domain Rule Engine v1.0 (Zero-Config Active)</span>
          </div>
        </div>

        {/* Main 2-Column Layout: Chat on Left, Sell-vs-Store on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Chat Interface (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 shadow-sm flex flex-col h-[700px] overflow-hidden">
            
            {/* Chat Messages Scroll Area */}
            <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4">
              {messages.map((msg, index) => (
                <div
                  key={index}
                  className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.sender === 'bot' && (
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-green-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <Sparkles className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-emerald-600 text-white shadow-sm rounded-br-none'
                        : 'bg-slate-50 text-slate-800 border border-slate-200/80 rounded-tl-none'
                    }`}
                  >
                    {/* Render message body with basic formatting */}
                    <div className="whitespace-pre-line space-y-1">
                      {msg.text.split('**').map((part, i) =>
                        i % 2 === 1 ? <strong key={i} className={msg.sender === 'user' ? 'text-white' : 'text-slate-900'}>{part}</strong> : part
                      )}
                    </div>

                    {/* Recommendations chips if present */}
                    {msg.recommendations && msg.recommendations.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-200/70 space-y-1.5">
                        <p className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
                          Key Recommendations:
                        </p>
                        {msg.recommendations.map((rec, rIdx) => (
                          <div key={rIdx} className="flex items-start gap-1.5 text-xs text-slate-700">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{rec}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Disclaimer */}
                    {msg.disclaimer && (
                      <p className="mt-2.5 text-[10px] text-slate-600 italic border-t border-slate-200 pt-1.5">
                        ℹ️ {msg.disclaimer}
                      </p>
                    )}

                    <div className="text-[10px] opacity-60 text-right mt-1">
                      {msg.time}
                    </div>
                  </div>

                  {msg.sender === 'user' && (
                    <div className="w-8 h-8 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0 text-xs font-bold shadow-sm">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex gap-3 items-center text-slate-400 text-xs py-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center animate-spin">
                    <RefreshCw className="w-4 h-4" />
                  </div>
                  <span>SmartKrishi AI is computing net margins & logistics...</span>
                </div>
              )}
            </div>

            {/* Prompt Chips Bar */}
            <div className="p-3 bg-slate-50 border-t border-slate-100 flex gap-1.5 overflow-x-auto">
              {promptChips.map((chip, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(chip)}
                  disabled={loading}
                  className="bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200 text-[11px] font-medium px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors shrink-0"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="p-3 bg-white border-t border-slate-200 flex gap-2"
            >
              <input
                type="text"
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                placeholder="Ask about comparing buyer offers, logistics, counter-offers, or profits..."
                className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
              />
              <button
                type="submit"
                disabled={loading || !inputPrompt.trim()}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl text-sm transition-all shadow-sm disabled:opacity-50 flex items-center gap-1.5"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>

          </div>

          {/* Sell vs Store Decision Simulator (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                <Warehouse className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Sell Now vs. Store Economic Simulator
                </h2>
                <p className="text-[11px] text-slate-500">
                  Use your own price and cost assumptions to simulate storage economics.
                </p>
              </div>
            </div>

            {/* Simulator Inputs */}
            <div className="space-y-3 text-xs">
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
                The prefilled inputs are examples, not current market data or a price forecast.
              </p>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">
                    Cargo Quantity (kg)
                  </label>
                  <input
                    type="number"
                    min={100}
                    value={simQty}
                    onChange={(e) => setSimQty(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">
                    Current Spot Price (₹/kg)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={simSpot}
                    onChange={(e) => setSimSpot(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">
                    Expected Future Price (₹/kg)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={simFuture}
                    onChange={(e) => setSimFuture(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">
                    Holding Duration (Months)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={simMonths}
                    onChange={(e) => setSimMonths(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">
                    Storage Rent (₹/kg/mo)
                  </label>
                  <input
                    type="number"
                    step={0.2}
                    value={simStorageRate}
                    onChange={(e) => setSimStorageRate(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">
                    Shrinkage / Spoilage (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={simLossPct}
                    onChange={(e) => setSimLossPct(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-bold"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleRunSimulator}
                disabled={simLoading}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl transition-all shadow-sm text-xs mt-2"
              >
                {simLoading ? 'Simulating...' : 'Run Decision Simulation'}
              </button>
            </div>

            {simError && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {simError}
              </p>
            )}

            {/* Simulator Output Result Card */}
            {simResult && (
              <div className="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-3 animate-fadeIn">
                <div className="flex justify-between items-center pb-2 border-b border-slate-200 font-bold">
                  <span>Economic Outcome Comparison:</span>
                  <span className={simResult.comparison.isStoreFavorable ? 'text-emerald-700' : 'text-amber-700'}>
                    {simResult.comparison.isStoreFavorable ? 'Storing Favorable' : 'Selling Now Favorable'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                    <p className="text-slate-500 font-semibold uppercase text-[10px]">Scenario A: Sell Now</p>
                    <p className="text-sm font-extrabold text-slate-800 mt-1">₹{simResult.sellNow.netProfit.toLocaleString()}</p>
                    <p className="text-slate-400 mt-0.5">₹{simResult.sellNow.spotPrice}/kg spot</p>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                    <p className="text-slate-500 font-semibold uppercase text-[10px]">Scenario B: Store {simMonths} Mo</p>
                    <p className="text-sm font-extrabold text-slate-800 mt-1">₹{simResult.storeLater.netProfit.toLocaleString()}</p>
                    <p className="text-slate-400 mt-0.5">₹{simResult.storeLater.expectedPrice}/kg projected</p>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                  <strong>Break-Even Target:</strong> Future price must exceed <strong>₹{simResult.comparison.breakEvenFuturePrice}/kg</strong> (+{simResult.comparison.requiredPriceSurgePercent}%) to cover storage rent and {simLossPct}% spoilage.
                </div>

                <p className="text-[11px] text-slate-600 italic">
                  {simResult.comparison.verdict}
                </p>
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
};

export default AIAssistantPage;
