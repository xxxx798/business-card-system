import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import './BusinessCard.css';

/**
 * 名片模板组件
 * 展示：头像、昵称、二维码、社群等级
 */
const BusinessCard = ({ 
  user, 
  card, 
  qrCode, 
  onShare, 
  showShareButton = true,
  cardStyle = 'default' 
}) => {
  // 获取等级名称
  const getLevelName = (level) => {
    const levels = {
      1: '普通成员',
      2: '小组长',
      3: '主管',
      4: '总监',
      5: '管理员'
    };
    return levels[level] || '普通成员';
  };

  // 获取等级样式
  const getLevelClass = (level) => {
    return `level-badge level-${level}`;
  };

  // 根据不同模板渲染
  const renderCardTemplate = () => {
    switch(cardStyle) {
      case 'modern':
        return (
          <div className="card-template-modern">
            <div className="card-header-modern">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt={user.nickname} className="avatar-modern" />
              ) : (
                <div className="avatar-placeholder-modern">
                  {user?.nickname?.charAt(0) || '名'}
                </div>
              )}
            </div>
            <div className="card-body-modern">
              <h2 className="name-modern">{user?.nickickname || '未设置昵称'}</h2>
              <span className={getLevelClass(user?.community_level || 1)}>
                {getLevelName(user?.community_level || 1)}
              </span>
            </div>
            <div className="qr-section-modern">
              {qrCode && <QRCodeSVG value={qrCode} size={150} />}
              <p className="qr-tip">扫码查看完整信息</p>
            </div>
          </div>
        );
      
      case 'classic':
        return (
          <div className="card-template-classic">
            <div className="card-header-classic">
              <div className="avatar-classic">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt={user.nickname} />
                ) : (
                  <span>{user?.nickname?.charAt(0) || '名'}</span>
                )}
              </div>
              <div className="info-classic">
                <h3 className="name-classic">{user?.nickname || '未设置昵称'}</h3>
                <span className={getLevelClass(user?.community_level || 1)}>
                  {getLevelName(user?.community_level || 1)}
                </span>
              </div>
            </div>
            <div className="card-body-classic">
              <p className="bio-classic">{user?.bio || '这个人很懒，什么都没写~'}</p>
            </div>
            <div className="qr-section-classic">
              {qrCode && <QRCodeSVG value={qrCode} size={120} />}
            </div>
          </div>
        );
      
      default: // default 简约风格
        return (
          <div className="card-template-default">
            <div className="card-avatar-section">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt={user.nickname} className="card-avatar" />
              ) : (
                <div className="card-avatar-placeholder">
                  {user?.nickname?.charAt(0) || '名'}
                </div>
              )}
            </div>
            
            <div className="card-info-section">
              <h2 className="card-name">{user?.nickname || '未设置昵称'}</h2>
              <span className={getLevelClass(user?.community_level || 1)}>
                {getLevelName(user?.community_level || 1)}
              </span>
            </div>
            
            <div className="card-qr-section">
              {qrCode && <QRCodeSVG value={qrCode} size={140} />}
              <p className="card-qr-tip">扫码获取联系方式</p>
            </div>
            
            {showShareButton && onShare && (
              <div className="card-share-section">
                <button className="btn btn-primary" onClick={onShare}>
                  分享名片
                </button>
              </div>
            )}
          </div>
        );
    }
  };

  return (
    <div className={`business-card-container card-style-${cardStyle}`}>
      {renderCardTemplate()}
    </div>
  );
};

export default BusinessCard;
