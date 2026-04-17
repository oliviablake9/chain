import React, { useState, useContext } from 'react';
import { DataContext, NotificationContext } from '../../App';

const ClientAssignment = () => {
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
  const [selectedLeadIds, setSelectedLeadIds] = useState([]);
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

    // Reset form
    setSelectedLeadIds([]);
    setSelectAll(false);
    setSelectedOffice('');
    setSelectedTeam('');
    setSelectedAgent('');
  };

  return (
    <div className="client-assignment-container admin-section">
      <h3 className="admin-section-header">📋 Assign Leads/Clients</h3>

      <div className="assignment-section admin-section">
        <h4 className="section-title">🎯 Assignment Target</h4>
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
            className="admin-select"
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
              className="admin-select"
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
              className="admin-select"
            >
              <option value="">Select Agent</option>
              {agents.map(agent => (
                <option key={agent.id} value={agent.id}>{agent.name}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="filtering-section admin-section">
        <h4 className="section-title">🔍 Filter Leads</h4>
        <div className="filter-grid">
          <div className="filter-item admin-form-group">
            <label>Status:</label>
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="admin-select">
              <option value="all">All Statuses</option>
              <option value="New">New</option>
              <option value="In Line">In Line</option>
              <option value="Call Back">Call Back</option>
              <option value="Deposit">Deposit</option>
              <option value="Not Interested">Not Interested</option>
            </select>
          </div>

          <div className="filter-item admin-form-group">
            <label>Date Registered:</label>
            <input
              type="date"
              value={filterDateRegistered}
              onChange={(e) => setFilterDateRegistered(e.target.value)}
              className="admin-input"
            />
          </div>

          <div className="filter-item admin-form-group">
            <label>Last Contacted:</label>
            <input
              type="date"
              value={filterLastContacted}
              onChange={(e) => setFilterLastContacted(e.target.value)}
              className="admin-input"
            />
          </div>

          <div className="filter-item admin-form-group">
            <label>Country:</label>
            <select value={filterCountry} onChange={(e) => setFilterCountry(e.target.value)} className="admin-select">
              <option value="all">All Countries</option>
              {uniqueCountries.map(country => (
                <option key={country} value={country}>{country}</option>
              ))}
            </select>
          </div>

          <div className="filter-item admin-form-group">
            <label>Language:</label>
            <select value={filterLanguage} onChange={(e) => setFilterLanguage(e.target.value)} className="admin-select">
              <option value="all">All Languages</option>
              {uniqueLanguages.map(language => (
                <option key={language} value={language}>{language}</option>
              ))}
            </select>
          </div>

          <div className="filter-item admin-form-group">
            <label>Funnel:</label>
            <select value={filterFunnel} onChange={(e) => setFilterFunnel(e.target.value)} className="admin-select">
              <option value="all">All Funnels</option>
              {uniqueFunnels.map(funnel => (
                <option key={funnel} value={funnel}>{funnel}</option>
              ))}
            </select>
          </div>

          <div className="filter-item admin-form-group">
            <label>Affiliate:</label>
            <select value={filterAffiliate} onChange={(e) => setFilterAffiliate(e.target.value)} className="admin-select">
              <option value="all">All Affiliates</option>
              {uniqueAffiliates.map(affiliate => (
                <option key={affiliate} value={affiliate}>{affiliate}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="leads-selection-section admin-section">
        <h4 className="section-title">📋 Select Leads ({filteredLeads.length} available)</h4>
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

        <div className="admin-table-container">
          <table className="admin-table">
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
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '20px', color: '#a3adc0' }}>
                    No leads found matching the selected filters
                  </td>
                </tr>
              ) : (
                filteredLeads.map(lead => (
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
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="assignment-actions">
          <button
            className="btn-primary"
            onClick={handleAssign}
            disabled={selectedLeadIds.length === 0}
          >
            Assign {selectedLeadIds.length} Lead{selectedLeadIds.length !== 1 ? 's' : ''}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ClientAssignment;
