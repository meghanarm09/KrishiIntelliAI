import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { offersAPI } from '../../services/api';
import { 
  ShoppingBag, 
  CheckCircle2, 
  XCircle, 
  RotateCcw, 
  MessageSquare, 
  AlertCircle, 
  Clock, 
  History,
  X
} from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';

const MyBidsPage = () => {
  const { user } = useAuth();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Counter back modal
  const [activeOffer, setActiveOffer] = useState(null);
  const [counterPrice, setCounterPrice] = useState('');
  const [counterNote, setCounterNote] = useState('');
  const [submittingCounter, setSubmittingCounter] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  const fetchBuyerOffers = async () => {
    setLoading(true);
    try {
      const res = await offersAPI.getBuyerOffers();
      if (res.data?.offers) {
        setOffers(res.data.offers);
      }
    } catch (err) {
      console.error('Failed to load buyer offers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBuyerOffers();
  }, []);

  const handleAcceptCounter = async (offerId) => {
    if (!window.confirm('Accept farmer counter-offer and finalize purchase?')) return;
    setActionError('');
    try {
      const res = await offersAPI.acceptOffer(offerId);
      if (res.data?.success) {
        setActionSuccess('Counter-offer accepted! Deal finalized.');
        fetchBuyerOffers();
        setTimeout(() => setActionSuccess(''), 3000);
      }
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to accept counter-offer');
    }
  };

  const handleWithdrawOffer = async (offerId) => {
    if (!window.confirm('Withdraw this bid?')) return;
    setActionError('');
    try {
      const res = await offersAPI.rejectOffer(offerId, { reason: 'Offer withdrawn by buyer' });
      if (res.data?.success) {
        setActionSuccess('Bid withdrawn.');
        fetchBuyerOffers();
        setTimeout(() => setActionSuccess(''), 3000);
      }
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to withdraw bid');
    }
  };

  const openCounterModal = (offer) => {
    setActiveOffer(offer);
    setCounterPrice(offer.offeredPrice);
    setCounterNote('');
    setActionError('');
  };

  const handleCounterSubmit = async (e) => {
    e.preventDefault();
    setSubmittingCounter(true);
    setActionError('');
    try {
      const res = await offersAPI.counterOffer(activeOffer._id, {
        counterPrice: Number(counterPrice),
        message: counterNote,
      });

      if (res.data?.success) {
        setActionSuccess(`Revised counter bid of ₹${counterPrice} sent to farmer!`);
        setActiveOffer(null);
        fetchBuyerOffers();
        setTimeout(() => setActionSuccess(''), 3000);
      }
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to counter bid');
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
            <div className="inline-flex items-center gap-1.5 bg-blue-100 text-blue-800 text-xs font-bold px-3 py-1 rounded-full mb-1.5">
              <ShoppingBag className="w-3.5 h-3.5 text-blue-600" />
              <span>Purchase Orders & Bids</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              My Sent Offers & Negotiations
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Track bidding statuses, review farmer counter-proposals, and complete procurements.
            </p>
          </div>

          <button
            onClick={fetchBuyerOffers}
            className="text-xs font-bold text-blue-700 bg-white border border-slate-300 hover:bg-slate-50 px-3.5 py-2 rounded-xl shadow-sm"
          >
            Refresh Bids
          </button>
        </div>

        {actionSuccess && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl text-xs flex items-center gap-2 shadow-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {actionError && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl text-xs flex items-center gap-2 shadow-sm">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Bids List */}
        {loading ? (
          <LoadingSpinner message="Loading your submitted offers..." size="large" />
        ) : offers.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No offers placed yet"
            description="You have not submitted any bids. Visit the marketplace to bid on verified crops."
          />
        ) : (
          <div className="space-y-5">
            {offers.map((offer) => {
              const isFarmerCountered = offer.status === 'countered_by_farmer';
              const isAccepted = offer.status === 'accepted';
              const isRejected = offer.status === 'rejected';

              return (
                <div
                  key={offer._id}
                  className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Produce: {offer.crop?.name}
                      </span>
                      <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                        Farmer: {offer.farmer?.name || 'Farmer'}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Farm: {offer.farmer?.location?.village || ''}, {offer.farmer?.location?.district} • Phone: {offer.farmer?.phone}
                      </p>
                    </div>

                    <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider ${
                      isAccepted ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : isRejected ? 'bg-red-100 text-red-800'
                      : isFarmerCountered ? 'bg-purple-100 text-purple-800 border border-purple-300 animate-pulse'
                      : 'bg-amber-100 text-amber-800'
                    }`}>
                      {offer.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs">
                    <div>
                      <span className="text-slate-400">Your Bid Price</span>
                      <p className="text-base font-extrabold text-slate-900 mt-0.5">
                        ₹{offer.offeredPrice}/{offer.unit}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-400">Quantity Needed</span>
                      <p className="text-base font-extrabold text-slate-900 mt-0.5">
                        {offer.offeredQuantity} {offer.unit}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-400">Total Purchase Value</span>
                      <p className="text-base font-extrabold text-blue-700 mt-0.5">
                        ₹{(offer.offeredPrice * offer.offeredQuantity).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-400">Farmer Asking Target</span>
                      <p className="text-base font-bold text-slate-700 mt-0.5">
                        ₹{offer.crop?.expectedPricePerUnit}/{offer.unit}
                      </p>
                    </div>
                  </div>

                  {/* Negotiation Activity Log */}
                  {offer.negotiationHistory && offer.negotiationHistory.length > 0 && (
                    <div className="pt-1 text-xs">
                      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                        <History className="w-3.5 h-3.5" />
                        <span>Negotiation Activity:</span>
                      </p>
                      <div className="space-y-1">
                        {offer.negotiationHistory.map((h, i) => (
                          <div key={i} className="bg-slate-50 px-3 py-1.5 rounded-lg flex justify-between items-center text-slate-600">
                            <span>
                              <strong className="capitalize">{h.role}:</strong> {h.message || `₹${h.price}`}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(h.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions when Farmer Countered */}
                  {isFarmerCountered && (
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2.5 justify-end">
                      <button
                        onClick={() => handleWithdrawOffer(offer._id)}
                        className="bg-white hover:bg-red-50 text-red-600 border border-red-200 font-bold px-4 py-2 rounded-xl text-xs transition-colors"
                      >
                        Decline & Withdraw Bid
                      </button>
                      <button
                        onClick={() => openCounterModal(offer)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-4 py-2 rounded-xl text-xs transition-colors flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Counter Back</span>
                      </button>
                      <button
                        onClick={() => handleAcceptCounter(offer._id)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2 rounded-xl text-xs transition-colors shadow-sm flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Accept Farmer's Price</span>
                      </button>
                    </div>
                  )}

                </div>
              );
            })}
          </div>
        )}

        {/* COUNTER MODAL */}
        {activeOffer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-100 relative">
              <button
                onClick={() => setActiveOffer(null)}
                className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-lg font-bold text-slate-900 mb-3">
                Revise Offer for {activeOffer.crop?.name}
              </h3>

              <form onSubmit={handleCounterSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                    Your Counter Price (₹ / {activeOffer.unit}) *
                  </label>
                  <input
                    type="number"
                    required
                    step={0.5}
                    value={counterPrice}
                    onChange={(e) => setCounterPrice(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                    Note for Farmer
                  </label>
                  <textarea
                    rows={2}
                    value={counterNote}
                    onChange={(e) => setCounterNote(e.target.value)}
                    placeholder="e.g. Revised counter bid with immediate payment upon unloading."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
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
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl transition-all shadow-sm text-xs disabled:opacity-50"
                  >
                    {submittingCounter ? 'Sending...' : 'Send Counter Bid'}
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

export default MyBidsPage;
