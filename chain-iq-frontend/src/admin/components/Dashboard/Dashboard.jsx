import React, { useState, useEffect, useContext } from 'react';
import { DataContext } from '../../App';

const Dashboard = () => {
  const { users, transactionData, activityLog } = useContext(DataContext);

  const [totalUsers, setTotalUsers] = useState(0);
  const [activeSessions, setActiveSessions] = useState(0);
  const [totalTransactions, setTotalTransactions] = useState(0);
  const [pendingKyc, setPendingKyc] = useState(0);
  const [recentActivity, setRecentActivity] = useState([]);
  const [onlineClients, setOnlineClients] = useState([]);

  useEffect(() => {
    setTotalUsers(users.length);
    setTotalTransactions(transactionData.length);
    const onlineUsers = users.filter(u => u.isOnline).length;
    setActiveSessions(onlineUsers);
    const pendingKyc = users.filter(u => u.kycStatus === 'Pending').length;
    setPendingKyc(pendingKyc);
    setRecentActivity(activityLog.slice(0, 10));
    setOnlineClients(users.filter(u => u.isOnline));
  }, [users, transactionData, activityLog]);

  const getIcon = (type) => {
    switch (type) {
      case 'login': return 'fa-sign-in-alt';
      case 'failed-login': return 'fa-exclamation-triangle';
      case 'password-change': return 'fa-key';
      default: return '';
    }
  }

  return (
    <div id="analytics-section" className="admin-section">
      <h2>📊 Analytics Dashboard</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <div className="dashboard-card">
          <div className="text-sm text-text-secondary">Total Clients</div>
          <div className="text-3xl font-bold" id="analytics-total-users">{totalUsers}</div>
        </div>
        <div className="dashboard-card">
          <div className="text-sm text-text-secondary">Clients Online</div>
          <div className="text-3xl font-bold" id="analytics-active-sessions">{activeSessions}</div>
        </div>
        <div className="dashboard-card">
          <div className="text-sm text-text-secondary">Total Transactions</div>
          <div className="text-3xl font-bold" id="analytics-total-transactions">{totalTransactions}</div>
        </div>
        <div className="dashboard-card">
          <div className="text-sm text-text-secondary">Pending KYC</div>
          <div className="text-3xl font-bold" id="analytics-pending-kyc">{pendingKyc}</div>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 dashboard-card">
          <h3>📋 Recent Activity</h3>
          <div className="activity-feed" id="activity-feed-container">
            {recentActivity.map((item, index) => {
              const user = users.find(u => u.id === item.userId);
              return (
                <div className="activity-item" key={index}>
                  <div className={`activity-icon ${item.type}`}><i className={`fas ${getIcon(item.type)}`}></i></div>
                  <div className="activity-details">
                    <p className="activity-message"><b>{user ? user.name : 'Unknown'}</b> {item.details}</p>
                    <p className="activity-timestamp">{item.timestamp.toLocaleTimeString()}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="dashboard-card">
          <h3>👥 Online Clients</h3>
          <div className="activity-feed" id="online-clients-container">
            {onlineClients.map((user, index) => (
              <div className="activity-item" key={index}>
                <div className="activity-icon login" style={{ position: 'relative' }}>
                  <img src={`https://placehold.co/40x40/1e1e26/f0f0f5?text=${user.name.charAt(0)}`} className="rounded-full w-8 h-8" alt="" />
                  <div style={{ position: 'absolute', bottom: '-2px', right: '-2px', width: '12px', height: '12px', background: 'var(--accent-green)', borderRadius: '50%', border: '2px solid var(--card-color)' }}></div>
                </div>
                <div className="activity-details">
                  <p className="activity-message font-semibold">{user.name}</p>
                  <p className="activity-timestamp">{user.email}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
