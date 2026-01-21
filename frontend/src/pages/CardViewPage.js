import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { cardAPI, distributionAPI } from '../services/api';
import BusinessCard from '../components/BusinessCard';
import './CardViewPage.css';

const CardViewPage = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const referrerId = searchParams.get('referrer');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cardData, setCardData] = useState(null);
  const [showFullInfo, setShowFullInfo] = useState(false);
  const [shareData, setShareData] = useState({ link: '', qrCode: '' });
  const [activeTab, setActiveTab] = useState('info');

  useEffect(() => {
    fetchCardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, referrerId]);

  const fetchCardData = async () => {
    try {
      setLoading(true);
      const response = await cardAPI.getCard(id, referrerId);
      setCardData(response.data);

      // 生成分享链接
      if (referrerId) {
        const shareResponse = await distributionAPI.generateShareLink(id, referrerId);
        setShareData({
          link: shareResponse.data.share_link,
          qrCode: shareResponse.data.qr_code
        });
      }

      // 记录访问
      await cardAPI.recordVisit(id, {
        referrer_id: referrerId,
        source: referrerId ? 'distribution' : 'direct'
      });
    } catch (err) {
      setError(err.response?.data?.error || '加载失败');
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    try {
      const currentUser = JSON.parse(localStorage.getItem('currentUser'));
      const referrer = currentUser?.id;
      
      const response = await distributionAPI.generateShareLink(id, referrer);
      setShareData({
        link: response.data.share_link,
        qrCode: response.data.qr_code
      });
      
      // 复制链接到剪贴板
      await navigator.clipboard.writeText(response.data.share_link);
      alert('分享链接已复制到剪贴板');
    } catch (err) {
      console.error('生成分享链接失败:', err);
    }
  };

  const handleSaveContact = () => {
    // 生成vCard格式
    const user = cardData?.card?.users;
    const vCard = `BEGIN:VCARD
VERSION:3.0
FN:${user?.nickname}
TEL:${user?.phone || ''}
EMAIL:${user?.wechat_id ? `wechat:${user.wechat_id}` : ''}
NOTE:${user?.bio || ''}
END:VCARD`;

    const blob = new Blob([vCard], { type: 'text/vcard' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${user?.nickname || 'contact'}.vcf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="card-view-page">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card-view-page">
        <div className="error-container">
          <p>{error}</p>
          <Link to="/" className="btn btn-primary">返回首页</Link>
        </div>
      </div>
    );
  }

  if (!cardData) {
    return null;
  }

  const { card } = cardData;
  const user = card?.users;

  return (
    <div className="card-view-page">
      <div className="view-header">
        <Link to="/" className="back-link">
          ← 返回首页
        </Link>
      </div>

      <div className="card-main">
        {/* 名片展示 */}
        <div className="card-display-section">
          <BusinessCard
            user={user}
            card={card}
            qrCode={cardData.qr_code}
            cardStyle={card?.card_style || 'default'}
            onShare={handleShare}
          />
        </div>

        {/* 完整信息展示 */}
        <div className="info-panel">
          <div className="tab-header">
            <button 
              className={`tab-btn ${activeTab === 'info' ? 'active' : ''}`}
              onClick={() => setActiveTab('info')}
            >
              详细信息
            </button>
            <button 
              className={`tab-btn ${activeTab === 'share' ? 'active' : ''}`}
              onClick={() => setActiveTab('share')}
            >
              分享赚佣金
            </button>
          </div>

          <div className="tab-content">
            {activeTab === 'info' && (
              <div className="info-tab">
                {!showFullInfo ? (
                  <div className="locked-info">
                    <div className="lock-icon">🔒</div>
                    <p>扫码或登录后查看完整信息</p>
                    <button 
                      className="btn btn-primary"
                      onClick={() => setShowFullInfo(true)}
                    >
                      立即解锁
                    </button>
                  </div>
                ) : (
                  <div className="full-info">
                    <div className="info-item">
                      <span className="info-label">手机号</span>
                      {card?.show_phone ? (
                        <a href={`tel:${user?.phone}`} className="info-value phone">
                          {user?.phone}
                        </a>
                      ) : (
                        <span className="info-value locked">已隐藏</span>
                      )}
                    </div>

                    {user?.wechat_id && (
                      <div className="info-item">
                        <span className="info-label">微信号</span>
                        {card?.show_wechat ? (
                          <span className="info-value">{user.wechat_id}</span>
                        ) : (
                          <span className="info-value locked">已隐藏</span>
                        )}
                      </div>
                    )}

                    <div className="info-item">
                      <span className="info-label">个人简介</span>
                      <p className="info-bio">{user?.bio || '这个人很懒，什么都没写~'}</p>
                    </div>

                    <div className="info-item">
                      <span className="info-label">社群等级</span>
                      <span className={`level-badge level-${user?.community_level}`}>
                        {['普通成员', '小组长', '主管', '总监', '管理员'][user?.community_level - 1] || '普通成员'}
                      </span>
                    </div>

                    <div className="info-item">
                      <span className="info-label">加入时间</span>
                      <span className="info-value">
                        {new Date(user?.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    <button className="btn btn-primary btn-block" onClick={handleSaveContact}>
                      保存到通讯录
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'share' && (
              <div className="share-tab">
                <div className="share-intro">
                  <h3>分享赚佣金</h3>
                  <p>分享此名片给好友，好友注册后您将获得佣金奖励</p>
                </div>

                <div className="share-actions">
                  <button className="btn btn-primary btn-block" onClick={handleShare}>
                    生成分享链接
                  </button>
                </div>

                {shareData.link && (
                  <div className="share-result">
                    <div className="share-link">
                      <input
                        type="text"
                        value={shareData.link}
                        readOnly
                        className="form-input"
                      />
                      <button 
                        className="copy-btn"
                        onClick={() => navigator.clipboard.writeText(shareData.link)}
                      >
                        复制
                      </button>
                    </div>

                    {shareData.qrCode && (
                      <div className="share-qr">
                        <img src={shareData.qrCode} alt="分享二维码" />
                        <p>扫码分享</p>
                      </div>
                    )}

                    <div className="share-stats">
                      <div className="stat-item">
                        <span className="stat-value">{user?.community_level || 0}</span>
                        <span className="stat-label">我的等级</span>
                      </div>
                      <div className="stat-item">
                        <span className="stat-value">10%</span>
                        <span className="stat-label">佣金比例</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CardViewPage;
