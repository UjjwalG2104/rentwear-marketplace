import { imageUrl } from '../../utils/images';
import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from 'react-query';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import DatePicker from 'react-datepicker';
import { format, parseISO } from 'date-fns';
import 'react-datepicker/dist/react-datepicker.css';
import { getRentalDays, calculatePrice } from '../../utils/rental';
import {
  Star, MapPin, User, Calendar, Package,
  ChevronLeft, ChevronRight, Truck, ShoppingBag,
  Shield, Clock, Tag, Check, AlertCircle,
  ShieldCheck, Droplets, ThumbsUp, MessageSquare
} from 'lucide-react';
import LoadingSpinner from '../../components/UI/LoadingSpinner';
import PaymentModal from '../../components/UI/PaymentModal';
import PaymentSuccess from '../../components/UI/PaymentSuccess';
import WishlistButton from '../../components/UI/WishlistButton';

const ClothingDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const [currentImage, setCurrentImage] = useState(0);
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [deliveryMethod, setDeliveryMethod] = useState('pickup');
  const [hasDamageProtection, setHasDamageProtection] = useState(false);
  const [hasDryCleaning, setHasDryCleaning] = useState(false);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [createdRental, setCreatedRental] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [paidMethod, setPaidMethod] = useState(null);
  const [rentalError, setRentalError] = useState('');

  // Fetch clothing item
  const { data: item, isLoading, error } = useQuery(
    ['clothing', id],
    async () => {
      const res = await axios.get(`/api/clothing/${id}`);
      return res.data;
    }
  );

  // Fetch booked dates for the calendar
  const {
    data: bookedDatesRaw,
    isLoading: datesLoading,
    isError: datesError
  } = useQuery(
    ['booked-dates', id],
    async () => {
      const res = await axios.get(`/api/rentals/booked-dates/${id}`);
      return res.data;
    },
    {
      enabled: !!id,
      onError: () => {
        toast.error('Could not load booked dates — you may still book any date');
      }
    }
  );

  // Fetch reviews for this clothing item
  const { data: reviewsData } = useQuery(
    ['clothing-reviews', id],
    async () => {
      const res = await axios.get(`/api/reviews/clothing/${id}`);
      return res.data;
    },
    { enabled: !!id }
  );

  const reviews = reviewsData?.reviews || [];

  // Convert booked date ranges to excludeDateIntervals for react-datepicker
  const bookedIntervals = useMemo(() => {
    if (!bookedDatesRaw || !Array.isArray(bookedDatesRaw)) return [];
    return bookedDatesRaw.map(d => ({
      start: new Date(parseISO(d.startDate.slice(0, 10)).setHours(0, 0, 0, 0)),
      end: new Date(parseISO(d.endDate.slice(0, 10)).setHours(23, 59, 59, 999))
    }));
  }, [bookedDatesRaw]);

  // Calculate rental days and price from selected dates + add-ons
  const days = getRentalDays(startDate, endDate);
  const baseRentalPrice = item
    ? calculatePrice({
        days,
        dailyPrice: item.dailyPrice,
        weeklyPrice: item.weeklyPrice,
        monthlyPrice: item.monthlyPrice
      })
    : 0;

  const protectionFee = hasDamageProtection ? 99 : 0;
  const dryCleaningFee = hasDryCleaning ? 149 : 0;
  const rentalPrice = baseRentalPrice + protectionFee + dryCleaningFee;

  // Validate selection whenever dates change
  useEffect(() => {
    if (!startDate || !endDate || !item) {
      setRentalError('');
      return;
    }

    // Check if the selected range overlaps any booked interval
    const overlaps = bookedIntervals.some(interval => {
      return startDate <= interval.end && endDate >= interval.start;
    });
    if (overlaps) {
      toast.error('Some dates in this range are already booked');
      setStartDate(null);
      setEndDate(null);
      setRentalError('');
      return;
    }

    // Enforce min/max rental days
    const selectedDays = getRentalDays(startDate, endDate);
    const minDays = item.rentalPeriod?.minDays || 1;
    const maxDays = item.rentalPeriod?.maxDays || 365;

    if (selectedDays < minDays) {
      setRentalError(`Minimum rental is ${minDays} day(s). You selected ${selectedDays}.`);
    } else if (selectedDays > maxDays) {
      setRentalError(`Maximum rental is ${maxDays} day(s). You selected ${selectedDays}.`);
    } else {
      setRentalError('');
    }
  }, [startDate, endDate, item, bookedIntervals]);

  const isValidSelection = startDate && endDate && !rentalError && days >= 1;

  const handleDateChange = (dates) => {
    const [start, end] = dates;
    setStartDate(start);
    setEndDate(end);
  };

  const handleRentRequest = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Please log in to rent this item');
      navigate('/login');
      return;
    }

    if (!isValidSelection) {
      toast.error('Please select valid rental dates');
      return;
    }

    // Open payment modal
    setShowPaymentModal(true);
  };

  const handlePaymentSuccess = async ({ paymentMethod }) => {
    setShowPaymentModal(false);
    setIsSubmitting(true);
    try {
      const sendStart = new Date(startDate);
      sendStart.setHours(0, 0, 0, 0);
      const sendEnd = new Date(endDate);
      sendEnd.setHours(23, 59, 59, 999);

      const response = await axios.post('/api/rentals', {
        clothing: id,
        startDate: format(sendStart, 'yyyy-MM-dd'),
        endDate: format(sendEnd, 'yyyy-MM-dd'),
        deliveryMethod,
        hasDamageProtection,
        hasDryCleaning,
        notes,
        paymentMethod,
      });
      setCreatedRental(response.data.rental);
      setPaidMethod(paymentMethod);
      setShowSuccess(true);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to submit rental request';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center space-y-4">
        <ShoppingBag className="w-16 h-16 text-gray-300" />
        <h2 className="text-2xl font-bold text-gray-900">Item not found</h2>
        <Link to="/clothing" className="text-primary-600 hover:underline">Browse all items</Link>
      </div>
    );
  }

  const isOwner = user && item.owner && user.id === item.owner._id;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="flex items-center space-x-2 text-sm text-gray-500 mb-6">
          <Link to="/clothing" className="hover:text-primary-600 flex items-center">
            <ChevronLeft className="w-4 h-4" />
            <span>Back to Browse</span>
          </Link>
          <span>/</span>
          <span className="text-gray-900 font-medium truncate">{item.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Images + Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Image Gallery */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="relative">
                <img
                  src={imageUrl(item.images[currentImage]?.url || `https://placehold.co/800x600?text=${encodeURIComponent(item.title)}`)}
                  alt={item.title}
                  className="w-full h-80 object-cover"
                  onError={(e) => { e.target.src = `https://placehold.co/800x600?text=${encodeURIComponent(item.title)}`; }}
                />
                {item.images.length > 1 && (
                  <>
                    <button
                      onClick={() => setCurrentImage(i => Math.max(0, i - 1))}
                      className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-white rounded-full shadow-md hover:bg-gray-50"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setCurrentImage(i => Math.min(item.images.length - 1, i + 1))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-white rounded-full shadow-md hover:bg-gray-50"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
                <div className="absolute top-3 left-3">
                  <span className="bg-primary-600 text-white px-3 py-1 rounded-full text-sm font-medium">
                    ₹{item.dailyPrice}/day
                  </span>
                </div>
              </div>
              {item.images.length > 1 && (
                <div className="flex space-x-2 p-4 overflow-x-auto">
                  {item.images.map((img, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentImage(i)}
                      className={`flex-shrink-0 rounded-lg overflow-hidden border-2 transition-colors ${
                        currentImage === i ? 'border-primary-500' : 'border-transparent'
                      }`}
                    >
                      <img src={imageUrl(img.url)} alt="" className="w-16 h-16 object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Details */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">{item.title}</h1>
                  <div className="flex items-center space-x-3 mt-2">
                    <div className="flex items-center space-x-1">
                      <Star className="w-4 h-4 text-yellow-400 fill-current" />
                      <span className="text-sm font-medium">{item.averageRating?.toFixed(1) || '0.0'}</span>
                      <span className="text-sm text-gray-500">({item.totalReviews || reviews.length} reviews)</span>
                    </div>
                    <span className="text-gray-300">|</span>
                    <span className="text-sm text-gray-500 capitalize">{item.category}</span>
                  </div>
                </div>
                <WishlistButton
                  clothingId={item._id || id}
                  className="p-2 border border-gray-200 rounded-full hover:bg-red-50 hover:border-red-200 transition-colors"
                  iconClassName="w-5 h-5"
                />
              </div>

              <p className="text-gray-600 leading-relaxed mb-6">{item.description}</p>

              {/* Specs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                {[
                  { label: 'Size', value: item.size },
                  { label: 'Color', value: item.color },
                  { label: 'Condition', value: item.condition },
                  { label: 'Brand', value: item.brand || 'N/A' },
                ].map(s => (
                  <div key={s.label} className="bg-gray-50 rounded-lg p-3">
                    <p className="text-xs text-gray-500 uppercase tracking-wide">{s.label}</p>
                    <p className="font-medium text-gray-900 capitalize mt-0.5">{s.value}</p>
                  </div>
                ))}
              </div>

              {/* Tags */}
              {item.tags?.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-6">
                  {item.tags.map(t => (
                    <span key={t} className="inline-flex items-center space-x-1 bg-primary-50 text-primary-700 px-3 py-1 rounded-full text-sm">
                      <Tag className="w-3 h-3" />
                      <span>{t}</span>
                    </span>
                  ))}
                </div>
              )}

              {/* Pricing */}
              <div className="border border-gray-100 rounded-xl p-4">
                <h3 className="font-semibold text-gray-900 mb-3">Rental Pricing</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center p-3 bg-primary-50 rounded-lg">
                    <p className="text-xs text-gray-500 mb-1">Daily</p>
                    <p className="text-xl font-bold text-primary-700">₹{item.dailyPrice}</p>
                  </div>
                  {item.weeklyPrice && (
                    <div className="text-center p-3 bg-green-50 rounded-lg">
                      <p className="text-xs text-gray-500 mb-1">Weekly</p>
                      <p className="text-xl font-bold text-green-700">₹{item.weeklyPrice}</p>
                    </div>
                  )}
                  {item.monthlyPrice && (
                    <div className="text-center p-3 bg-purple-50 rounded-lg">
                      <p className="text-xs text-gray-500 mb-1">Monthly</p>
                      <p className="text-xl font-bold text-purple-700">₹{item.monthlyPrice}</p>
                    </div>
                  )}
                </div>
                <div className="mt-3 flex items-center space-x-2 text-sm text-gray-500">
                  <Shield className="w-4 h-4 text-green-500" />
                  <span>Security deposit: <strong className="text-gray-900">₹{item.deposit}</strong> (refundable upon safe return)</span>
                </div>
              </div>
            </div>

            {/* Owner Section */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h3 className="font-semibold text-gray-900 mb-4">About the Owner</h3>
              <div className="flex items-start space-x-4">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary-500 to-secondary-600 flex items-center justify-center text-white text-xl font-bold shadow-md flex-shrink-0">
                  {item.owner?.firstName?.[0]}{item.owner?.lastName?.[0]}
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-gray-900 text-lg">{item.owner?.firstName} {item.owner?.lastName}</p>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <Shield className="w-3 h-3 mr-1 text-emerald-600" />
                      Verified Host
                    </span>
                    {(item.owner?.averageRating >= 4.5 || item.averageRating >= 4.5) && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                        <Star className="w-3 h-3 mr-1 text-amber-500 fill-current" />
                        Top Rated
                      </span>
                    )}
                  </div>
                  <div className="flex items-center space-x-3 text-sm text-gray-500 mt-1.5">
                    <div className="flex items-center space-x-1">
                      <Star className="w-3.5 h-3.5 text-yellow-400 fill-current" />
                      <span className="font-medium text-gray-700">{item.owner?.averageRating?.toFixed(1) || '5.0'}</span>
                      <span>({item.owner?.totalReviews || reviews.length} reviews)</span>
                    </div>
                    {item.location?.address && (
                      <>
                        <span className="text-gray-300">•</span>
                        <div className="flex items-center space-x-1">
                          <MapPin className="w-3.5 h-3.5" />
                          <span>{item.location.address}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Customer Reviews Section */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
                <div className="flex items-center space-x-2">
                  <MessageSquare className="w-5 h-5 text-primary-600" />
                  <h3 className="text-lg font-bold text-gray-900">Customer Reviews</h3>
                </div>
                <div className="flex items-center space-x-1 bg-yellow-50 px-3 py-1 rounded-full border border-yellow-200">
                  <Star className="w-4 h-4 text-yellow-500 fill-yellow-400" />
                  <span className="font-bold text-sm text-yellow-800">{item.averageRating?.toFixed(1) || '0.0'}</span>
                  <span className="text-xs text-yellow-600">({reviews.length})</span>
                </div>
              </div>

              {reviews.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <Star className="w-10 h-10 mx-auto text-gray-200 mb-2" />
                  <p className="text-sm font-medium text-gray-600">No reviews yet for this outfit</p>
                  <p className="text-xs text-gray-400 mt-1">Be the first to rent and review this piece!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div key={rev._id} className="p-4 rounded-xl bg-gray-50 border border-gray-100 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 font-bold text-xs flex items-center justify-center">
                            {rev.reviewer?.firstName?.[0]}{rev.reviewer?.lastName?.[0]}
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-gray-900">{rev.reviewer?.firstName} {rev.reviewer?.lastName}</p>
                            <p className="text-[10px] text-gray-400">{new Date(rev.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-3.5 h-3.5 ${
                                rev.rating >= star ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <p className="text-xs text-gray-700 leading-relaxed italic">
                        "{rev.comment}"
                      </p>

                      {rev.wouldRentAgain && (
                        <div className="flex items-center space-x-1 text-[11px] text-emerald-700 font-medium">
                          <ThumbsUp className="w-3 h-3" />
                          <span>Renter would happily rent this again</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Rent Request Panel */}
          <div className="lg:col-span-1">
            <div className="sticky top-24">
              {isOwner ? (
                <div className="bg-white rounded-xl shadow-sm p-6 border-2 border-primary-100">
                  <h3 className="font-semibold text-gray-900 mb-4">This is your listing</h3>
                  <div className="space-y-3">
                    <Link
                      to="/my-listings"
                      className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
                    >
                      <Package className="w-4 h-4" />
                      <span>Manage Listings</span>
                    </Link>
                    <Link
                      to="/rental-requests"
                      className="w-full flex items-center justify-center space-x-2 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>View Requests</span>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                  <div className="bg-gradient-to-r from-primary-600 to-secondary-600 p-5">
                    <p className="text-white text-sm font-medium opacity-90">Starting from</p>
                    <p className="text-white text-3xl font-bold">₹{item.dailyPrice}<span className="text-lg font-normal opacity-75">/day</span></p>
                  </div>

                  <form onSubmit={handleRentRequest} className="p-5 space-y-4">
                    {/* Date Range Picker */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center space-x-1">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span>Select Dates</span>
                      </label>
                      <p className="text-xs text-gray-500 mb-2">
                        Rental period: {item.rentalPeriod?.minDays || 1}–{item.rentalPeriod?.maxDays || 30} days
                      </p>

                      <div className="rentwear-datepicker-wrapper relative">
                        {datesLoading && (
                          <div className="absolute top-2 right-2 z-10">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-500" />
                          </div>
                        )}
                        {datesError && (
                          <p className="text-xs text-amber-600 mb-1 flex items-center space-x-1">
                            <AlertCircle className="w-3 h-3" />
                            <span>Booked dates unavailable — proceed with caution</span>
                          </p>
                        )}
                        <DatePicker
                          selectsRange
                          startDate={startDate}
                          endDate={endDate}
                          onChange={handleDateChange}
                          minDate={new Date()}
                          excludeDateIntervals={bookedIntervals}
                          inline
                          monthsShown={1}
                          calendarClassName="rentwear-calendar"
                          dayClassName={() => 'rentwear-day'}
                        />
                      </div>

                      {/* Date selection feedback */}
                      {startDate && endDate && (
                        <p className="text-xs text-primary-600 mt-2 flex items-center space-x-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            {startDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – {endDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · {days} day{days !== 1 ? 's' : ''}
                          </span>
                        </p>
                      )}
                      {startDate && !endDate && (
                        <p className="text-xs text-gray-500 mt-2">Click the end date to complete your selection</p>
                      )}
                      {rentalError && (
                        <p className="text-xs text-red-600 mt-1.5 flex items-center space-x-1">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>{rentalError}</span>
                        </p>
                      )}
                    </div>

                    {/* Delivery Method */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Delivery Method</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setDeliveryMethod('pickup')}
                          className={`flex flex-col items-center p-3 border-2 rounded-lg transition-colors text-sm font-medium ${
                            deliveryMethod === 'pickup'
                              ? 'border-primary-500 bg-primary-50 text-primary-700'
                              : 'border-gray-200 text-gray-600 hover:border-gray-300'
                          }`}
                        >
                          <User className="w-5 h-5 mb-1" />
                          Pickup
                          {deliveryMethod === 'pickup' && <Check className="w-3.5 h-3.5 absolute top-1 right-1 text-primary-600" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeliveryMethod('delivery')}
                          className={`flex flex-col items-center p-3 border-2 rounded-lg transition-colors text-sm font-medium ${
                            deliveryMethod === 'delivery'
                              ? 'border-primary-500 bg-primary-50 text-primary-700'
                              : 'border-gray-200 text-gray-600 hover:border-gray-300'
                          }`}
                        >
                          <Truck className="w-5 h-5 mb-1" />
                          Delivery
                        </button>
                      </div>
                    </div>

                    {/* Protection & Cleaning Add-ons */}
                    <div className="space-y-2 pt-1 border-t border-gray-100">
                      <p className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Peace of Mind Add-ons</p>

                      <label className="flex items-start space-x-2.5 p-2.5 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors">
                        <input
                          type="checkbox"
                          checked={hasDamageProtection}
                          onChange={(e) => setHasDamageProtection(e.target.checked)}
                          className="mt-0.5 rounded text-primary-600 focus:ring-primary-500"
                        />
                        <div className="flex-1 text-xs">
                          <div className="flex justify-between font-medium text-gray-900">
                            <span className="flex items-center space-x-1">
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Damage Protection</span>
                            </span>
                            <span className="text-emerald-700">+₹99</span>
                          </div>
                          <p className="text-gray-500 mt-0.5">Covers minor spills, loose threads & zipper jams</p>
                        </div>
                      </label>

                      <label className="flex items-start space-x-2.5 p-2.5 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors">
                        <input
                          type="checkbox"
                          checked={hasDryCleaning}
                          onChange={(e) => setHasDryCleaning(e.target.checked)}
                          className="mt-0.5 rounded text-primary-600 focus:ring-primary-500"
                        />
                        <div className="flex-1 text-xs">
                          <div className="flex justify-between font-medium text-gray-900">
                            <span className="flex items-center space-x-1">
                              <Droplets className="w-3.5 h-3.5 text-blue-600" />
                              <span>Professional Dry Cleaning</span>
                            </span>
                            <span className="text-blue-700">+₹149</span>
                          </div>
                          <p className="text-gray-500 mt-0.5">Wear it and return as-is. We handle the laundry</p>
                        </div>
                      </label>
                    </div>

                    {/* Notes */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Message to Owner <span className="text-gray-400 font-normal">(optional)</span></label>
                      <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={2}
                        placeholder="Any special requests or event details..."
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>

                    {/* Price Summary */}
                    {isValidSelection && (
                      <div className="bg-gray-50 rounded-lg p-4 space-y-2 border border-gray-200">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Rental ({days} day{days !== 1 ? 's' : ''})</span>
                          <span className="text-gray-900">₹{baseRentalPrice.toFixed(2)}</span>
                        </div>
                        {hasDamageProtection && (
                          <div className="flex justify-between text-xs text-emerald-700">
                            <span>Damage Protection</span>
                            <span>+₹99.00</span>
                          </div>
                        )}
                        {hasDryCleaning && (
                          <div className="flex justify-between text-xs text-blue-700">
                            <span>Dry Cleaning Service</span>
                            <span>+₹149.00</span>
                          </div>
                        )}
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Security deposit (refundable)</span>
                          <span className="text-gray-900">₹{item.deposit}</span>
                        </div>
                        <div className="border-t border-gray-200 pt-2 flex justify-between font-bold">
                          <span>Total Payable</span>
                          <span className="text-primary-700 text-base">₹{(rentalPrice + item.deposit).toFixed(2)}</span>
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      {item.isAvailable ? (
                        <button
                          type="submit"
                          disabled={isSubmitting || !isValidSelection}
                          className="w-full py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {isSubmitting ? (
                            <div className="flex items-center justify-center space-x-2">
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                              <span>Confirming…</span>
                            </div>
                          ) : (
                            <span className="flex items-center justify-center space-x-2">
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                              <span>Proceed to Pay</span>
                            </span>
                          )}
                        </button>
                      ) : (
                        <div className="w-full py-3 bg-gray-200 text-gray-500 rounded-lg text-center font-medium">
                          Currently Unavailable
                        </div>
                      )}
                      {!isAuthenticated && (
                        <p className="text-xs text-center text-gray-500">
                          <Link to="/login" className="text-primary-600 hover:underline font-medium">Log in</Link> to send a rental request
                        </p>
                      )}
                    </div>

                    <div className="flex items-start space-x-2 text-xs text-gray-500 bg-blue-50 rounded-lg p-3">
                      <Shield className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                      <span>Your deposit is fully refundable when you return the item in good condition.</span>
                    </div>
                  </form>
                </div>
              )}

              {/* Rental Period Info */}
              <div className="mt-4 bg-white rounded-xl shadow-sm p-5">
                <h4 className="font-medium text-gray-900 mb-3 text-sm">Rental Policy</h4>
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <span>Min: {item.rentalPeriod?.minDays || 1} day — Max: {item.rentalPeriod?.maxDays || 30} days</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Check className="w-4 h-4 text-green-500" />
                    <span>{item.isAvailable ? 'Available for rent' : 'Currently rented out'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        onSuccess={handlePaymentSuccess}
        item={item}
        totalPrice={rentalPrice}
        deposit={item?.deposit || 0}
        rentalDays={days}
      />

      {/* Payment Success Popup */}
      <PaymentSuccess
        isOpen={showSuccess}
        rental={createdRental}
        paymentMethod={paidMethod}
        item={item}
        totalPrice={rentalPrice}
        deposit={item?.deposit || 0}
        rentalDays={days}
        onClose={() => setShowSuccess(false)}
      />
    </div>
  );
};

export default ClothingDetail;
