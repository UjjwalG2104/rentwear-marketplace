import axios from 'axios';

export const imageUrl = (value) => {
  if (!value) return '/placeholder-clothing.svg';
  if (value === '/placeholder-clothing.jpg') return '/placeholder-clothing.svg';
  if (value === '/default-avatar.jpg') return '/default-avatar.svg';
  if (value.startsWith('/uploads/')) {
    return `${(axios.defaults.baseURL || '').replace(/\/$/, '')}${value}`;
  }
  return value;
};
