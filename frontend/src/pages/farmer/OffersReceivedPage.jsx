import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { offersAPI, messagesAPI } from '../../services/api';
import { 
  ShoppingBag, 
  CheckCircle2, 
  XCircle, 
  RotateCcw, 
  Sparkles, 
  MessageSquare, 
  AlertCircle, 
  Clock, 
  Scale, 
  TrendingUp, 
  User, 
  Phone,
  X,
  History
} from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';

const OffersReceivedPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Counter Modal State
  const [activeOffer, setActiveOffer] = useState(null);
  const [counterPrice, setCounterPrice] = useState('');
  const [counterNote, setCounterNote] = useState('');
  const [submittingCounter, setSubmittingCounter] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  const fetchOffers = async () => {
    setLoading(true);
    try {
      const res = await offersAPI.getFarmerOffers();
      if (res.data?.offers) {
        setOffers(res.data.offers);
      }
    } catch (err) {
      console.error('Failed to load farmer offers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOffers();
  }, []);

  const handleAccept = async (offerId) => {
    if (!window.confirm('Are you sure you want to accept this offer? This will finalize the deal.')) return;
    setActionError('');
    try {
      const res = await offersAPI.acceptOffer(offerId);
      if (res.data?.success) {
        setActionSuccess('Offer accepted! Deal finalized successfully.');
        fetchOffers();
        setTimeout(() => setActionSuccess(''), 3000);
      }
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to accept offer');
    }
  };

  const handleReject = async (offerId) => {
    const reason = prompt('Optional: Reason for declining this offer (e.g., price too low, stock reserved):');
    if (reason === null) return;
    setActionError('');
    try {
      const res = await offersAPI.rejectOffer(offerId, { reason });
      if (res.data?.success) {
        setActionSuccess('Offer declined.');
        fetchOffers();
        setTimeout(() => setActionSuccess(''), 3000);
      }
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to decline offer');
    }
  };

  const openCounterModal = (offer) => {
    setActiveOffer(offer);
    setCounterPrice(offer.aiAnalysis?.suggestedCounterPrice || offer.offeredPrice);
    setCounterNote('');
    setActionError('');
  };

  const messageBuyer = async (offer) => {
    try {
      const res = await messagesAPI.startConversation({
        recipientId: offer.buyer._id,
        cropId: offer.crop?._id,
        offerId: offer._id,
        initialMessage: `Regarding our offer negotiation for ${offer.crop?.name || 'your crop'}`,
      });
      if (res.data?.conversation) {
        navigate('/farmer/messages');
      }
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to open buyer conversation');
    }
  };

  const handleCounterSubmit = async (e) => {
    e.preventDefault();
    if (!counterPrice || Number(counterPrice) <= 0) return;

    setSubmittingCounter(true);
    setActionError('');
    try {
      const res = await offersAPI.counterOffer(activeOffer._id, {
        counterPrice: Number(counterPrice),
        message: counterNote,
      });

      if (res.data?.success) {
        setActionSuccess(`Counter-offer of ₹${counterPrice} sent to ${activeOffer.buyer?.name}!`);
        setActiveOffer(null);
        fetchOffers();
        setTimeout(() => setActionSuccess(''), 3000);
      }
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to submit counter-offer');
    } finally {
      setSubmittingCounter(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full mb-1.5">
              <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
              <span>Offer Management & AI Negotiation</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Buyer Offers Received
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Review wholesale bids, compare net profit deductions, accept favorable deals, or submit AI-optimized counter-offers.
            </p>
          </div>

          <button
            onClick={fetchOffers}
            className="text-xs font-bold text-emerald-700 bg-white border border-slate-300 hover:bg-slate-50 px-3.5 py-2 rounded-xl shadow-sm"
          >
            Refresh Offers
          </button>
        </div>

        {actionSuccess && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl text-xs flex items-center gap-2 shadow-sm animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {actionError && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl text-xs flex items-center gap-2 shadow-sm animate-fadeIn">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Offers List */}
        {loading ? (
          <LoadingSpinner message="Loading received buyer offers..." size="large" />
        ) : offers.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No buyer offers received yet"
            description="When wholesale buyers or retailers place bids on your crop listings, they will appear here with AI financial evaluations."
          />
        ) : (
          <div className="space-y-6">
            {offers.map((offer) => {
              const isPending = ['pending', 'countered_by_buyer'].includes(offer.status);
              const isAccepted = offer.status === 'accepted';
              const isRejected = offer.status === 'rejected';
              const isCounteredByFarmer = offer.status === 'countered_by_farmer';

              return (
                <div
                  key={offer._id}
                  className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all space-y-5"
                >
                  {/* Top Bar: Crop details & Status */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                          Crop: {offer.crop?.name}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-xs text-slate-500">
                          Listed Target: <strong>₹{offer.crop?.expectedPricePerUnit}/{offer.unit}</strong>
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                        Offer from {offer.buyer?.name || 'APMC Buyer'}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {offer.buyer?.businessType || 'Buyer'}
                        {offer.buyer?.phone ? ` • ${offer.buyer.phone}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider ${
                        isAccepted ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : isRejected ? 'bg-red-100 text-red-800 border border-red-300'
                        : isCounteredByFarmer ? 'bg-blue-100 text-blue-800 border border-blue-300'
                        : 'bg-amber-100 text-amber-800 border border-amber-300'
                      }`}>
                        {offer.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>

                  {/* Financial Breakdown Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs">
                    <div>
                      <span className="text-slate-400 font-medium">Offered Price</span>
                      <p className="text-base font-extrabold text-slate-900 mt-0.5">
                        ₹{offer.offeredPrice} <span className="text-[11px] font-normal text-slate-500">/{offer.unit}</span>
                      </p>
                    </div>

                    <div>
                      <span className="text-slate-400 font-medium">Quantity Volume</span>
                      <p className="text-base font-extrabold text-slate-900 mt-0.5">
                        {offer.offeredQuantity} <span className="text-[11px] font-normal text-slate-500">{offer.unit}</span>
                      </p>
                    </div>

                    <div>
                      <span className="text-slate-400 font-medium">Gross Revenue</span>
                      <p className="text-base font-extrabold text-slate-900 mt-0.5">
                        ₹{(offer.offeredPrice * offer.offeredQuantity).toLocaleString()}
                      </p>
                    </div>

                    <div>
                      <span className="text-slate-400 font-medium">Est. Net Profit</span>
                      <p className="text-base font-extrabold text-emerald-700 mt-0.5">
                        {Number.isFinite(offer.aiAnalysis?.netProfit)
                          ? `₹${offer.aiAnalysis.netProfit.toLocaleString()}`
                          : 'Not available'}
                      </p>
                    </div>
                  </div>

                  {/* AI Recommendation Alert */}
                  {offer.aiAnalysis?.recommendation && (
                    <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 text-xs space-y-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                        <Sparkles className="w-4 h-4 text-emerald-600" />
                        <span>SmartKrishi AI Analysis & Recommendation:</span>
                        <span className="ml-auto bg-emerald-200/60 text-emerald-800 text-[10px] px-2 py-0.5 rounded-full font-bold">
                          {offer.aiAnalysis.verdict}
                        </span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">
                        {offer.aiAnalysis.recommendation}
                      </p>
                      <div className="flex gap-4 text-[11px] text-slate-500 pt-1">
                        <span>Est. Transport: ₹{offer.aiAnalysis.estimatedTransportCost}</span>
                        <span>Packaging: ₹{offer.aiAnalysis.estimatedPackagingCost}</span>
                        <span>Net/kg: ₹{offer.aiAnalysis.profitPerUnit}</span>
                      </div>
                    </div>
                  )}

                  {/* Buyer Message if present */}
                  {offer.message && (
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs text-slate-600 flex items-start gap-2">
                      <MessageSquare className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-slate-700">Buyer Note:</strong> {offer.message}
                      </div>
                    </div>
                  )}

                  {/* Negotiation Timeline History */}
                  {offer.negotiationHistory && offer.negotiationHistory.length > 0 && (
                    <div className="pt-2 border-t border-slate-100">
                      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                        <History className="w-3.5 h-3.5" />
                        <span>Negotiation Activity Log</span>
                      </p>
                      <div className="space-y-1.5 text-xs text-slate-600">
                        {offer.negotiationHistory.map((h, hIdx) => (
                          <div key={hIdx} className="flex justify-between items-center bg-slate-50 px-3 py-1.5 rounded-lg">
                            <span>
                              <strong className="capitalize">{h.role}:</strong> {h.message || `Countered ₹${h.price}`}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(h.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  {isPending && (
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2.5 justify-end">
                      <button
                        onClick={() => handleReject(offer._id)}
                        className="bg-white hover:bg-red-50 text-red-600 border border-red-200 font-bold px-4 py-2 rounded-xl text-xs transition-colors flex items-center gap-1.5"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Decline Offer</span>
                      </button>

                      <button
                        onClick={() => openCounterModal(offer)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-4 py-2 rounded-xl text-xs transition-colors flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Propose Counter-Offer</span>
                      </button>

                      <button
                        onClick={() => messageBuyer(offer)}
                        className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold px-4 py-2 rounded-xl text-xs transition-colors flex items-center gap-1.5"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>Message Buyer</span>
                      </button>

                      <button
                        onClick={() => handleAccept(offer._id)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2 rounded-xl text-xs transition-colors shadow-sm shadow-emerald-600/20 flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Accept Offer (Finalize Deal)</span>
                      </button>
                    </div>
                  )}

                </div>
              );
            })}
          </div>
        )}

        {/* COUNTER OFFER MODAL */}
        {activeOffer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-100 relative">
              <button
                onClick={() => setActiveOffer(null)}
                className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  Submit Counter-Offer
                </h3>
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs mb-4 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Current Buyer Offer:</span>
                  <strong>₹{activeOffer.offeredPrice}/{activeOffer.unit}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Your Asking Target:</span>
                  <strong className="text-emerald-700">₹{activeOffer.crop?.expectedPricePerUnit}/{activeOffer.unit}</strong>
                </div>
              </div>

              <form onSubmit={handleCounterSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                    Your Revised Counter Price (₹ / {activeOffer.unit}) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    step={0.5}
                    value={counterPrice}
                    onChange={(e) => setCounterPrice(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                    Message to Buyer (Explanation)
                  </label>
                  <textarea
                    rows={2}
                    value={counterNote}
                    onChange={(e) => setCounterNote(e.target.value)}
                    placeholder="e.g. This is Grade A quality produce with low moisture. Best final price is ₹..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Instant Calculation Preview */}
                <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200 text-xs flex justify-between items-center font-medium text-emerald-900">
                  <span>Projected Gross Revenue:</span>
                  <strong className="text-sm">
                    ₹{((Number(counterPrice) || 0) * activeOffer.offeredQuantity).toLocaleString()}
                  </strong>
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveOffer(null)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-300 font-semibold text-slate-700 hover:bg-slate-50 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingCounter}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl transition-all shadow-sm text-xs disabled:opacity-50"
                  >
                    {submittingCounter ? 'Submitting...' : 'Send Counter-Offer'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default OffersReceivedPage;
