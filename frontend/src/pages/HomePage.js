import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { userAPI } from '../services/api';
import './HomePage.css';

const HomePage = () => {
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentUser, setCurrentUser] = useState(null);

  // 检查本地存储的用户
  useEffect(() => {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
    }
  }, []);

  const handlePhoneSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await userAPI.createOrUpdateUser({ phone });
      const { user, isNew } = response.data;

      // 保存用户信息到本地
      localStorage.setItem('currentUser', JSON.stringify(user));
      setCurrentUser(user);

      if (isNew) {
        // 新用户，引导创建名片
        navigate('/create');
      } else {
        // 老用户，查看或编辑名片
        if (user.business_cards && user.business_cards.length > 0) {
          navigate(`/card/${user.business_cards[0].id}`);
        } else {
          navigate('/create');
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || '登录失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('currentUser');
    setCurrentUser(null);
  };

  return (
    <div className="home-page">
      <div className="hero-section">
        <h1 className="hero-title">社群名片系统</h1>
        <p className="hero-subtitle">连接您的商业网络，共享无限可能</p>
      </div>

      <div className="login-section">
        {currentUser ? (
          <div className="user-info">
            <div className="user-avatar">
              {currentUser.avatar_url ? (
                <img src={currentUser.avatar_url} alt={currentUser.nickname} />
              ) : (
                <span>{currentUser.nickname?.charAt(0) || '用'}</span>
              )}
            </div>
            <div className="user-details">
              <h3>{currentUser.nickname}</h3>
              <p>{currentUser.phone}</p>
              <span className={`level-badge level-${currentUser.community_level}`}>
                {['普通成员', '小组长', '主管', '总监', '管理员'][currentUser.community_level - 1] || '普通成员'}
              </span>
            </div>
            <div className="user-actions">
              <Link to="/create" className="btn btn-primary">
                编辑名片
              </Link>
              <button onClick={handleLogout} className="btn btn-secondary">
                切换账号
              </button>
            </div>
          </div>
        ) : (
          <div className="login-form-container">
            <h2>登录/注册</h2>
            <p className="login-hint">使用手机号快速登录</p>
            
            <form onSubmit={handlePhoneSubmit} className="login-form">
              <div className="form-group">
                <label className="form-label">手机号</label>
                <input
                  type="tel"
                  className="form-input"
                  placeholder="请输入手机号"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
              
              {error && <div className="error-message">{error}</div>}
              
              <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                {loading ? '登录中...' : '快速登录'}
              </button>
            </form>
          </div>
        )}
      </div>

      <div className="features-section">
        <h2>系统功能</h2>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">📇</div>
            <h3>电子名片</h3>
            <p>一键创建专业电子名片，支持多种模板风格</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🔗</div>
            <h3>分销追踪</h3>
            <p>分享名片即可追踪，实时掌握推广效果</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🔐</div>
            <h3>权限管理</h3>
            <p>灵活的权限体系，保护信息安全</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">📊</div>
            <h3>数据统计</h3>
            <p>详尽的访问数据，助您优化推广策略</p>
          </div>
        </div>
      </div>

      <div className="admin-entry">
        <Link to="/admin" className="admin-link">
          管理后台
        </Link>
      </div>
    </div>
  );
};

export default HomePage;
