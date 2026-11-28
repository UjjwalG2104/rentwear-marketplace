import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '../contexts/AuthContext';
import { Edit2, X, Check, ShieldCheck, Star } from 'lucide-react';
import LoadingSpinner from '../components/UI/LoadingSpinner';

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      firstName: '',
      lastName: '',
      phone: '',
      address: {
        street: '',
        city: '',
        state: '',
        zipCode: '',
        country: '',
      },
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
        address: {
          street: user.address?.street || '',
          city: user.address?.city || '',
          state: user.address?.state || '',
          zipCode: user.address?.zipCode || '',
          country: user.address?.country || '',
        },
      });
    }
  }, [user, reset]);

  const handleCancel = () => {
    if (user) {
      reset({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
        address: {
          street: user.address?.street || '',
          city: user.address?.city || '',
          state: user.address?.state || '',
          zipCode: user.address?.zipCode || '',
          country: user.address?.country || '',
        },
      });
    }
    setIsEditing(false);
  };

  const onSubmit = async (data) => {
    setIsSaving(true);
    try {
      const result = await updateProfile({
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        address: data.address,
      });

      if (result.success) {
        setIsEditing(false);
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">My Profile</h1>
          <p className="text-gray-600">Manage your account settings and preferences</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-gray-200 mb-6 gap-4">
            <div className="flex items-center space-x-4">
              <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-2xl font-bold text-gray-600">
                  {user?.firstName?.[0]}{user?.lastName?.[0]}
                </span>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  {user?.firstName} {user?.lastName}
                </h2>
                <p className="text-gray-600">{user?.email}</p>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="inline-block badge badge-primary capitalize">
                    {user?.role || 'user'}
                  </span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <ShieldCheck className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                    Verified Member
                  </span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                    <Star className="w-3.5 h-3.5 mr-1 text-amber-500 fill-current" />
                    {user?.averageRating > 0 ? user.averageRating.toFixed(1) : '5.0'} Rating
                  </span>
                </div>
              </div>
            </div>

            <div>
              {!isEditing ? (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
                >
                  <Edit2 className="w-4 h-4 text-gray-500" />
                  <span>Edit Profile</span>
                </button>
              ) : (
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={isSaving}
                    className="inline-flex items-center space-x-1.5 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors disabled:opacity-50"
                  >
                    <X className="w-4 h-4" />
                    <span>Cancel</span>
                  </button>
                  <button
                    type="submit"
                    form="profile-form"
                    disabled={isSaving}
                    className="inline-flex items-center space-x-1.5 px-4 py-2 border border-transparent rounded-lg text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 transition-colors disabled:opacity-50"
                  >
                    {isSaving ? (
                      <>
                        <LoadingSpinner size="small" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Save Changes</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Personal Information</h3>
              <form id="profile-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">First Name</label>
                    <input
                      type="text"
                      disabled={!isEditing}
                      {...register('firstName', {
                        required: 'First name is required',
                        minLength: {
                          value: 2,
                          message: 'First name must be at least 2 characters',
                        },
                      })}
                      className={`mt-1 block w-full border rounded-lg px-3 py-2 text-sm ${
                        isEditing
                          ? 'border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white'
                          : 'border-gray-200 bg-gray-50 text-gray-600 cursor-not-allowed'
                      }`}
                    />
                    {errors.firstName && (
                      <p className="mt-1 text-xs text-red-600">{errors.firstName.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Last Name</label>
                    <input
                      type="text"
                      disabled={!isEditing}
                      {...register('lastName', {
                        required: 'Last name is required',
                        minLength: {
                          value: 2,
                          message: 'Last name must be at least 2 characters',
                        },
                      })}
                      className={`mt-1 block w-full border rounded-lg px-3 py-2 text-sm ${
                        isEditing
                          ? 'border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white'
                          : 'border-gray-200 bg-gray-50 text-gray-600 cursor-not-allowed'
                      }`}
                    />
                    {errors.lastName && (
                      <p className="mt-1 text-xs text-red-600">{errors.lastName.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Email Address (Read-Only)</label>
                    <input
                      type="email"
                      value={user?.email || ''}
                      disabled
                      className="mt-1 block w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                    />
                    <p className="mt-1 text-xs text-gray-400">Email cannot be changed</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Phone Number</label>
                    <input
                      type="tel"
                      disabled={!isEditing}
                      {...register('phone', {
                        required: 'Phone number is required',
                        pattern: {
                          value: /^\+?[\d\s-()]+$/,
                          message: 'Invalid phone number',
                        },
                      })}
                      className={`mt-1 block w-full border rounded-lg px-3 py-2 text-sm ${
                        isEditing
                          ? 'border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white'
                          : 'border-gray-200 bg-gray-50 text-gray-600 cursor-not-allowed'
                      }`}
                    />
                    {errors.phone && (
                      <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100">
                  <h4 className="text-md font-medium text-gray-900 mb-3">Address Details</h4>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Street Address</label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        placeholder="123 Fashion Blvd"
                        {...register('address.street')}
                        className={`mt-1 block w-full border rounded-lg px-3 py-2 text-sm ${
                          isEditing
                            ? 'border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white'
                            : 'border-gray-200 bg-gray-50 text-gray-600 cursor-not-allowed'
                        }`}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700">City</label>
                        <input
                          type="text"
                          disabled={!isEditing}
                          placeholder="City"
                          {...register('address.city')}
                          className={`mt-1 block w-full border rounded-lg px-3 py-2 text-sm ${
                            isEditing
                              ? 'border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white'
                              : 'border-gray-200 bg-gray-50 text-gray-600 cursor-not-allowed'
                          }`}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">State / Province</label>
                        <input
                          type="text"
                          disabled={!isEditing}
                          placeholder="State"
                          {...register('address.state')}
                          className={`mt-1 block w-full border rounded-lg px-3 py-2 text-sm ${
                            isEditing
                              ? 'border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white'
                              : 'border-gray-200 bg-gray-50 text-gray-600 cursor-not-allowed'
                          }`}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Zip / Postal Code</label>
                        <input
                          type="text"
                          disabled={!isEditing}
                          placeholder="Zip Code"
                          {...register('address.zipCode')}
                          className={`mt-1 block w-full border rounded-lg px-3 py-2 text-sm ${
                            isEditing
                              ? 'border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white'
                              : 'border-gray-200 bg-gray-50 text-gray-600 cursor-not-allowed'
                          }`}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">Country</label>
                        <input
                          type="text"
                          disabled={!isEditing}
                          placeholder="Country"
                          {...register('address.country')}
                          className={`mt-1 block w-full border rounded-lg px-3 py-2 text-sm ${
                            isEditing
                              ? 'border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white'
                              : 'border-gray-200 bg-gray-50 text-gray-600 cursor-not-allowed'
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </form>
            </div>

            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Account Statistics</h3>
              <div className="space-y-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Member Since</span>
                  <span className="font-medium text-gray-900">
                    {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Average Rating</span>
                  <span className="font-medium text-gray-900">
                    {user?.averageRating?.toFixed(1) || '0.0'} ⭐
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Total Reviews</span>
                  <span className="font-medium text-gray-900">{user?.totalReviews || 0}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Account Status</span>
                  <span className={`badge ${user?.isVerified ? 'badge-success' : 'badge-warning'}`}>
                    {user?.isVerified ? 'Verified' : 'Unverified'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
