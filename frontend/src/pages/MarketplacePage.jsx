import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { cropsAPI, offersAPI } from '../services/api';
import { 
  Search, 
  Filter, 
  MapPin, 
  ShoppingBag, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  ArrowUpDown,
  Tag,
  Scale,
  Eye
} from 'lucide-react';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

const MarketplacePage = () => {
  const { user, isAuthenticated, role } = useAuth();
  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [qualityGrade, setQualityGrade] = useState('All');
  const [sort, setSort] = useState('-createdAt');
  const [stateFilter, setStateFilter] = useState('All');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minQuantity, setMinQuantity] = useState('');
  
  // Make Offer Modal state
  const [detailsCrop, setDetailsCrop] = useState(null);
  const [selectedCrop, setSelectedCrop] = useState(null);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerQuantity, setOfferQuantity] = useState('');
  const [offerMessage, setOfferMessage] = useState('');
  const [submittingOffer, setSubmittingOffer] = useState(false);
  const [offerSuccess, setOfferSuccess] = useState('');
  const [offerError, setOfferError] = useState('');

  const categories = ['All', 'Vegetables', 'Fruits', 'Grains', 'Pulses', 'Spices'];
  const districtOptions = {
    Maharashtra: ['Pune', 'Nashik', 'Mumbai', 'Nagpur', 'Aurangabad', 'Solapur', 'Kolhapur', 'Satara'],
    Karnataka: ['Bangalore Rural', 'Mysuru', 'Belagavi', 'Mandya', 'Davangere', 'Tumakuru'],
    Gujarat: ['Ahmedabad', 'Rajkot', 'Surat', 'Vadodara', 'Junagadh', 'Banaskantha'],
    Punjab: ['Amritsar', 'Ludhiana', 'Patiala', 'Bathinda', 'Jalandhar'],
    'Uttar Pradesh': ['Lucknow', 'Agra', 'Meerut', 'Kanpur Nagar', 'Varanasi', 'Gorakhpur'],
  };

  const fetchCrops = async () => {
    setLoading(true);
    try {
      const params = {
        search: search || undefined,
        category: category !== 'All' ? category : undefined,
        qualityGrade: qualityGrade !== 'All' ? qualityGrade : undefined,
        state: stateFilter !== 'All' ? stateFilter : undefined,
        district: districtFilter !== 'All' ? districtFilter : undefined,
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined,
        minQuantity: minQuantity || undefined,
        sort,
      };
      const res = await cropsAPI.getCrops(params);
      if (res.data?.crops) {
        setCrops(res.data.crops);
      }
    } catch (err) {
      console.error('Failed to fetch crops:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCrops();
  }, [category, qualityGrade, stateFilter, districtFilter, minPrice, maxPrice, minQuantity, sort]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchCrops();
  };

  const openOfferModal = (crop) => {
    setSelectedCrop(crop);
    setOfferPrice(crop.expectedPricePerUnit);
    setOfferQuantity(crop.quantity);
    setOfferMessage('');
    setOfferSuccess('');
    setOfferError('');
  };

  const handleSendOffer = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      setOfferError('Please sign in as a Buyer to submit an offer.');
      return;
    }
    if (role !== 'buyer') {
      setOfferError('Only registered Buyers can place offers. You are currently logged in as a ' + role);
      return;
    }

    setSubmittingOffer(true);
    setOfferError('');
    try {
      const res = await offersAPI.createOffer({
        cropId: selectedCrop._id,
        offeredPrice: Number(offerPrice),
        offeredQuantity: Number(offerQuantity),
        message: offerMessage,
      });

      if (res.data.success) {
        setOfferSuccess(`Offer of ₹${offerPrice}/${selectedCrop.unit} submitted successfully to ${selectedCrop.farmer?.name || 'Farmer'}!`);
        setTimeout(() => {
          setSelectedCrop(null);
          setOfferSuccess('');
        }, 2200);
      }
    } catch (err) {
      setOfferError(err.response?.data?.message || 'Failed to submit offer.');
    } finally {
      setSubmittingOffer(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full mb-2">
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Direct Agricultural Marketplace</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Explore Fresh Crop Listings
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Browse direct farm harvest listings, compare expected prices, and submit direct buyer offers with AI negotiation support.
            </p>
          </div>

          <div className="text-sm text-slate-500 bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm">
            Showing <strong className="text-slate-900">{crops.length}</strong> active listings
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by crop name (e.g. Tomatoes, Onions, Basmati), variety, or district..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
              />
            </div>
            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-all shadow-sm"
            >
              Search
            </button>
          </form>

          {/* Filters Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            {/* Category pills */}
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all ${
                    category === cat
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Quality Grade & Sorting Dropdowns */}
            <div className="flex items-center gap-2">
              <select
                value={stateFilter}
                onChange={(e) => {
                  setStateFilter(e.target.value);
                  setDistrictFilter('All');
                }}
                className="bg-slate-50 border border-slate-200 text-xs font-semibold rounded-lg px-3 py-2 text-slate-700 focus:outline-none"
              >
                <option value="All">All States</option>
                {Object.keys(districtOptions).map((stateName) => (
                  <option key={stateName} value={stateName}>{stateName}</option>
                ))}
              </select>
              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-xs font-semibold rounded-lg px-3 py-2 text-slate-700 focus:outline-none"
              >
                <option value="All">All Districts</option>
                {(districtOptions[stateFilter] || []).map((districtName) => (
                  <option key={districtName} value={districtName}>{districtName}</option>
                ))}
              </select>
              <select
                value={qualityGrade}
                onChange={(e) => setQualityGrade(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-xs font-semibold rounded-lg px-3 py-2 text-slate-700 focus:outline-none"
              >
                <option value="All">All Grades</option>
                <option value="Grade A (Premium)">Grade A (Premium)</option>
                <option value="Grade B (Standard)">Grade B (Standard)</option>
                <option value="Grade C (Fair)">Grade C (Fair)</option>
              </select>

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-xs font-semibold rounded-lg px-3 py-2 text-slate-700 focus:outline-none"
              >
                <option value="-createdAt">Newest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="qty_desc">Quantity: High to Low</option>
              </select>
              <input
                type="number"
                min="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="Min ₹/unit"
                className="w-24 bg-slate-50 border border-slate-200 text-xs font-semibold rounded-lg px-2 py-2"
              />
              <input
                type="number"
                min="0"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Max ₹/unit"
                className="w-24 bg-slate-50 border border-slate-200 text-xs font-semibold rounded-lg px-2 py-2"
              />
              <input
                type="number"
                min="0"
                value={minQuantity}
                onChange={(e) => setMinQuantity(e.target.value)}
                placeholder="Min quantity"
                className="w-24 bg-slate-50 border border-slate-200 text-xs font-semibold rounded-lg px-2 py-2"
              />
            </div>
          </div>
        </div>

        {/* Crops Grid */}
        {loading ? (
          <LoadingSpinner message="Fetching live farm listings..." size="large" />
        ) : crops.length === 0 ? (
          <EmptyState
            title="No crops match your filters"
            description="Try clearing search filters or selecting 'All' categories."
            actionText="Reset Filters"
            onAction={() => {
              setSearch('');
              setCategory('All');
              setQualityGrade('All');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {crops.map((crop) => (
              <div
                key={crop._id}
                className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col group"
              >
                {/* Crop Image & Badges */}
                <div className="relative h-48 bg-slate-100 overflow-hidden">
                  <img
                    src={crop.imageUrl}
                    alt={crop.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-3 left-3 flex flex-col gap-1">
                    <span className="bg-white/95 backdrop-blur-md text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-sm">
                      {crop.qualityGrade}
                    </span>
                    {crop.organicCertified && (
                      <span className="bg-green-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                        Organic
                      </span>
                    )}
                  </div>
                  <span className="absolute bottom-3 right-3 bg-slate-900/80 backdrop-blur-md text-white text-xs font-medium px-2 py-0.5 rounded flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-emerald-400" />
                    {crop.location?.village ? `${crop.location.village}, ` : ''}{crop.location?.district}
                  </span>
                </div>

                {/* Content */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {crop.category} • {crop.variety}
                    </span>
                    <h3 className="font-bold text-slate-900 text-lg mt-1 line-clamp-1">
                      {crop.name}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                      {crop.description || 'No description provided.'}
                    </p>

                    <div className="mt-4 p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1">
                      <div className="flex justify-between text-slate-600">
                        <span>Farmer:</span>
                        <strong className="text-slate-800">{crop.farmer?.name || 'Farmer'}</strong>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Stock Available:</span>
                        <strong className="text-emerald-700">{crop.quantity.toLocaleString()} {crop.unit}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Price & Action */}
                  <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-slate-600 font-semibold">Target Price</p>
                      <p className="text-xl font-extrabold text-emerald-700">
                        ₹{crop.expectedPricePerUnit}
                        <span className="text-xs font-normal text-slate-500">/{crop.unit}</span>
                      </p>
                    </div>

                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailsCrop(crop)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View Details
                      </button>
                      <button
                        type="button"
                        onClick={() => openOfferModal(crop)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-sm shadow-emerald-600/20"
                      >
                        Make Offer
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {detailsCrop && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
            onClick={(event) => {
              if (event.target === event.currentTarget) setDetailsCrop(null);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="crop-details-title"
              className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-100 bg-white p-6 shadow-2xl sm:p-8"
            >
              <button
                type="button"
                aria-label="Close crop details"
                onClick={() => setDetailsCrop(null)}
                className="absolute right-5 top-5 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                {detailsCrop.category} · {detailsCrop.variety}
              </p>
              <h2 id="crop-details-title" className="mt-1 pr-8 text-2xl font-bold text-slate-900">
                {detailsCrop.name}
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {detailsCrop.description || 'The farmer has not added a description.'}
              </p>
              <dl className="mt-5 grid grid-cols-1 gap-3 rounded-2xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-slate-500">Farmer</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">{detailsCrop.farmer?.name || 'Farmer'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Location</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {[detailsCrop.location?.village, detailsCrop.location?.district, detailsCrop.location?.state].filter(Boolean).join(', ') || 'Not provided'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Quality grade</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">{detailsCrop.qualityGrade || 'Not specified'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Available quantity</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">{detailsCrop.quantity.toLocaleString()} {detailsCrop.unit}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Target price</dt>
                  <dd className="mt-0.5 font-semibold text-emerald-700">₹{detailsCrop.expectedPricePerUnit}/{detailsCrop.unit}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Organic certification</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">{detailsCrop.organicCertified ? 'Certified' : 'Not certified'}</dd>
                </div>
              </dl>
              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDetailsCrop(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
                {role === 'buyer' && (
                  <button
                    type="button"
                    onClick={() => {
                      const crop = detailsCrop;
                      setDetailsCrop(null);
                      openOfferModal(crop);
                    }}
                    className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
                  >
                    Make Offer
                  </button>
                )}
              </div>
            </section>
          </div>
        )}

        {/* MAKE OFFER MODAL */}
        {selectedCrop && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 relative max-h-[90vh] overflow-y-auto">
              
              <button
                onClick={() => setSelectedCrop(null)}
                className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Tag className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  Submit Offer for {selectedCrop.name}
                </h3>
              </div>

              {/* Crop Snapshot */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 mb-5 text-xs grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-500">Farmer:</span>
                  <p className="font-bold text-slate-800">{selectedCrop.farmer?.name}</p>
                </div>
                <div>
                  <span className="text-slate-500">Location:</span>
                  <p className="font-bold text-slate-800">{selectedCrop.location?.district}, {selectedCrop.location?.state}</p>
                </div>
                <div>
                  <span className="text-slate-500">Available Stock:</span>
                  <p className="font-bold text-emerald-700">{selectedCrop.quantity} {selectedCrop.unit}</p>
                </div>
                <div>
                  <span className="text-slate-500">Farmer Asking Price:</span>
                  <p className="font-bold text-emerald-700">₹{selectedCrop.expectedPricePerUnit}/{selectedCrop.unit}</p>
                </div>
              </div>

              {offerSuccess && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-xl text-xs flex items-center gap-2 mb-4">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{offerSuccess}</span>
                </div>
              )}

              {offerError && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3.5 rounded-xl text-xs flex items-center gap-2 mb-4">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{offerError}</span>
                </div>
              )}

              <form onSubmit={handleSendOffer} className="space-y-4 text-sm">
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Offered Price (₹ / {selectedCrop.unit})
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      step={0.5}
                      value={offerPrice}
                      onChange={(e) => setOfferPrice(e.target.value)}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Volume Needed ({selectedCrop.unit})
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={selectedCrop.quantity}
                      value={offerQuantity}
                      onChange={(e) => setOfferQuantity(e.target.value)}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {/* Instant Financial Preview */}
                <div className="bg-emerald-50/60 p-3.5 rounded-xl border border-emerald-200 text-xs space-y-1">
                  <div className="flex justify-between font-medium text-emerald-900">
                    <span>Total Deal Value:</span>
                    <strong className="text-sm">
                      ₹{((Number(offerPrice) || 0) * (Number(offerQuantity) || 0)).toLocaleString()}
                    </strong>
                  </div>
                  <p className="text-[11px] text-emerald-700">
                    SmartKrishi AI will analyze logistics deductions and provide the farmer with a fair profit breakdown.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Message / Payment Terms (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={offerMessage}
                    onChange={(e) => setOfferMessage(e.target.value)}
                    placeholder="e.g. Immediate mandi cash payment on inspection, will arrange pickup by Friday."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedCrop(null)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-300 font-semibold text-slate-700 hover:bg-slate-50 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingOffer}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl transition-all shadow-sm text-xs disabled:opacity-50"
                  >
                    {submittingOffer ? 'Submitting...' : 'Send Offer to Farmer'}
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

export default MarketplacePage;
