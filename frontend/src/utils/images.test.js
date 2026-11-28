import axios from 'axios';
import { imageUrl } from './images';

jest.mock('axios', () => ({ defaults: { baseURL: '' } }));

test('uploaded photos use the API origin while external URLs stay unchanged', () => {
  axios.defaults.baseURL = 'https://api.example.test/';
  expect(imageUrl('/uploads/outfit.jpg')).toBe('https://api.example.test/uploads/outfit.jpg');
  expect(imageUrl('https://images.example.test/outfit.jpg')).toBe('https://images.example.test/outfit.jpg');
});

test('missing photos and legacy avatar paths resolve to bundled assets', () => {
  expect(imageUrl(undefined)).toBe('/placeholder-clothing.svg');
  expect(imageUrl('/default-avatar.jpg')).toBe('/default-avatar.svg');
});
