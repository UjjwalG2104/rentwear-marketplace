import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Heart } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const WishlistButton = ({ clothingId, className = '', iconClassName = 'w-4 h-4' }) => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: wishlistData = { wishlistItems: [] } } = useQuery(
    'wishlist-ids',
    async () => {
      if (!isAuthenticated) return { wishlistItems: [] };
      const response = await axios.get('/api/wishlist?limit=1000');
      return response.data;
    },
    {
      enabled: isAuthenticated,
      staleTime: 5 * 60 * 1000,
    }
  );

  const wishlistItems = isAuthenticated ? (wishlistData?.wishlistItems || []) : [];

  const isWishlisted = Boolean(
    isAuthenticated &&
      clothingId &&
      wishlistItems.some((item) => {
        const itemClothingId = item.clothing?._id
          ? item.clothing._id.toString()
          : item.clothing?.toString();
        return itemClothingId === clothingId.toString();
      })
  );

  const mutation = useMutation(
    async (wasWishlisted) => {
      if (wasWishlisted) {
        return await axios.delete(`/api/wishlist/${clothingId}`);
      } else {
        return await axios.post('/api/wishlist', { clothingId });
      }
    },
    {
      onMutate: async (wasWishlisted) => {
        await queryClient.cancelQueries('wishlist-ids');
        const previousData = queryClient.getQueryData('wishlist-ids');

        queryClient.setQueryData('wishlist-ids', (old) => {
          const prevItems = old?.wishlistItems || [];
          if (wasWishlisted) {
            return {
              ...old,
              wishlistItems: prevItems.filter((item) => {
                const itemClothingId = item.clothing?._id
                  ? item.clothing._id.toString()
                  : item.clothing?.toString();
                return itemClothingId !== clothingId.toString();
              }),
            };
          } else {
            return {
              ...old,
              wishlistItems: [
                ...prevItems,
                {
                  _id: `temp-${Date.now()}`,
                  clothing: { _id: clothingId },
                },
              ],
            };
          }
        });

        return { previousData, wasWishlisted };
      },
      onError: (err, wasWishlisted, context) => {
        if (context?.previousData) {
          queryClient.setQueryData('wishlist-ids', context.previousData);
        }
        const message = err.response?.data?.message || 'Failed to update wishlist';
        toast.error(message);
      },
      onSuccess: (data, wasWishlisted) => {
        toast.success(wasWishlisted ? 'Removed from wishlist' : 'Added to wishlist');
      },
      onSettled: () => {
        queryClient.invalidateQueries('wishlist-ids');
        queryClient.invalidateQueries('wishlist');
      },
    }
  );

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      toast.error('Please login to save items');
      navigate('/login');
      return;
    }

    if (!clothingId) return;

    mutation.mutate(isWishlisted);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={mutation.isLoading}
      aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
      className={className}
    >
      <Heart
        className={`${iconClassName} ${
          isWishlisted
            ? 'fill-red-500 text-red-500'
            : 'text-gray-600 hover:text-red-600'
        } transition-colors`}
      />
    </button>
  );
};

export default WishlistButton;

