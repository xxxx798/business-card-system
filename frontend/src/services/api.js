import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

// 创建axios实例
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 用户相关API
export const userAPI = {
  // 创建/更新用户
  createOrUpdateUser: (userData) => api.post('/users', userData),
  
  // 获取用户信息
  getUser: (userId) => api.get(`/users/${userId}`),
  
  // 获取用户列表（根据权限）
  getUsers: (viewerId, level) => api.get('/users', { params: { viewer_id: viewerId, level } }),
};

// 名片相关API
export const cardAPI = {
  // 创建/更新名片
  createOrUpdateCard: (cardData) => api.post('/cards', cardData),
  
  // 获取名片详情
  getCard: (cardId, referrerId) => api.get(`/cards/${cardId}`, { params: { referrer_id: referrerId } }),
  
  // 记录访问
  recordVisit: (cardId, visitData) => api.post(`/cards/${cardId}/visit`, visitData),
  
  // 获取访问统计
  getCardStats: (cardId) => api.get(`/cards/${cardId}/stats`),
};

// 分销相关API
export const distributionAPI = {
  // 生成分销链接和二维码
  generateShareLink: (cardId, referrerId) => api.get(`/distribute/${cardId}`, { params: { referrer_id: referrerId } }),
  
  // 获取分销统计
  getDistributionStats: (userId) => api.get(`/distribution/stats/${userId}`),
};

export default api;
