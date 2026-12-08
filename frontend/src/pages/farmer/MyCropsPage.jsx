import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { cropsAPI } from '../../services/api';
import { 
  Sprout, 
  Plus, 
  Edit, 
  Trash2, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  MapPin, 
  Calendar,
  Tag,
  Scale
} from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';

const MyCropsPage = () => {
  const { user } = useAuth();
  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCropId, setEditingCropId] = useState(null);
  
  // Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Vegetables');
  const [variety, setVariety] = useState('Standard Hybrid');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('kg');
  const [expectedPricePerUnit, setExpectedPricePerUnit] = useState('');
  const [minAcceptablePrice, setMinAcceptablePrice] = useState('');
  const [qualityGrade, setQualityGrade] = useState('Grade A (Premium)');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [organicCertified, setOrganicCertified] = useState(false);
  const [status, setStatus] = useState('available');
  const [cropState, setCropState] = useState(user?.location?.state || 'Maharashtra');
  const [cropDistrict, setCropDistrict] = useState(user?.location?.district || 'Pune');
  const [cropVillage, setCropVillage] = useState(user?.location?.village || '');
  const districtOptions = {
    Maharashtra: ['Pune', 'Nashik', 'Mumbai', 'Nagpur', 'Aurangabad', 'Solapur', 'Kolhapur', 'Satara'],
    Karnataka: ['Bangalore Rural', 'Mysuru', 'Belagavi', 'Mandya', 'Davangere', 'Tumakuru'],
    Gujarat: ['Ahmedabad', 'Rajkot', 'Surat', 'Vadodara', 'Junagadh', 'Banaskantha'],
    Punjab: ['Amritsar', 'Ludhiana', 'Patiala', 'Bathinda', 'Jalandhar'],
    'Uttar Pradesh': ['Lucknow', 'Agra', 'Meerut', 'Kanpur Nagar', 'Varanasi', 'Gorakhpur'],
  };

  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchFarmerCrops = async () => {
    setLoading(true);
    try {
      const res = await cropsAPI.getFarmerCrops();
      if (res.data?.crops) {
        setCrops(res.data.crops);
      }
    } catch (err) {
      console.error('Failed to fetch farmer crops:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFarmerCrops();
  }, []);

  const openAddModal = () => {
    setEditingCropId(null);
    setName('');
    setCategory('Vegetables');
    setVariety('Standard Hybrid');
    setQuantity('');
    setUnit('kg');
    setExpectedPricePerUnit('');
    setMinAcceptablePrice('');
    setQualityGrade('Grade A (Premium)');
    setDescription('');
    setImageUrl('https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=600&q=80');
    setOrganicCertified(false);
    setStatus('available');
    setCropState(user?.location?.state || 'Maharashtra');
    setCropDistrict(user?.location?.district || 'Pune');
    setCropVillage(user?.location?.village || '');
    setFormError('');
    setFormSuccess('');
    setIsModalOpen(true);
  };

  const openEditModal = (crop) => {
    setEditingCropId(crop._id);
    setName(crop.name);
    setCategory(crop.category);
    setVariety(crop.variety || '');
    setQuantity(crop.quantity);
    setUnit(crop.unit);
    setExpectedPricePerUnit(crop.expectedPricePerUnit);
    setMinAcceptablePrice(crop.minAcceptablePrice || '');
    setQualityGrade(crop.qualityGrade);
    setDescription(crop.description || '');
    setImageUrl(crop.imageUrl || '');
    setOrganicCertified(crop.organicCertified || false);
    setStatus(crop.status);
    setCropState(crop.location?.state || user?.location?.state || 'Maharashtra');
    setCropDistrict(crop.location?.district || user?.location?.district || 'Pune');
    setCropVillage(crop.location?.village || user?.location?.village || '');
    setFormError('');
    setFormSuccess('');
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    setFormSuccess('');

    try {
      const cropData = {
        name,
        category,
        variety,
        quantity: Number(quantity),
        unit,
        expectedPricePerUnit: Number(expectedPricePerUnit),
        minAcceptablePrice: minAcceptablePrice ? Number(minAcceptablePrice) : Number(expectedPricePerUnit) * 0.85,
        qualityGrade,
        description,
        imageUrl: imageUrl || 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=600&q=80',
        organicCertified,
        status,
        location: { village: cropVillage, district: cropDistrict, state: cropState },
      };

      if (editingCropId) {
        await cropsAPI.updateCrop(editingCropId, cropData);
        setFormSuccess('Crop listing updated successfully!');
      } else {
        await cropsAPI.createCrop(cropData);
        setFormSuccess('New crop listing added to marketplace!');
      }

      fetchFarmerCrops();
      setTimeout(() => {
        setIsModalOpen(false);
      }, 1500);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save crop listing.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this crop listing?')) return;
    try {
      await cropsAPI.deleteCrop(id);
      fetchFarmerCrops();
    } catch (err) {
      alert('Failed to delete crop: ' + (err.response?.data?.message || err.message));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full mb-1.5">
              <Sprout className="w-3.5 h-3.5 text-emerald-600" />
              <span>Crop Inventory Management</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              My Harvested Crop Listings
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Add, update, or remove produce listings visible to wholesale mandi buyers.
            </p>
          </div>

          <button
            onClick={openAddModal}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-all shadow-sm shadow-emerald-600/20 flex items-center gap-2 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>List New Crop</span>
          </button>
        </div>

        {/* Crops Table/Grid */}
        {loading ? (
          <LoadingSpinner message="Loading your crop inventory..." size="large" />
        ) : crops.length === 0 ? (
          <EmptyState
            icon={Sprout}
            title="No crop listings found"
            description="You haven't added any produce yet. Click below to add your first crop listing!"
            actionText="List New Crop"
            onAction={openAddModal}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {crops.map((crop) => (
              <div
                key={crop._id}
                className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 bg-slate-100 overflow-hidden">
                    <img
                      src={crop.imageUrl}
                      alt={crop.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-3 left-3 bg-white/95 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-sm">
                      {crop.qualityGrade}
                    </span>
                    <span className={`absolute bottom-3 right-3 text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                      crop.status === 'available' ? 'bg-emerald-600 text-white'
                      : crop.status === 'sold' ? 'bg-slate-800 text-white'
                      : 'bg-amber-600 text-white'
                    }`}>
                      {crop.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="p-5 space-y-3">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        {crop.category} • {crop.variety}
                      </span>
                      <h3 className="font-bold text-slate-900 text-lg line-clamp-1">
                        {crop.name}
                      </h3>
                      <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                        {crop.description || 'Quality harvest from Baramati.'}
                      </p>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-slate-400">Available:</span>
                        <p className="font-extrabold text-slate-800">{crop.quantity.toLocaleString()} {crop.unit}</p>
                      </div>
                      <div>
                        <span className="text-slate-400">Target Price:</span>
                        <p className="font-extrabold text-emerald-700">₹{crop.expectedPricePerUnit}/{crop.unit}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-5 pt-0 flex gap-2">
                  <button
                    onClick={() => openEditModal(crop)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => handleDelete(crop._id)}
                    className="bg-red-50 hover:bg-red-100 text-red-600 font-semibold px-3 py-2 rounded-xl text-xs flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ADD / EDIT MODAL */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 relative max-h-[90vh] overflow-y-auto">
              
              <button
                onClick={() => setIsModalOpen(false)}
                className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Sprout className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingCropId ? 'Edit Crop Listing' : 'List New Crop Produce'}
                </h3>
              </div>

              {formSuccess && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-xl text-xs flex items-center gap-2 mb-4">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{formSuccess}</span>
                </div>
              )}

              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3.5 rounded-xl text-xs flex items-center gap-2 mb-4">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
                
                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                    Crop Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Nashik Red Tomatoes"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="Vegetables">Vegetables</option>
                      <option value="Fruits">Fruits</option>
                      <option value="Grains">Grains</option>
                      <option value="Pulses">Pulses</option>
                      <option value="Spices">Spices</option>
                      <option value="Cash Crops">Cash Crops</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                      Variety / Hybrid
                    </label>
                    <input
                      type="text"
                      value={variety}
                      onChange={(e) => setVariety(e.target.value)}
                      placeholder="e.g. Abhinav Hybrid"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                      Quantity Available *
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      placeholder="1200"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                      Unit
                    </label>
                    <select
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
                    >
                      <option value="kg">kg (Kilograms)</option>
                      <option value="quintal">quintal (100 kg)</option>
                      <option value="ton">ton (1,000 kg)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                      Asking Price (₹ / {unit}) *
                    </label>
                    <input
                      type="number"
                      required
                      min={0.5}
                      step={0.5}
                      value={expectedPricePerUnit}
                      onChange={(e) => setExpectedPricePerUnit(e.target.value)}
                      placeholder="32"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                      Quality Grade
                    </label>
                    <select
                      value={qualityGrade}
                      onChange={(e) => setQualityGrade(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="Grade A (Premium)">Grade A (Premium)</option>
                      <option value="Grade B (Standard)">Grade B (Standard)</option>
                      <option value="Grade C (Fair)">Grade C (Fair)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                    Description & Packaging Condition
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Uniform size, handpicked yesterday, packed in 25kg crates."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">State</label>
                    <select
                      value={cropState}
                      onChange={(e) => {
                        setCropState(e.target.value);
                        setCropDistrict(districtOptions[e.target.value][0]);
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                    >
                      {Object.keys(districtOptions).map((item) => (
                        <option key={item} value={item}>{item}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">District</label>
                    <select
                      value={cropDistrict}
                      onChange={(e) => setCropDistrict(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                    >
                      {(districtOptions[cropState] || districtOptions.Maharashtra).map((item) => (
                        <option key={item} value={item}>{item}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">Village</label>
                    <input
                      type="text"
                      value={cropVillage}
                      onChange={(e) => setCropVillage(e.target.value)}
                      placeholder="Village"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                    Crop Image URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                    Upload Crop Image
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (file.size > 2 * 1024 * 1024) {
                        setFormError('Please choose an image smaller than 2 MB.');
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => setImageUrl(String(reader.result || ''));
                      reader.readAsDataURL(file);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                  />
                </div>

                {editingCropId && (
                  <div>
                    <label className="block text-slate-700 font-bold uppercase tracking-wider mb-1">
                      Listing Status
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                    >
                      <option value="available">Available</option>
                      <option value="under_negotiation">Under Negotiation</option>
                      <option value="sold">Sold</option>
                      <option value="unlisted">Unlisted / Hidden</option>
                    </select>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="organicCheck"
                    checked={organicCertified}
                    onChange={(e) => setOrganicCertified(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded"
                  />
                  <label htmlFor="organicCheck" className="text-slate-700 font-medium">
                    Certified Organic Produce (Pesticide-free)
                  </label>
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-300 font-semibold text-slate-700 hover:bg-slate-50 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl transition-all shadow-sm text-xs disabled:opacity-50"
                  >
                    {submitting ? 'Saving...' : (editingCropId ? 'Update Listing' : 'Publish Crop Listing')}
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

export default MyCropsPage;
