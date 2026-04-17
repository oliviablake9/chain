import React, { useState, useEffect, useContext } from 'react';
import { DataContext, NotificationContext, LEAD_STATUSES } from '../../App';
import { updateUser, deleteUser } from '../../../api';
import EditNameModal from '../Modals/EditNameModal';
import EditEmailModal from '../Modals/EditEmailModal';
import SetPasswordModal from '../Modals/SetPasswordModal';
import ViewPasswordModal from '../Modals/ViewPasswordModal';
import KycDetailsModal from '../Modals/KycDetailsModal';
import ClientAssignment from '../ClientAssignment/ClientAssignment';

const UserManagement = () => {
  const { users, setUsers, logAdminAction } = useContext(DataContext);
  const showNotification = useContext(NotificationContext);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [kycFilter, setKycFilter] = useState('all');
  const [leadStatusFilter, setLeadStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [currentView, setCurrentView] = useState('all'); // 'all', 'assigned', 'new'
  const usersPerPage = 10;

  const [isEditNameModalOpen, setIsEditNameModalOpen] = useState(false);
  const [isEditEmailModalOpen, setIsEditEmailModalOpen] = useState(false);
  const [isSetPasswordModalOpen, setIsSetPasswordModalOpen] = useState(false);
  const [isViewPasswordModalOpen, setIsViewPasswordModalOpen] = useState(false);
  const [isKycDetailsModalOpen, setIsKycDetailsModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  const filteredUsers = (users || []).filter(user => {
    // Ensure user object exists
    if (!user) return false;

    // Filter by view type
    let viewMatch = true;
    if (currentView === 'assigned') {
      viewMatch = user.officeId && user.teamId && user.agentId;
    } else if (currentView === 'new') {
      viewMatch = !user.officeId && !user.teamId && !user.agentId;
    }
    // 'all' view shows everything

    const searchMatch = searchQuery === '' ||
      (user.name && user.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (user.email && user.email.toLowerCase().includes(searchQuery.toLowerCase()));

    const statusMatch = statusFilter === 'all' || (user.status && user.status.toLowerCase() === statusFilter);
    const kycMatch = kycFilter === 'all' || (user.kycStatus && user.kycStatus.toLowerCase() === kycFilter.toLowerCase());
    const leadStatusMatch = leadStatusFilter === 'all' || (user.leadStatus && user.leadStatus.toLowerCase() === leadStatusFilter.toLowerCase());

    return viewMatch && searchMatch && statusMatch && kycMatch && leadStatusMatch;
  });

  const totalPages = Math.ceil(filteredUsers.length / usersPerPage);
  const startIndex = (currentPage - 1) * usersPerPage;
  const paginatedUsers = filteredUsers.slice(startIndex, startIndex + usersPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  const handleUserAction = (user, action) => {
    setSelectedUser(user);
    switch (action) {
      case 'edit-name':
        setIsEditNameModalOpen(true);
        break;
      case 'edit-email':
        setIsEditEmailModalOpen(true);
        break;
      case 'set-password':
        setIsSetPasswordModalOpen(true);
        break;
      case 'view-password':
        setIsViewPasswordModalOpen(true);
        break;
      case 'kyc-details':
        setIsKycDetailsModalOpen(true);
        break;
      case 'suspend':
        if (window.confirm(`Are you sure you want to suspend ${user.name}?`)) {
          const applySuspend = () => {
            setUsers(prevUsers => prevUsers.map(u =>
              u.id === user.id ? { ...u, status: 'suspended' } : u
            ));
            logAdminAction('Admin', 'Suspend Client', `Suspended client ${user.name}`);
            showNotification(`${user.name} has been suspended.`, 'success');
          };
          updateUser(user.id, { status: 'suspended' }).then(applySuspend).catch(applySuspend);
        }
        break;
      case 'activate':
        if (window.confirm(`Are you sure you want to activate ${user.name}?`)) {
          const applyActivate = () => {
            setUsers(prevUsers => prevUsers.map(u =>
              u.id === user.id ? { ...u, status: 'active' } : u
            ));
            logAdminAction('Admin', 'Activate Client', `Activated client ${user.name}`);
            showNotification(`${user.name} has been activated.`, 'success');
          };
          updateUser(user.id, { status: 'active' }).then(applyActivate).catch(applyActivate);
        }
        break;
      case 'delete':
        if (window.confirm(`Are you sure you want to delete ${user.name}? This action cannot be undone.`)) {
          const applyDelete = () => {
            setUsers(prevUsers => prevUsers.filter(u => u.id !== user.id));
            logAdminAction('Admin', 'Delete Client', `Deleted client ${user.name}`);
            showNotification(`${user.name} has been deleted.`, 'success');
          };
          deleteUser(user.id).then(applyDelete).catch(applyDelete);
        }
        break;
      case 'unassign':
        if (window.confirm(`Are you sure you want to unassign ${user.name} from their current office/team/agent?`)) {
          const applyUnassign = () => {
            setUsers(prevUsers => prevUsers.map(u =>
              u.id === user.id ? { ...u, officeId: undefined, teamId: undefined, agentId: undefined } : u
            ));
            logAdminAction('Admin', 'Unassign Client', `Unassigned client ${user.name}`);
            showNotification(`${user.name} has been unassigned.`, 'success');
          };
          updateUser(user.id, { officeId: null, teamId: null, agentId: null }).then(applyUnassign).catch(applyUnassign);
        }
        break;
      default:
        break;
    }
  };



  return (
    <div id="client-management-section" className="admin-section">
      <h2>👥 Client Management System</h2>
      
      {/* Tab Navigation */}
      <div className="tab-navigation" style={{ marginBottom: '20px', borderBottom: '1px solid #e1e5e9' }}>
        <button 
          className={`tab-button ${currentView === 'all' ? 'active' : ''}`}
          onClick={() => setCurrentView('all')}
          style={{
            padding: '10px 20px',
            border: 'none',
            background: currentView === 'all' ? '#007bff' : 'transparent',
            color: currentView === 'all' ? 'white' : '#666',
            borderBottom: currentView === 'all' ? '2px solid #007bff' : 'none',
            cursor: 'pointer',
            fontWeight: '500'
          }}
        >
          📋 All Clients ({(users || []).length})
        </button>
        <button 
          className={`tab-button ${currentView === 'assigned' ? 'active' : ''}`}
          onClick={() => setCurrentView('assigned')}
          style={{
            padding: '10px 20px',
            border: 'none',
            background: currentView === 'assigned' ? '#007bff' : 'transparent',
            color: currentView === 'assigned' ? 'white' : '#666',
            borderBottom: currentView === 'assigned' ? '2px solid #007bff' : 'none',
            cursor: 'pointer',
            fontWeight: '500'
          }}
        >
          👥 Assigned Clients ({(users || []).filter(u => u && u.officeId && u.teamId && u.agentId).length})
        </button>
        <button 
          className={`tab-button ${currentView === 'new' ? 'active' : ''}`}
          onClick={() => setCurrentView('new')}
          style={{
            padding: '10px 20px',
            border: 'none',
            background: currentView === 'new' ? '#007bff' : 'transparent',
            color: currentView === 'new' ? 'white' : '#666',
            borderBottom: currentView === 'new' ? '2px solid #007bff' : 'none',
            cursor: 'pointer',
            fontWeight: '500'
          }}
        >
          🆕 New Clients ({(users || []).filter(u => u && !u.officeId && !u.teamId && !u.agentId).length})
        </button>
        <button 
          className={`tab-button ${currentView === 'assignment' ? 'active' : ''}`}
          onClick={() => setCurrentView('assignment')}
          style={{
            padding: '10px 20px',
            border: 'none',
            background: currentView === 'assignment' ? '#007bff' : 'transparent',
            color: currentView === 'assignment' ? 'white' : '#666',
            borderBottom: currentView === 'assignment' ? '2px solid #007bff' : 'none',
            cursor: 'pointer',
            fontWeight: '500'
          }}
        >
          🎯 Assign Leads
        </button>
      </div>

      {currentView === 'assignment' ? (
        <ClientAssignment />
      ) : (
        <>
      <div className="search-container">
        <input
          type="search"
          id="user-search"
          className="search-input"
          placeholder="🔍 Search by name or email..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <select id="user-status-filter" className="search-dropdown" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="active">🟢 Active</option>
          <option value="suspended">⏸️ Suspended</option>
          <option value="blacklisted">🚫 Blacklisted</option>
        </select>
        <select id="user-kyc-filter" className="search-dropdown" value={kycFilter} onChange={(e) => setKycFilter(e.target.value)}>
          <option value="all">All KYC Status</option>
          <option value="verified">✅ Verified</option>
          <option value="pending">⏳ Pending</option>
          <option value="rejected">❌ Rejected</option>
          <option value="not submitted">📋 Not Submitted</option>
        </select>
        <select id="user-lead-status-filter" className="search-dropdown" value={leadStatusFilter} onChange={(e) => setLeadStatusFilter(e.target.value)}>
          <option value="all">All Lead Status</option>
          {LEAD_STATUSES.map(status => (
            <option key={status} value={status.toLowerCase()}>{status}</option>
          ))}
        </select>
      </div>
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Status</th>
              <th>KYC Status</th>
              <th>Lead Status</th>
              {currentView === 'assigned' && (
                <>
                  <th>Office</th>
                  <th>Team</th>
                  <th>Agent</th>
                </>
              )}
              <th>Last Login</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedUsers.length === 0 ? (
              <tr><td colSpan={currentView === 'assigned' ? '10' : '7'} style={{ textAlign: 'center', padding: '32px', color: '#a3adc0' }}>No clients found</td></tr>
            ) : (
              paginatedUsers.map((user) => (
                <tr key={user.id}>
                  <td><strong>{user.name || 'Unknown'}</strong></td>
                  <td>{user.email || 'Unknown'}</td>
                  <td>
                    <span className={`status-badge status-${user.status || 'unknown'}`}>
                      {(user.status === 'active' ? '🟢' : user.status === 'suspended' ? '⏸️' : '🚫')} {user.status || 'Unknown'}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge status-${user.kycStatus ? user.kycStatus.toLowerCase() : 'unknown'}`}>
                      {user.kycStatus === 'verified' ? '✅' : user.kycStatus === 'pending' ? '⏳' : '❌'} {user.kycStatus || 'Unknown'}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge status-${user.leadStatus ? user.leadStatus.toLowerCase().replace(' ', '-') : 'unknown'}`}>
                      {user.leadStatus || 'Unknown'}
                    </span>
                  </td>
                  {currentView === 'assigned' && (
                    <>
                      <td>{user.officeId ? `Office ${user.officeId.split('-')[1]}` : 'N/A'}</td>
                      <td>{user.teamId ? `Team ${user.teamId.split('-')[3]?.toUpperCase()}` : 'N/A'}</td>
                      <td>{user.agentId ? `Agent ${user.agentId.split('-')[5]}` : 'N/A'}</td>
                    </>
                  )}
                  <td style={{ fontSize: '0.85rem' }}>{user.lastLogin || 'Never'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      <button className="btn-small btn-info" onClick={() => handleUserAction(user, 'edit-name')} title="Edit Name">📝 Name</button>
                      <button className="btn-small btn-info" onClick={() => handleUserAction(user, 'edit-email')} title="Edit Email">✉️ Email</button>
                      <button className="btn-small btn-secondary" onClick={() => handleUserAction(user, 'set-password')} title="Set Password">🔐 Pwd</button>
                      <button className="btn-small btn-secondary" onClick={() => handleUserAction(user, 'view-password')} title="View Password">👁️ View</button>
                      <button className="btn-small btn-info" onClick={() => handleUserAction(user, 'kyc-details')} title="KYC Details">📋 KYC</button>
                      {user.status === 'active' ? (
                        <button className="btn-small btn-danger" onClick={() => handleUserAction(user, 'suspend')} title="Suspend">🚫 Block</button>
                      ) : (
                        <button className="btn-small btn-success" onClick={() => handleUserAction(user, 'activate')} title="Activate">✅ Active</button>
                      )}
                      {currentView === 'assigned' && (
                        <button className="btn-small btn-warning" onClick={() => handleUserAction(user, 'unassign')} title="Unassign from Office/Team/Agent">🔄 Unassign</button>
                      )}
                      <button className="btn-small btn-danger" onClick={() => handleUserAction(user, 'delete')} title="Delete">🗑️ Delete</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="pagination">
        <div style={{ color: '#a3adc0', fontSize: '0.85rem' }}>
          Showing {filteredUsers.length > 0 ? startIndex + 1 : 0} to {Math.min(startIndex + usersPerPage, filteredUsers.length)} of {filteredUsers.length} results
        </div>
        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
          <button
            className="btn-small"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            style={{ background: currentPage === 1 ? '#1b2a45' : 'linear-gradient(135deg, #1b2a45 0%, #131f35 100%)', opacity: currentPage === 1 ? 0.5 : 1 }}
          >
            ← Prev
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((i) => (
            <button
              key={i}
              className={`btn-small ${i === currentPage ? '' : ''}`}
              onClick={() => handlePageChange(i)}
              style={{ 
                background: i === currentPage ? '#f3ba2f' : '#1b2a45',
                color: i === currentPage ? '#0f1628' : '#c0c5ce',
                fontWeight: i === currentPage ? '700' : '600'
              }}
            >
              {i}
            </button>
          ))}
          <button
            className="btn-small"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            style={{ background: currentPage >= totalPages ? '#1b2a45' : 'linear-gradient(135deg, #1b2a45 0%, #131f35 100%)', opacity: currentPage >= totalPages ? 0.5 : 1 }}
          >
            Next →
          </button>
        </div>
      </div>
        </>
      )}

      {/* Modals */}
      {isEditNameModalOpen && selectedUser && (
        <EditNameModal
          isOpen={isEditNameModalOpen}
          onClose={() => setIsEditNameModalOpen(false)}
          user={selectedUser}
        />
      )}
      {isEditEmailModalOpen && selectedUser && (
        <EditEmailModal
          isOpen={isEditEmailModalOpen}
          onClose={() => setIsEditEmailModalOpen(false)}
          user={selectedUser}
        />
      )}
      {isSetPasswordModalOpen && selectedUser && (
        <SetPasswordModal
          isOpen={isSetPasswordModalOpen}
          onClose={() => setIsSetPasswordModalOpen(false)}
          user={selectedUser}
        />
      )}
      {isViewPasswordModalOpen && selectedUser && (
        <ViewPasswordModal
          isOpen={isViewPasswordModalOpen}
          onClose={() => setIsViewPasswordModalOpen(false)}
          user={selectedUser}
        />
      )}
      {isKycDetailsModalOpen && selectedUser && (
        <KycDetailsModal
          isOpen={isKycDetailsModalOpen}
          onClose={() => setIsKycDetailsModalOpen(false)}
          user={selectedUser}
        />
      )}
    </div>
  );
};

export default UserManagement;
