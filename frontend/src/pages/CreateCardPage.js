import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { userAPI, cardAPI } from '../services/api';
import BusinessCard from '../components/BusinessCard';
import './CreateCardPage.css';

const CreateCardPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [existingCard, setExistingCard] = useState(null);
  
  // 表单数据
  const [formData, setFormData] = useState({
    nickname: '',
    avatar_url: '',
    bio: '',
    wechat_id: '',
    community_level: 1,
    show_phone: false,
    show_wechat: false,
    card_name: '',
    template_id: 'default',
    card_style: 'default'
  });

  // 当前二维码数据
  const [qrData, setQrData] = useState('');

  // 加载用户信息
  useEffect(() => {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      const user = JSON.parse(savedUser);
      setCurrentUser(user);
      
      // 设置表单初始值
      setFormData(prev => ({
        ...prev,
        nickname: user.nickname || '',
        avatar_url: user.avatar_url || '',
        bio: user.bio || '',
        wechat_id: user.wechat_id || '',
        community_level: user.community_level || 1
      }));

      // 如果已有名片，获取名片信息
      if (user.business_cards && user.business_cards.length > 0) {
        const card = user.business_cards[0];
        setExistingCard(card);
        setFormData(prev => ({
          ...prev,
          card_name: card.card_name || '',
          show_phone: card.show_phone || false,
          show_wechat: card.show_wechat || false,
          template_id: card.template_id || 'default',
          card_style: card.card_style || 'default'
        }));
      }
    } else {
      navigate('/');
    }
  }, [navigate]);

  // 更新二维码数据
  useEffect(() => {
    if (currentUser?.id) {
      setQrData(JSON.stringify({
        card_id: existingCard?.id || 'new',
        user_id: currentUser.id,
        type: 'business_card',
        timestamp: Date.now()
      }));
    }
  }, [currentUser, existingCard]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      // 1. 更新用户信息
      const userResponse = await userAPI.createOrUpdateUser({
        phone: currentUser.phone,
        nickname: formData.nickname,
        avatar_url: formData.avatar_url,
        bio: formData.bio,
        wechat_id: formData.wechat_id,
        community_level: formData.community_level
      });

      const updatedUser = userResponse.data.user;

      // 2. 创建/更新名片
      const cardResponse = await cardAPI.createOrUpdateCard({
        user_id: updatedUser.id,
        card_name: formData.card_name || formData.nickname,
        show_phone: formData.show_phone,
        show_wechat: formData.show_wechat,
        template_id: formData.template_id,
        card_style: formData.card_style
      });

      const savedCard = cardResponse.data.card;

      // 3. 更新本地用户信息
      localStorage.setItem('currentUser', JSON.stringify(updatedUser));

      // 4. 跳转到名片页面
      navigate(`/card/${savedCard.id}`);
    } catch (err) {
      setError(err.response?.data?.error || '保存失败，请重试');
    } finally {
      setSaving(false);
    }
  };

  if (!currentUser) {
    return null;
  }

  return (
    <div className="create-card-page">
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate('/')}>
          ← 返回
        </button>
        <h1>创建名片</h1>
      </div>

      <div className="page-content">
        <div className="form-section">
          <form onSubmit={handleSubmit}>
            {/* 基础信息 */}
            <div className="form-card">
              <h2>基本信息</h2>
              
              <div className="form-group">
                <label className="form-label">昵称 *</label>
                <input
                  type="text"
                  name="nickname"
                  className="form-input"
                  placeholder="请输入您的昵称"
                  value={formData.nickname}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">头像URL</label>
                <input
                  type="url"
                  name="avatar_url"
                  className="form-input"
                  placeholder="请输入头像图片链接"
                  value={formData.avatar_url}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">个人简介</label>
                <textarea
                  name="bio"
                  className="form-input form-textarea"
                  placeholder="介绍一下自己吧..."
                  value={formData.bio}
                  onChange={handleInputChange}
                  rows="3"
                />
              </div>

              <div className="form-group">
                <label className="form-label">微信号</label>
                <input
                  type="text"
                  name="wechat_id"
                  className="form-input"
                  placeholder="请输入您的微信号"
                  value={formData.wechat_id}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            {/* 名片设置 */}
            <div className="form-card">
              <h2>名片设置</h2>

              <div className="form-group">
                <label className="form-label">显示名称</label>
                <input
                  type="text"
                  name="card_name"
                  className="form-input"
                  placeholder="名片上显示的名称"
                  value={formData.card_name}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">选择模板</label>
                <div className="template-selector">
                  {['default', 'modern', 'classic'].map(template => (
                    <div
                      key={template}
                      className={`template-option ${formData.card_style === template ? 'active' : ''}`}
                      onClick={() => setFormData(prev => ({ ...prev, card_style: template }))}
                    >
                      <div className={`template-preview template-${template}`}>
                        <span>{template === 'default' ? '简约' : template === 'modern' ? '现代' : '经典'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="form-group checkbox-group">
                <label>
                  <input
                    type="checkbox"
                    name="show_phone"
                    checked={formData.show_phone}
                    onChange={handleInputChange}
                  />
                  <span>扫码后显示手机号</span>
                </label>
              </div>

              <div className="form-group checkbox-group">
                <label>
                  <input
                    type="checkbox"
                    name="show_wechat"
                    checked={formData.show_wechat}
                    onChange={handleInputChange}
                  />
                  <span>扫码后显示微信号</span>
                </label>
              </div>
            </div>

            {error && <div className="error-message">{error}</div>}

            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>
                取消
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? '保存中...' : '保存名片'}
              </button>
            </div>
          </form>
        </div>

        {/* 预览区域 */}
        <div className="preview-section">
          <div className="preview-title">
            <h2>名片预览</h2>
          </div>
          <div className="preview-container">
            <BusinessCard
              user={{...currentUser, ...formData}}
              card={existingCard}
              qrCode={qrData}
              cardStyle={formData.card_style}
              showShareButton={false}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateCardPage;
