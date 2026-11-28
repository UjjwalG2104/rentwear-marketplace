import { imageUrl } from '../../utils/images';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  X, Plus, Tag, DollarSign, Package,
  Camera, Upload, Scissors
} from 'lucide-react';

const CATEGORIES = ['dress', 'suit', 'casual', 'formal', 'accessories', 'shoes', 'outerwear', 'sportswear'];
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'custom'];
const CONDITIONS = ['like-new', 'excellent', 'good', 'fair'];

const CreateListing = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [imageUrls, setImageUrls] = useState(['']);
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors }
  } = useForm({
    defaultValues: {
      dailyPrice: '',
      deposit: '',
      minDays: 1,
      maxDays: 30,
    }
  });

  const dailyPrice = watch('dailyPrice');

  const addImageUrl = (newUrl = '') => setImageUrls(prev => [...prev, newUrl]);
  const removeImageUrl = (idx) => setImageUrls(prev => prev.filter((_, i) => i !== idx));
  const updateImageUrl = (idx, val) => setImageUrls(prev => prev.map((url, i) => i === idx ? val : url));

  // Direct file upload handler
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (imageUrls.filter(url => url.trim()).length >= 5) {
      toast.error('Maximum 5 images allowed');
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB');
      return;
    }

    const formData = new FormData();
    formData.append('image', file);

    setIsUploading(true);
    try {
      const res = await axios.post('/api/clothing/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const uploadedUrl = res.data.url;
      // Add or replace first empty slot
      const firstEmptyIndex = imageUrls.findIndex(u => !u.trim());
      if (firstEmptyIndex !== -1) {
        updateImageUrl(firstEmptyIndex, uploadedUrl);
      } else if (imageUrls.length < 5) {
        addImageUrl(uploadedUrl);
      } else {
        toast.error('Maximum 5 images allowed');
      }

      toast.success('Photo uploaded successfully!');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to upload photo';
      toast.error(msg);
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const addTag = (e) => {
    e.preventDefault();
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags(prev => [...prev, tagInput.trim()]);
      setTagInput('');
    }
  };
  const removeTag = (tag) => setTags(prev => prev.filter(t => t !== tag));

  const onSubmit = async (data) => {
    if (Number(data.maxDays) < Number(data.minDays)) {
      toast.error('Maximum rental days must be at least minimum rental days');
      return;
    }
    if (!isAuthenticated) {
      toast.error('Please log in to create a listing');
      navigate('/login');
      return;
    }

    const validUrls = imageUrls.filter(url => url.trim() !== '');
    if (validUrls.length === 0) {
      toast.error('Please upload or provide at least one photo of your clothing');
      return;
    }

    setIsSubmitting(true);
    try {
      // Append measurements to description if provided
      let finalDescription = data.description || '';
      const measurements = [];
      if (data.bust) measurements.push(`Bust/Chest: ${data.bust}"`);
      if (data.waist) measurements.push(`Waist: ${data.waist}"`);
      if (data.hips) measurements.push(`Hips: ${data.hips}"`);
      if (data.length) measurements.push(`Length: ${data.length}"`);
      if (measurements.length > 0) {
        finalDescription += `\n\n📏 Exact Measurements:\n${measurements.join(' | ')}`;
      }

      const payload = {
        ...data,
        description: finalDescription,
        dailyPrice: parseFloat(data.dailyPrice),
        deposit: parseFloat(data.deposit),
        weeklyPrice: data.weeklyPrice ? parseFloat(data.weeklyPrice) : undefined,
        monthlyPrice: data.monthlyPrice ? parseFloat(data.monthlyPrice) : undefined,
        minDays: parseInt(data.minDays),
        maxDays: parseInt(data.maxDays),
        imageUrls: validUrls,
        tags,
        address: data.address || ''
      };

      await axios.post('/api/clothing', payload);
      toast.success('Your outfit has been listed successfully!');
      navigate('/my-listings');
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to create listing';
      const errs = error.response?.data?.errors;
      if (errs?.length) {
        errs.forEach(e => toast.error(e.msg));
      } else {
        toast.error(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">List Your Outfit</h1>
          <p className="text-gray-500 mt-1">Earn rental income from your designer & party wear wardrobe</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Info */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center space-x-2 mb-5">
              <Package className="w-5 h-5 text-primary-600" />
              <h2 className="text-lg font-semibold text-gray-900">Basic Information</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                <input
                  {...register('title', {
                    required: 'Title is required',
                    minLength: { value: 3, message: 'Title must be at least 3 characters' }
                  })}
                  type="text"
                  placeholder="e.g. Sabyasachi Floral Anarkali Kurta"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                <textarea
                  {...register('description', {
                    required: 'Description is required',
                    minLength: { value: 20, message: 'Description must be at least 20 characters' }
                  })}
                  rows={4}
                  placeholder="Describe the fabric, styling tips, occasions it suits (weddings, parties, cocktail night), and care instructions..."
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                  <select
                    {...register('category', { required: 'Category is required' })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500 capitalize"
                  >
                    <option value="">Select category</option>
                    {CATEGORIES.map(c => <option key={c} value={c} className="capitalize">{c}</option>)}
                  </select>
                  {errors.category && <p className="mt-1 text-sm text-red-600">{errors.category.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Size *</label>
                  <select
                    {...register('size', { required: 'Size is required' })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">Select size</option>
                    {SIZES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  {errors.size && <p className="mt-1 text-sm text-red-600">{errors.size.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Color *</label>
                  <input
                    {...register('color', { required: 'Color is required' })}
                    type="text"
                    placeholder="e.g. Royal Blue, Emerald Green"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  {errors.color && <p className="mt-1 text-sm text-red-600">{errors.color.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Brand / Designer</label>
                  <input
                    {...register('brand')}
                    type="text"
                    placeholder="e.g. Manyavar, Zara, Manish Malhotra"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Condition *</label>
                <div className="grid grid-cols-4 gap-3">
                  {CONDITIONS.map(cond => (
                    <label
                      key={cond}
                      className="relative flex flex-col items-center p-3 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-primary-400 transition-colors"
                    >
                      <input
                        {...register('condition', { required: 'Condition is required' })}
                        type="radio"
                        value={cond}
                        className="sr-only"
                      />
                      <span className="text-sm font-medium text-gray-700 capitalize">
                        {cond.replace('-', '\u00A0')}
                      </span>
                    </label>
                  ))}
                </div>
                {errors.condition && <p className="mt-1 text-sm text-red-600">{errors.condition.message}</p>}
              </div>
            </div>
          </div>

          {/* Size & Fit Measurements Guide */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center space-x-2 mb-2">
              <Scissors className="w-5 h-5 text-primary-600" />
              <h2 className="text-lg font-semibold text-gray-900">Garment Measurements <span className="text-xs font-normal text-gray-500">(Optional but highly recommended)</span></h2>
            </div>
            <p className="text-xs text-gray-500 mb-4">
              Providing exact measurements prevents fit-related disputes and boosts booking requests by 40%.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Chest / Bust (in)</label>
                <input
                  {...register('bust')}
                  type="number"
                  placeholder='e.g. 36"'
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Waist (in)</label>
                <input
                  {...register('waist')}
                  type="number"
                  placeholder='e.g. 30"'
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Hips (in)</label>
                <input
                  {...register('hips')}
                  type="number"
                  placeholder='e.g. 38"'
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Length (in)</label>
                <input
                  {...register('length')}
                  type="number"
                  placeholder='e.g. 48"'
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>
          </div>

          {/* Photos (Upload & URL) */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center space-x-2 mb-2">
              <Camera className="w-5 h-5 text-primary-600" />
              <h2 className="text-lg font-semibold text-gray-900">Photos *</h2>
            </div>
            <p className="text-sm text-gray-500 mb-4">Upload pictures from your device or paste web image links</p>

            {/* Direct Upload Box */}
            <div className="border-2 border-dashed border-primary-200 hover:border-primary-400 bg-primary-50/30 rounded-xl p-5 text-center mb-5 transition-colors">
              <label className="cursor-pointer flex flex-col items-center justify-center">
                <input
                  type="file"
                  accept="image/png, image/jpeg, image/jpg, image/webp"
                  onChange={handleFileUpload}
                  disabled={isUploading}
                  className="sr-only"
                />
                <div className="w-12 h-12 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center mb-2">
                  {isUploading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-600" />
                  ) : (
                    <Upload className="w-6 h-6" />
                  )}
                </div>
                <span className="text-sm font-semibold text-primary-700">
                  {isUploading ? 'Uploading Image...' : 'Click to Upload Photo from Device'}
                </span>
                <span className="text-xs text-gray-400 mt-1">Supports PNG, JPG, JPEG, WEBP (Max 5MB)</span>
              </label>
            </div>

            {/* URL Inputs & Previews */}
            <div className="space-y-3">
              {imageUrls.map((url, idx) => (
                <div key={idx} className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => updateImageUrl(idx, e.target.value)}
                    placeholder={`Photo URL or Uploaded Link ${idx + 1}`}
                    className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  {url && (
                    <img
                      src={imageUrl(url)}
                      alt="preview"
                      className="w-12 h-12 object-cover rounded-lg border border-gray-200"
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  )}
                  {imageUrls.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeImageUrl(idx)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
              {imageUrls.length < 5 && (
                <button
                  type="button"
                  onClick={() => addImageUrl()}
                  className="flex items-center space-x-2 text-sm text-primary-600 hover:text-primary-700 font-medium pt-1"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add another image slot</span>
                </button>
              )}
            </div>
          </div>

          {/* Pricing */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center space-x-2 mb-5">
              <DollarSign className="w-5 h-5 text-primary-600" />
              <h2 className="text-lg font-semibold text-gray-900">Pricing & Rental Terms</h2>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Daily Price (₹) *</label>
                <input
                  {...register('dailyPrice', {
                    required: 'Daily price is required',
                    min: { value: 1, message: 'Must be at least ₹1' }
                  })}
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="250.00"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                {errors.dailyPrice && <p className="mt-1 text-sm text-red-600">{errors.dailyPrice.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Weekly Price (₹)</label>
                <input
                  {...register('weeklyPrice')}
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder={dailyPrice ? `Est. ${(parseFloat(dailyPrice) * 7 * 0.8).toFixed(2)}` : ''}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Security Deposit (₹) *</label>
                <input
                  {...register('deposit', {
                    required: 'Deposit is required',
                    min: { value: 0, message: 'Cannot be negative' }
                  })}
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="500.00"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                {errors.deposit && <p className="mt-1 text-sm text-red-600">{errors.deposit.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Price (₹)</label>
                <input
                  {...register('monthlyPrice')}
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder={dailyPrice ? `Est. ${(parseFloat(dailyPrice) * 30 * 0.6).toFixed(2)}` : ''}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Min Rental Days</label>
                <input
                  {...register('minDays', { min: { value: 1, message: 'Must be at least 1' } })}
                  type="number"
                  min="1"
                  defaultValue={1}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Max Rental Days</label>
                <input
                  {...register('maxDays', { min: { value: 1, message: 'Must be at least 1' } })}
                  type="number"
                  min="1"
                  defaultValue={30}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>
          </div>

          {/* Location & Tags */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Pickup Location / City</label>
              <input
                {...register('address')}
                type="text"
                placeholder="e.g. Bandra West, Mumbai"
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Occasion Tags</label>
              <div className="flex space-x-2 mb-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder="e.g. wedding, reception, sangeet, cocktail"
                  className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  onKeyDown={(e) => { if (e.key === 'Enter') addTag(e); }}
                />
                <button
                  type="button"
                  onClick={addTag}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors"
                >
                  Add Tag
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {tags.map(t => (
                  <span key={t} className="inline-flex items-center space-x-1 bg-primary-50 text-primary-700 px-3 py-1 rounded-full text-sm">
                    <Tag className="w-3 h-3" />
                    <span>{t}</span>
                    <button type="button" onClick={() => removeTag(t)} className="text-primary-400 hover:text-primary-600">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end space-x-4 pt-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploading}
              className="px-8 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-semibold disabled:opacity-50 flex items-center space-x-2"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                  <span>Publishing Listing...</span>
                </>
              ) : (
                <span>Publish Listing</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateListing;
