import React, { useState, useEffect, useContext } from 'react';
import { DataContext, NotificationContext } from '../../App';

const AssignLeadsModal = ({ isOpen, onClose, selectedLeads = [], onAssignmentComplete }) => {
  const { users, setUsers, logAdminAction } = useContext(DataContext);
  const showNotification = useContext(NotificationContext);

  // Assignment target
  const [assignmentType, setAssignmentType] = useState('office'); // 'office', 'team', 'agent'
  const [selectedOffice, setSelectedOffice] = useState('');
  const [selectedTeam, setSelectedTeam] = useState('');
  const [selectedAgent, setSelectedAgent] = useState('');

  // Filtering options
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterDateRegistered, setFilterDateRegistered] = useState('');
  const [filterLastContacted, setFilterLastContacted] = useState('');
  const [filterCountry, setFilterCountry] = useState('all');
  const [filterLanguage, setFilterLanguage] = useState('all');
  const [filterFunnel, setFilterFunnel] = useState('all');
  const [filterAffiliate, setFilterAffiliate] = useState('all');

  // Selection
  const [selectedLeadIds, setSelectedLeadIds] = useState(selectedLeads.map(lead => lead.id));
  const [selectAll, setSelectAll] = useState(false);

  // Get available options
  const offices = [
    { id: 'office-1', name: 'Office 1' },
    { id: 'office-2', name: 'Office 2' },
    { id: 'office-3', name: 'Office 3' },
    { id: 'office-4', name: 'Office 4' }
  ];

  const teams = selectedOffice ? [
    { id: `${selectedOffice}-team-A`, name: 'Team A' },
    { id: `${selectedOffice}-team-B`, name: 'Team B' },
    { id: `${selectedOffice}-team-C`, name: 'Team C' },
    { id: `${selectedOffice}-team-D`, name: 'Team D' },
    { id: `${selectedOffice}-team-E`, name: 'Team E' }
  ] : [];

  const agents = selectedTeam ? Array.from({ length: 8 }, (_, i) => ({
    id: `${selectedTeam}-agent-${i + 1}`,
    name: `Agent ${i + 1}`
  })) : [];

  // Get unique values for filters
  const uniqueCountries = [...new Set(users.filter(u => u && u.country).map(u => u.country))];
  const uniqueLanguages = [...new Set(users.filter(u => u && u.language).map(u => u.language))];
  const uniqueFunnels = [...new Set(users.filter(u => u && u.funnel).map(u => u.funnel))];
  const uniqueAffiliates = [...new Set(users.filter(u => u && u.affiliate).map(u => u.affiliate))];

  // Filter leads based on criteria (only unassigned leads)
  const allUnassignedLeads = users.filter(user => {
    if (!user) return false;
    return !user.officeId && !user.teamId && !user.agentId;
  });

  const filteredLeads = allUnassignedLeads.filter(user => {
    const statusMatch = filterStatus === 'all' || user.leadStatus === filterStatus;
    const dateRegisteredMatch = !filterDateRegistered || user.registeredDate === filterDateRegistered;
    const lastContactedMatch = !filterLastContacted || user.lastContactedAt === filterLastContacted;
    const countryMatch = filterCountry === 'all' || user.country === filterCountry;
    const languageMatch = filterLanguage === 'all' || user.language === filterLanguage;
    const funnelMatch = filterFunnel === 'all' || user.funnel === filterFunnel;
    const affiliateMatch = filterAffiliate === 'all' || user.affiliate === filterAffiliate;

    return statusMatch && dateRegisteredMatch && lastContactedMatch && countryMatch && languageMatch && funnelMatch && affiliateMatch;
  });

  // Handle selection
  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedLeadIds([]);
    } else {
      setSelectedLeadIds(filteredLeads.map(lead => lead.id));
    }
    setSelectAll(!selectAll);
  };

  const handleSelectLead = (leadId) => {
    setSelectedLeadIds(prev =>
      prev.includes(leadId)
        ? prev.filter(id => id !== leadId)
        : [...prev, leadId]
    );
  };

  // Handle assignment
  const handleAssign = () => {
    if (selectedLeadIds.length === 0) {
      showNotification('Please select at least one lead to assign.', 'error');
      return;
    }

    let assignmentDetails = '';
    if (assignmentType === 'office' && selectedOffice) {
      assignmentDetails = `Office ${selectedOffice.split('-')[1]}`;
    } else if (assignmentType === 'team' && selectedTeam) {
      assignmentDetails = `Office ${selectedOffice.split('-')[1]}, Team ${selectedTeam.split('-')[3].toUpperCase()}`;
    } else if (assignmentType === 'agent' && selectedAgent) {
      assignmentDetails = `Office ${selectedOffice.split('-')[1]}, Team ${selectedTeam.split('-')[3].toUpperCase()}, Agent ${selectedAgent.split('-')[5]}`;
    } else {
      showNotification('Please select a valid assignment target.', 'error');
      return;
    }

    setUsers(prevUsers => prevUsers.map(user => {
      if (selectedLeadIds.includes(user.id)) {
        const updatedUser = { ...user };
        if (assignmentType === 'office') {
          updatedUser.officeId = selectedOffice;
        } else if (assignmentType === 'team') {
          updatedUser.officeId = selectedOffice;
          updatedUser.teamId = selectedTeam;
        } else if (assignmentType === 'agent') {
          updatedUser.officeId = selectedOffice;
          updatedUser.teamId = selectedTeam;
          updatedUser.agentId = selectedAgent;
        }
        return updatedUser;
      }
      return user;
    }));

    logAdminAction('Super Admin', 'Bulk Assign Leads', `Assigned ${selectedLeadIds.length} leads to ${assignmentDetails}`);
    showNotification(`Successfully assigned ${selectedLeadIds.length} leads to ${assignmentDetails}.`, 'success');

    onAssignmentComplete && onAssignmentComplete();
    onClose();
  };

  // Reset selections when assignment type changes
  useEffect(() => {
    setSelectedOffice('');
    setSelectedTeam('');
    setSelectedAgent('');
  }, [assignmentType]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content large-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>
            {selectedLeads.length === 1 ? '👤 Assign Single Lead' : '👥 Bulk Assign Leads'}
          </h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          {/* Assignment Target Section */}
          <div className="assignment-section">
            <h4>🎯 Assignment Target</h4>
            <div className="assignment-type-selector">
              <label>
                <input
                  type="radio"
                  value="office"
                  checked={assignmentType === 'office'}
                  onChange={(e) => setAssignmentType(e.target.value)}
                />
                Assign to Office
              </label>
              <label>
                <input
                  type="radio"
                  value="team"
                  checked={assignmentType === 'team'}
                  onChange={(e) => setAssignmentType(e.target.value)}
                />
                Assign to Team
              </label>
              <label>
                <input
                  type="radio"
                  value="agent"
                  checked={assignmentType === 'agent'}
                  onChange={(e) => setAssignmentType(e.target.value)}
                />
                Assign to Agent
              </label>
            </div>

            <div className="assignment-hierarchy">
              <select
                value={selectedOffice}
                onChange={(e) => {
                  setSelectedOffice(e.target.value);
                  setSelectedTeam('');
                  setSelectedAgent('');
                }}
                className="assignment-dropdown"
              >
                <option value="">Select Office</option>
                {offices.map(office => (
                  <option key={office.id} value={office.id}>{office.name}</option>
                ))}
              </select>

              {(assignmentType === 'team' || assignmentType === 'agent') && selectedOffice && (
                <select
                  value={selectedTeam}
                  onChange={(e) => {
                    setSelectedTeam(e.target.value);
                    setSelectedAgent('');
                  }}
                  className="assignment-dropdown"
                >
                  <option value="">Select Team</option>
                  {teams.map(team => (
                    <option key={team.id} value={team.id}>{team.name}</option>
                  ))}
                </select>
              )}

              {assignmentType === 'agent' && selectedTeam && (
                <select
                  value={selectedAgent}
                  onChange={(e) => setSelectedAgent(e.target.value)}
                  className="assignment-dropdown"
                >
                  <option value="">Select Agent</option>
                  {agents.map(agent => (
                    <option key={agent.id} value={agent.id}>{agent.name}</option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Filtering Section */}
          <div className="filtering-section">
            <h4>🔍 Filter Leads</h4>
            <div className="filter-grid">
              <div className="filter-item">
                <label>Status:</label>
                <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                  <option value="all">All Statuses</option>
                  <option value="New">New</option>
                  <option value="In Line">In Line</option>
                  <option value="Call Back">Call Back</option>
                  <option value="Deposit">Deposit</option>
                  <option value="Not Interested">Not Interested</option>
                </select>
              </div>

              <div className="filter-item">
                <label>Date Registered:</label>
                <input
                  type="date"
                  value={filterDateRegistered}
                  onChange={(e) => setFilterDateRegistered(e.target.value)}
                />
              </div>

              <div className="filter-item">
                <label>Last Contacted:</label>
                <input
                  type="date"
                  value={filterLastContacted}
                  onChange={(e) => setFilterLastContacted(e.target.value)}
                />
              </div>

              <div className="filter-item">
                <label>Country:</label>
                <select value={filterCountry} onChange={(e) => setFilterCountry(e.target.value)}>
                  <option value="all">All Countries</option>
                  {uniqueCountries.map(country => (
                    <option key={country} value={country}>{country}</option>
                  ))}
                </select>
              </div>

              <div className="filter-item">
                <label>Language:</label>
                <select value={filterLanguage} onChange={(e) => setFilterLanguage(e.target.value)}>
                  <option value="all">All Languages</option>
                  {uniqueLanguages.map(language => (
                    <option key={language} value={language}>{language}</option>
                  ))}
                </select>
              </div>

              <div className="filter-item">
                <label>Funnel:</label>
                <select value={filterFunnel} onChange={(e) => setFilterFunnel(e.target.value)}>
                  <option value="all">All Funnels</option>
                  {uniqueFunnels.map(funnel => (
                    <option key={funnel} value={funnel}>{funnel}</option>
                  ))}
                </select>
              </div>

              <div className="filter-item">
                <label>Affiliate:</label>
                <select value={filterAffiliate} onChange={(e) => setFilterAffiliate(e.target.value)}>
                  <option value="all">All Affiliates</option>
                  {uniqueAffiliates.map(affiliate => (
                    <option key={affiliate} value={affiliate}>{affiliate}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Leads Selection Section */}
          <div className="leads-selection-section">
            <h4>📋 Select Leads ({filteredLeads.length} available)</h4>
            <div className="selection-controls">
              <label>
                <input
                  type="checkbox"
                  checked={selectAll}
                  onChange={handleSelectAll}
                />
                Select All ({filteredLeads.length})
              </label>
              <span className="selection-count">
                {selectedLeadIds.length} selected
              </span>
            </div>

            <div className="leads-table-container">
              <table className="leads-table">
                <thead>
                  <tr>
                    <th>Select</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Country</th>
                    <th>Registered</th>
                    <th>Last Contacted</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLeads.map(lead => (
                    <tr key={lead.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedLeadIds.includes(lead.id)}
                          onChange={() => handleSelectLead(lead.id)}
                        />
                      </td>
                      <td>{lead.name}</td>
                      <td>{lead.email}</td>
                      <td>
                        <span className={`status-badge status-${lead.leadStatus?.toLowerCase().replace(' ', '-')}`}>
                          {lead.leadStatus}
                        </span>
                      </td>
                      <td>{lead.country}</td>
                      <td>{lead.registeredDate}</td>
                      <td>{lead.lastContactedAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button
            className="btn-primary"
            onClick={handleAssign}
            disabled={selectedLeadIds.length === 0}
          >
            Assign {selectedLeadIds.length} Lead{selectedLeadIds.length !== 1 ? 's' : ''}
          </button>
        </div>
      </div>

      <style jsx>{`
        .large-modal {
          max-width: 1200px;
          width: 95%;
          max-height: 90vh;
          overflow-y: auto;
        }

        .assignment-section, .filtering-section, .leads-selection-section {
          margin-bottom: 30px;
          padding: 20px;
          border: 1px solid #e1e5e9;
          border-radius: 8px;
          background: #f8f9fa;
        }

        .assignment-section h4, .filtering-section h4, .leads-selection-section h4 {
          margin: 0 0 15px 0;
          color: #333;
          font-size: 16px;
          font-weight: 600;
        }

        .assignment-type-selector {
          display: flex;
          gap: 20px;
          margin-bottom: 15px;
        }

        .assignment-type-selector label {
          display: flex;
          align-items: center;
          gap: 5px;
          cursor: pointer;
        }

        .assignment-hierarchy {
          display: flex;
          gap: 15px;
          flex-wrap: wrap;
        }

        .assignment-dropdown {
          padding: 8px 12px;
          border: 1px solid #ddd;
          border-radius: 4px;
          min-width: 150px;
        }

        .filter-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 15px;
        }

        .filter-item {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .filter-item label {
          font-weight: 500;
          font-size: 14px;
        }

        .filter-item select, .filter-item input {
          padding: 8px 12px;
          border: 1px solid #ddd;
          border-radius: 4px;
        }

        .selection-controls {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 15px;
          padding: 10px;
          background: #e9ecef;
          border-radius: 4px;
        }

        .selection-controls label {
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
        }

        .selection-count {
          font-weight: 600;
          color: #007bff;
        }

        .leads-table-container {
          max-height: 300px;
          overflow-y: auto;
          border: 1px solid #e1e5e9;
          border-radius: 4px;
        }

        .leads-table {
          width: 100%;
          border-collapse: collapse;
        }

        .leads-table th, .leads-table td {
          padding: 8px 12px;
          text-align: left;
          border-bottom: 1px solid #e1e5e9;
        }

        .leads-table th {
          background: #f8f9fa;
          font-weight: 600;
          position: sticky;
          top: 0;
        }

        .leads-table tr:hover {
          background: #f8f9fa;
        }

        .modal-footer {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          padding: 20px;
          border-top: 1px solid #e1e5e9;
        }

        .btn-primary:disabled {
          background: #ccc;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
};

export default AssignLeadsModal;