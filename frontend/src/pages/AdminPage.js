import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { userAPI, distributionAPI } from '../services/api';
import './AdminPage.css';

const AdminPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('users');
  const [currentUser, setCurrentUser] = useState(null);
  const [distributionStats, setDistributionStats] = useState(null);
  const [filterLevel, setFilterLevel] = useState('all');

  useEffect(() => {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      const user = JSON.parse(savedUser);
      setCurrentUser(user);
      
      // 只有管理员(5级)才能访问后台
      if (user.community_level < 5) {
        alert('您没有权限访问管理后台');
        return;
      }

      loadData(user.id, user.community_level);
    } else {
      alert('请先登录');
    }
  }, []);

  const loadData = async (userId, level) => {
    try {
      setLoading(true);
      
      // 根据权限加载用户列表
      const usersResponse = await userAPI.getUsers(userId, level);
      setUsers(usersResponse.data.users || []);

      // 加载分销统计
      if (level >= 2) {
        const statsResponse = await distributionAPI.getDistributionStats(userId);
        setDistributionStats(statsResponse.data.stats);
      }
    } catch (error) {
      console.error('加载数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const getLevelName = (level) => {
    const levels = {
      1: '普通成员',
      2: '小组长',
      3: '主管',
      4: '总监',
      5: '管理员'
    };
    return levels[level] || '未知';
  };

  const getLevelClass = (level) => {
    return `level-badge level-${level}`;
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('zh-CN');
  };

  const filteredUsers = filterLevel === 'all' 
    ? users 
    : users.filter(u => u.community_level === parseInt(filterLevel));

  if (!currentUser || currentUser.community_level < 5) {
    return (
      <div className="admin-page">
        <div className="access-denied">
          <h2>访问被拒绝</h2>
          <p>您没有权限访问管理后台</p>
          <Link to="/" className="btn btn-primary">返回首页</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div className="header-left">
          <h1>管理后台</h1>
          <span className="admin-subtitle">社群名片系统管理中心</span>
        </div>
        <div className="header-right">
          <Link to="/" className="btn btn-secondary">返回首页</Link>
        </div>
      </div>

      <div className="admin-nav">
        <button 
          className={`nav-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          用户管理
        </button>
        <button 
          className={`nav-btn ${activeTab === 'stats' ? 'active' : ''}`}
          onClick={() => setActiveTab('stats')}
        >
          数据统计
        </button>
        <button 
          className={`nav-btn ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          系统设置
        </button>
      </div>

      <div className="admin-content">
        {loading ? (
          <div className="loading">加载中...</div>
        ) : (
          <>
            {activeTab === 'users' && (
              <div className="users-section">
                <div className="section-header">
                  <h2>用户列表</h2>
                  <div className="filter-group">
                    <select 
                      value={filterLevel} 
                      onChange={(e) => setFilterLevel(e.target.value)}
                      className="filter-select"
                    >
                      <option value="all">全部等级</option>
                      <option value="1">普通成员</option>
                      <option value="2">小组长</option>
                      <option value="3">主管</option>
                      <option value="4">总监</option>
                      <option value="5">管理员</option>
                    </select>
                    <span className="total-count">共 {filteredUsers.length} 人</span>
                  </div>
                </div>

                <div className="users-table-container">
                  <table className="users-table">
                    <thead>
                      <tr>
                        <th>用户ID</th>
                        <th>昵称</th>
                        <th>头像</th>
                        <th>社群等级</th>
                        <th>手机号</th>
                        <th>微信号</th>
                        <th>加入时间</th>
                        <th>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map(user => (
                        <tr key={user.id}>
                          <td className="user-id">{user.id.slice(0, 8)}...</td>
                          <td className="user-nickname">
                            {user.avatar_url ? (
                              <img src={user.avatar_url} alt="" className="user-avatar-small" />
                            ) : (
                              <span className="user-avatar-placeholder">
                                {user.nickname?.charAt(0) || '名'}
                              </span>
                            )}
                            {user.nickname}
                          </td>
                          <td>
                            <span className={getLevelClass(user.community_level)}>
                              {getLevelName(user.community_level)}
                            </span>
                          </td>
                          <td>{user.phone}</td>
                          <td>{user.wechat_id || '-'}</td>
                          <td>{formatDate(user.created_at)}</td>
                          <td>
                            <button className="action-btn view">查看</button>
                            <button className="action-btn edit">编辑</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredUsers.length === 0 && (
                  <div className="empty-state">
                    <p>暂无用户数据</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'stats' && (
              <div className="stats-section">
                <div className="stats-overview">
                  <div className="stat-card">
                    <div className="stat-icon">👥</div>
                    <div className="stat-info">
                      <span className="stat-number">{users.length}</span>
                      <span className="stat-label">总用户数</span>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon">📇</div>
                    <div className="stat-info">
                      <span className="stat-number">
                        {users.filter(u => u.community_level >= 2).length}
                      </span>
                      <span className="stat-label">分销商数</span>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon">🔗</div>
                    <div className="stat-info">
                      <span className="stat-number">
                        {distributionStats?.total_referrals || 0}
                      </span>
                      <span className="stat-label">分销次数</span>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon">💰</div>
                    <div className="stat-info">
                      <span className="stat-number">
                        {distributionStats?.pending_commission || 0}
                      </span>
                      <span className="stat-label">待结算佣金</span>
                    </div>
                  </div>
                </div>

                <div className="level-distribution">
                  <h3>等级分布</h3>
                  <div className="level-bars">
                    {[1, 2, 3, 4, 5].map(level => {
                      const count = users.filter(u => u.community_level === level).length;
                      const percentage = users.length > 0 ? (count / users.length * 100).toFixed(1) : 0;
                      return (
                        <div key={level} className="level-bar-item">
                          <div className="level-bar-label">
                            <span>{getLevelName(level)}</span>
                            <span>{count} 人 ({percentage}%)</span>
                          </div>
                          <div className="level-bar-track">
                            <div 
                              className="level-bar-fill"
                              style={{ width: `${percentage}%` }}
                            ></div>
                          </div>
                        </div>
                      );
})}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="settings-section">
                <div className="settings-card">
                  <h3>分销设置</h3>
                  <div className="setting-item">
                    <label>默认佣金比例</label>
                    <input type="number" defaultValue="10" className="setting-input" />
                    <span className="setting-unit">%</span>
                  </div>
                  <button className="btn btn-primary">保存设置</button>
                </div>

                <div className="settings-card">
                  <h3>权限设置</h3>
                  <div className="setting-item">
                    <label>等级1权限</label>
                    <div className="checkbox-group">
                      <label>
                        <input type="checkbox" defaultChecked /> 可见同层级
                      </label>
                    </div>
                  </div>
                  <div className="setting-item">
                    <label>等级2及以上权限</label>
                    <div className="checkbox-group">
                      <label>
                        <input type="checkbox" defaultChecked /> 可见所有层级
                      </label>
                    </div>
                  </div>
                  <button className="btn btn-primary">保存设置</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AdminPage;
