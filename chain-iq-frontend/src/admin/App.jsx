import React, { useEffect, useState, useRef } from 'react';
import {
    Routes,
  Route,
  Link,
  Navigate,
  useParams,
  useNavigate,
} from 'react-router-dom';
import { getOffices, getTeams, getLeads, getUsers, updateLead as updateLeadApi, updateUser, bulkImportLeads } from '../api';

import Dashboard from './components/Dashboard/Dashboard.jsx';
import './index.css';
import './styles.css';
import UserManagement from './components/UserManagement/UserManagement.jsx';
import Balances from './components/Balances/Balances.jsx';
import Transactions from './components/Transactions/Transactions.jsx';
import CardManagement from './components/CardManagement/CardManagement.jsx';
import CryptoAddresses from './components/CryptoAddresses/CryptoAddresses.jsx';
import Settings from './components/Settings/Settings.jsx';
import AuditLog from './components/AuditLog/AuditLog.jsx';
import Notifications from './components/Notifications/Notifications.jsx';
import NotificationToast from './components/NotificationToast/NotificationToast.jsx';
import Modal from './components/Modal/Modal.jsx';
import StaffLogin from './components/Login/StaffLogin.jsx';
import { adminNavItems } from './navigation';
import './components/SuperAdminPanel/SuperAdminPanel.css';
import './components/SuperAdminPanel/SuperAdminPanel-Advanced.css';
import './components/AdminComponents.css';

import {
  users as initialCryptoUsers,
  transactionData as initialCryptoTransactionData,
  activityLog as initialCryptoActivityLog,
  auditLog as initialCryptoAuditLog,
  cryptoData as initialCryptoData,
  cardData as initialCryptoCardData,
  cardRequestsData as initialCryptoCardRequestsData,
  withdrawalData as initialCryptoWithdrawalData,
  userFees as initialCryptoUserFees,
  clientSpecificFees as initialCryptoClientSpecificFees,
  platformSettings as initialCryptoPlatformSettings,
  displaySettings as initialCryptoDisplaySettings,
  globalAddressData as initialCryptoGlobalAddressData,
  clientAddressData as initialCryptoClientAddressData,
  createLogAdminAction,
  createLogActivity,
} from './data/data';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faBuilding, 
  faTachometerAlt, 
  faUsers, 
  faBalanceScale, 
  faExchangeAlt, 
  faCreditCard, 
  faCoins, 
  faCog, 
  faHistory, 
  faBell 
} from '@fortawesome/free-solid-svg-icons';

const ROLE = {
  SUPER_ADMIN: 'Super Admin',
  OFFICE_MANAGER: 'Office Manager',
  TEAM_LEADER: 'Team Leader',
  AGENT: 'Agent',
};

export const LEAD_STATUSES = ['New','In Line','No Answer','Deposit','Failed Deposit','Didn\'t Register','Not Interested','Low Potential','NA1','NA2','NA3','Never Answer','No Potential','Wrong Person','Wrong Number','Call Back'];

const normalizeStage = (stage) => {
  if (!stage || typeof stage !== 'string') return 'Unknown';
  const normalized = stage.trim();
  if (normalized.toLowerCase() === 'contacted') {
    // 'Contacted' is intentionally removed as a visible status in Agent Portfolio.
    return 'In Line';
  }
  return normalized;
};

export const NotificationContext = React.createContext(null);
export const DataContext = React.createContext(null);

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 30, color: '#fff', background: '#000', minHeight: '100vh' }}>
          <h1>Something went wrong</h1>
          <p>{this.state.error?.message || 'Unexpected error.'}</p>
          <p>Check console for details.</p>
        </div>
      );
    }

    return this.props.children;
  }
}

const makeLoginLink = (userId, role) => {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  if (!role || role === ROLE.SUPER_ADMIN) return `${origin}/admin/super-admin/${userId}`;
  if (role === ROLE.OFFICE_MANAGER) return `${origin}/admin/office-manager/${userId}`;
  if (role === ROLE.TEAM_LEADER) return `${origin}/admin/team-leader/${userId}`;
  if (role === ROLE.AGENT) return `${origin}/admin/agent/${userId}`;
  return `${origin}/admin/staff-login`;
};

const initialData = (() => {
  const offices = [];
  const teams = [];
  const users = [];
  const leads = [];

  const superAdmin = {
    id: 'super1',
    name: 'Super Admin',
    role: ROLE.SUPER_ADMIN,
    email: 'super@company.com',
    password: 'super123',
    loginLink: makeLoginLink('super1', ROLE.SUPER_ADMIN),
    isLoggedIn: true,
  };
  users.push(superAdmin);

  const officeManagerNames = ['Office Manager 1', 'Office Manager 2', 'Office Manager 3', 'Office Manager 4'];

  const countries = [
    { name: 'United States', code: 'US', phone: '+1' },
    { name: 'India', code: 'IN', phone: '+91' },
    { name: 'Canada', code: 'CA', phone: '+1' },
    { name: 'United Kingdom', code: 'GB', phone: '+44' },
    { name: 'Australia', code: 'AU', phone: '+61' },
  ];

  for (let o = 1; o <= 4; o += 1) {
    const officeId = `office-${o}`;
    const officeName = `Office ${o}`;
    const managerId = `office-${o}-manager`;

    offices.push({ id: officeId, name: officeName, managerId });

    users.push({
      id: managerId,
      name: officeManagerNames[o - 1],
      role: ROLE.OFFICE_MANAGER,
      officeId,
      email: `office${o}@company.com`,
      password: `office${o}123`,
      loginLink: makeLoginLink(managerId, ROLE.OFFICE_MANAGER),
      isLoggedIn: false,
    });

    for (let t = 0; t < 5; t += 1) {
      const teamLetter = String.fromCharCode(65 + t);
      const teamId = `${officeId}-team-${teamLetter}`;
      const leaderId = `${officeId}-leader-${teamLetter}`;

      teams.push({ id: teamId, name: `Team ${teamLetter}`, officeId, leaderId, maxSize: 8 });

      users.push({
        id: leaderId,
        name: `Team Leader ${teamLetter} (Office ${o})`,
        role: ROLE.TEAM_LEADER,
        officeId,
        teamId,
        email: `team${officeId}${teamLetter}@company.com`,
        password: `leader${o}${t}pass`,
        loginLink: makeLoginLink(leaderId, ROLE.TEAM_LEADER),
        isLoggedIn: false,
      });

      for (let a = 1; a <= 8; a += 1) {
        const agentId = `${teamId}-agent-${a}`;
        const agentName = `Agent ${a} - ${teamLetter}${o}`;

        users.push({
          id: agentId,
          name: agentName,
          role: ROLE.AGENT,
          officeId,
          teamId,
          email: `${agentName.replace(/\s+/g, '').toLowerCase()}@company.com`,
          password: `agent${o}${t}${a}pass`,
          loginLink: makeLoginLink(agentId, ROLE.AGENT),
          isLoggedIn: false,
        });

        // Each agent gets 20 leads assigned directly to them
        for (let l = 1; l <= 20; l += 1) {
          const leadIndex = (o - 1) * 5 * 8 * 20 + t * 8 * 20 + (a - 1) * 20 + l;
          const status = LEAD_STATUSES[leadIndex % LEAD_STATUSES.length];
          const country = countries[leadIndex % countries.length];
          const registeredAt = new Date(Date.now() - ((leadIndex % 60) + 1) * 86400000);
          const lastContactedAt = new Date(registeredAt.getTime() + (((leadIndex * 3) % 15) + 1) * 86400000);

          leads.push({
            id: `lead-agent-${leadIndex}`,
            name: `Lead ${leadIndex}`,
            firstName: `First${leadIndex}`,
            lastName: `Last${leadIndex}`,
            phone: `${country.phone} 555 ${1000 + leadIndex}`,
            email: `lead${leadIndex}@example.com`,
            country: country.name,
            countryCode: country.code,
            stage: status,
            comment: `Lead assigned to ${agentName}`,
            assignedToOffice: officeId,
            assignedToTeam: teamId,
            assignedToAgent: agentId,
            assignedBy: `Super Admin → Office ${o} → Team ${teamLetter} → ${agentName}`,
            funnel: ['Inbound', 'Outbound', 'Referral', 'Cold Call'][leadIndex % 4],
            affiliate: ['Affiliate A', 'Affiliate B', 'Affiliate C', 'Affiliate D'][leadIndex % 4],
            lastCommentDate: lastContactedAt.toISOString().split('T')[0],
            registeredDate: registeredAt.toISOString().split('T')[0],
            commentHistory: [{ text: `Assigned to ${agentName}`, by: `Team Leader ${teamLetter}`, date: registeredAt.toISOString().split('T')[0] }],
            isOnline: false,
            clientPassword: '',
            chatMessages: [],
            depositRecord: leadIndex % 5 === 0 ? { status: 'Deposit', amount: Math.floor((leadIndex * 17) % 2000) + 500, date: lastContactedAt.toISOString().split('T')[0] } : null,
            withdrawalRecord: leadIndex % 7 === 0 ? { amount: Math.floor((leadIndex * 11) % 500) + 100, date: lastContactedAt.toISOString().split('T')[0] } : null,
            activityRecord: { lastLogin: registeredAt.toISOString().split('T')[0], pageViews: Math.floor((leadIndex * 7) % 100) + 10, sessions: Math.floor((leadIndex * 3) % 20) + 1 },
          });
        }
      }

      // Each team also has 25 leads assigned at team level only (pending agent assignment)
      for (let l = 1; l <= 25; l += 1) {
        const teamLeadIdx = 10000 + (o - 1) * 5 * 25 + t * 25 + l;
        const status = LEAD_STATUSES[teamLeadIdx % LEAD_STATUSES.length];
        const country = countries[teamLeadIdx % countries.length];
        const registeredAt = new Date(Date.now() - ((teamLeadIdx % 30) + 1) * 86400000);

        leads.push({
          id: `lead-team-${teamLeadIdx}`,
          name: `Unassigned-T${teamLeadIdx}`,
          firstName: `Prospect${teamLeadIdx}`,
          lastName: `TL${teamLetter}`,
          phone: `${country.phone} 400 ${teamLeadIdx}`,
          email: `prospect${teamLeadIdx}@example.com`,
          country: country.name,
          countryCode: country.code,
          stage: status,
          comment: `Pending agent assignment — Team ${teamLetter}, Office ${o}`,
          assignedToOffice: officeId,
          assignedToTeam: teamId,
          assignedToAgent: null,
          assignedBy: `Super Admin → Office ${o} → Team ${teamLetter}`,
          funnel: ['Inbound', 'Outbound'][teamLeadIdx % 2],
          affiliate: ['Affiliate A', 'Affiliate B'][teamLeadIdx % 2],
          lastCommentDate: registeredAt.toISOString().split('T')[0],
          registeredDate: registeredAt.toISOString().split('T')[0],
          commentHistory: [],
          isOnline: false,
          clientPassword: '',
          chatMessages: [],
          depositRecord: null,
          withdrawalRecord: null,
          activityRecord: { lastLogin: null, pageViews: 0, sessions: 0 },
        });
      }
    }

    // Each office also has 100 leads assigned at office level only (pending team assignment)
    for (let l = 1; l <= 100; l += 1) {
      const officeLeadIdx = 20000 + (o - 1) * 100 + l;
      const status = LEAD_STATUSES[officeLeadIdx % LEAD_STATUSES.length];
      const country = countries[officeLeadIdx % countries.length];
      const registeredAt = new Date(Date.now() - ((officeLeadIdx % 45) + 1) * 86400000);

      leads.push({
        id: `lead-office-${officeLeadIdx}`,
        name: `Pool-O${o}-${officeLeadIdx}`,
        firstName: `Contact${officeLeadIdx}`,
        lastName: `Office${o}`,
        phone: `${country.phone} 300 ${officeLeadIdx}`,
        email: `contact${officeLeadIdx}@example.com`,
        country: country.name,
        countryCode: country.code,
        stage: status,
        comment: `Pending team assignment — Office ${o}`,
        assignedToOffice: officeId,
        assignedToTeam: null,
        assignedToAgent: null,
        assignedBy: `Super Admin → Office ${o}`,
        funnel: ['Inbound', 'Referral'][officeLeadIdx % 2],
        affiliate: ['Affiliate C', 'Affiliate D'][officeLeadIdx % 2],
        lastCommentDate: registeredAt.toISOString().split('T')[0],
        registeredDate: registeredAt.toISOString().split('T')[0],
        commentHistory: [],
        isOnline: false,
        clientPassword: '',
        chatMessages: [],
        depositRecord: null,
        withdrawalRecord: null,
        activityRecord: { lastLogin: null, pageViews: 0, sessions: 0 },
      });
    }
  }

  // Unassigned leads — visible only to Super Admin (the central lead pool)
  for (let l = 1; l <= 200; l += 1) {
    const poolIdx = 30000 + l;
    const status = LEAD_STATUSES[poolIdx % LEAD_STATUSES.length];
    const country = countries[poolIdx % countries.length];
    const registeredAt = new Date(Date.now() - ((poolIdx % 20) + 1) * 86400000);

    leads.push({
      id: `lead-pool-${poolIdx}`,
      name: `NewLead-${poolIdx}`,
      firstName: `New${poolIdx}`,
      lastName: `Lead`,
      phone: `${country.phone} 200 ${poolIdx}`,
      email: `newlead${poolIdx}@example.com`,
      country: country.name,
      countryCode: country.code,
      stage: 'New',
      comment: 'Unassigned — awaiting Super Admin allocation',
      assignedToOffice: null,
      assignedToTeam: null,
      assignedToAgent: null,
      assignedBy: 'Super Admin Pool',
      funnel: ['Cold Call', 'Inbound'][poolIdx % 2],
      affiliate: ['Affiliate A', 'Affiliate B'][poolIdx % 2],
      lastCommentDate: registeredAt.toISOString().split('T')[0],
      registeredDate: registeredAt.toISOString().split('T')[0],
      commentHistory: [],
      isOnline: false,
      clientPassword: '',
      chatMessages: [],
      depositRecord: null,
      withdrawalRecord: null,
      activityRecord: { lastLogin: null, pageViews: 0, sessions: 0 },
    });
  }

  return { users, offices, teams, leads };
})();

const getOfficeName = (officeId, offices) => offices.find((o) => o.id === officeId)?.name || '-';
const getTeamName = (teamId, teams) => teams.find((t) => t.id === teamId)?.name || '-';
const getUserName = (userId, users) => users.find((u) => u.id === userId)?.name || '-';

const normalizeLeadAssignment = (lead, users, teams) => {
  if (!lead) return lead;
  const normalized = { ...lead };
  const agent = normalized.assignedToAgent ? users.find((u) => u.id === normalized.assignedToAgent) : null;
  const team = normalized.assignedToTeam ? teams.find((t) => t.id === normalized.assignedToTeam) : null;

  if (agent) {
    normalized.assignedToTeam = agent.teamId || null;
    normalized.assignedToOffice = agent.officeId || null;
  } else if (team) {
    normalized.assignedToOffice = team.officeId || null;
  }

  if (normalized.assignedToTeam) {
    const teamFromLead = teams.find((t) => t.id === normalized.assignedToTeam);
    if (teamFromLead) {
      normalized.assignedToOffice = teamFromLead.officeId || normalized.assignedToOffice;
    }
  }

  return normalized;
};

const getCountryFlag = (code, countryName) => {
  if (!code || typeof code !== 'string') {
    return <span className="flag-fallback" title={countryName || 'Unknown'}>🏳️</span>;
  }
  const normalized = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalized)) {
    return <span className="flag-fallback" title={countryName || code}>{code}</span>;
  }
  const emoji = normalized
    .split('')
    .map((char) => String.fromCodePoint(0x1f1e6 + char.charCodeAt(0) - 65))
    .join('');
  const url = `https://flagcdn.com/24x18/${normalized.toLowerCase()}.png`;
  return (
    <span className="country-flag-wrapper" title={countryName || normalized}>
      <span className="flag-emoji" aria-label={`Flag of ${countryName || normalized}`} role="img">{emoji}</span>
      <img
        className="flag-image"
        src={url}
        alt={countryName || normalized}
        onError={(e) => { e.currentTarget.style.display = 'none'; }}
      />
    </span>
  );
};
const getTeamAgentCount = (teamId, users) => users.filter((u) => u.role === ROLE.AGENT && u.teamId === teamId).length;
const countByRole = (users, role) => users.filter((u) => u.role === role).length;
const countOnlineByRole = (users, role) => users.filter((u) => u.role === role && u.isLoggedIn).length;

const formatLeadId = (id) => {
  if (!id || typeof id !== 'string') return '#00000';
  const match = id.match(/(\d+)/);
  const num = match ? Number(match[1]) : NaN;
  if (Number.isNaN(num)) return '#00000';
  return `#${String(num).padStart(5, '0')}`;
};

const statusClass = (stage) => {
  const key = stage
    ?.toLowerCase()
    ?.replace(/[^a-z0-9]+/g, '-')
    ?.replace(/^-+|-+$/g, '') || 'unknown';
  return `status-${key}`;
};

function SuperAdminPanel({ data, setData, assignOfficeManager, createOfficeWithManager, createTeamLeader, createAgent, setLeadAssignment, setUserLoginState, showNotification }) {
  const navigate = useNavigate();
  const [officeId, setOfficeId] = useState('');
  const [officeName, setOfficeName] = useState('');
  const [managerId, setManagerId] = useState('');
  const [managerName, setManagerName] = useState('');
  const [managerPassword, setManagerPassword] = useState('');
  const [leadId, setLeadId] = useState('');
  const [newManager, setNewManager] = useState(null);
  // Team Leader creation states
  const [tlOfficeId, setTlOfficeId] = useState('');
  const [tlTeamName, setTlTeamName] = useState('');
  const [tlLeaderName, setTlLeaderName] = useState('');
  const [tlLeaderPassword, setTlLeaderPassword] = useState('');
  const [tlTeamSize, setTlTeamSize] = useState('');
  const [newTeamLeader, setNewTeamLeader] = useState(null);
  // Agent creation states
  const [agTeamId, setAgTeamId] = useState('');
  const [agAgentName, setAgAgentName] = useState('');
  const [agAgentPassword, setAgAgentPassword] = useState('');
  const [newAgent, setNewAgent] = useState(null);
  // Hierarchy expansion states
  const [expandedOffices, setExpandedOffices] = useState(new Set());
  const [expandedTeams, setExpandedTeams] = useState(new Set());
  
  // Staff management states
  const [editingStaffId, setEditingStaffId] = useState(null);
  const [editingField, setEditingField] = useState(null); // 'name', 'password'
  const [editingValue, setEditingValue] = useState('');
  const [staffBlockedStatus, setStaffBlockedStatus] = useState({}); // Track blocked users
  
  // Modal states for editing
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editModalTitle, setEditModalTitle] = useState('');
  const [editModalType, setEditModalType] = useState(null); // 'name' or 'password'
  const [staffMemberName, setStaffMemberName] = useState('');

  // Toggle functions for hierarchy
  const toggleOffice = (officeId) => {
    const newExpanded = new Set(expandedOffices);
    if (newExpanded.has(officeId)) {
      newExpanded.delete(officeId);
    } else {
      newExpanded.add(officeId);
    }
    setExpandedOffices(newExpanded);
  };

  const toggleTeam = (teamId) => {
    const newExpanded = new Set(expandedTeams);
    if (newExpanded.has(teamId)) {
      newExpanded.delete(teamId);
    } else {
      newExpanded.add(teamId);
    }
    setExpandedTeams(newExpanded);
  };

  // Staff Management Functions
  const blockUnblockStaff = (staffId, role) => {
    const staffMember = data.users.find(u => u.id === staffId);
    if (!staffMember) return;
    
    const newBlockedStatus = !staffBlockedStatus[staffId];
    setStaffBlockedStatus(prev => ({ ...prev, [staffId]: newBlockedStatus }));
    
    const action = newBlockedStatus ? 'blocked' : 'unblocked';
    showNotification(`${staffMember.name} has been ${action}`);
  };

  const changeStaffPassword = (staffId, newPassword) => {
    const staffMember = data.users.find(u => u.id === staffId);
    if (!staffMember) return;
    setData(prev => ({
      ...prev,
      users: prev.users.map(u => u.id === staffId ? { ...u, password: newPassword } : u),
    }));
    try {
      const stored = JSON.parse(localStorage.getItem('chainiq_staff_passwords') || '{}');
      stored[staffId] = newPassword;
      localStorage.setItem('chainiq_staff_passwords', JSON.stringify(stored));
    } catch (err) {
      console.warn('Failed to persist staff password:', err);
    }
    logAdminAction('Admin', 'Change Staff Password', `Changed password for ${staffMember.name}`);
    showNotification(`Password changed for ${staffMember.name}`);
    setEditingStaffId(null);
    setEditingField(null);
    setEditingValue('');
  };

  const changeStaffName = (staffId, newName) => {
    const staffMember = data.users.find(u => u.id === staffId);
    if (!staffMember) return;
    setData(prev => ({
      ...prev,
      users: prev.users.map(u => u.id === staffId ? { ...u, name: newName } : u),
    }));
    logAdminAction('Admin', 'Change Staff Name', `Renamed ${staffMember.name} to ${newName}`);
    showNotification(`Name changed to ${newName}`);
    setEditingStaffId(null);
    setEditingField(null);
    setEditingValue('');
  };

  const deleteStaffPortfolio = (staffId, role) => {
    const staffMember = data.users.find(u => u.id === staffId);
    if (!staffMember) return;
    if (!window.confirm(`Are you sure you want to delete ${staffMember.name}'s portfolio? This action cannot be undone.`)) {
      return;
    }
    setData(prev => ({
      ...prev,
      users: prev.users.filter(u => u.id !== staffId),
      teams: prev.teams.filter(t => t.leaderId !== staffId),
    }));
    logAdminAction('Admin', 'Delete Staff Portfolio', `Deleted portfolio for ${staffMember.name} (${role})`);
    showNotification(`Portfolio deleted for ${staffMember.name}`);
  };

  // CRM lead-to-client conversion states
  const [leadConvertSearch, setLeadConvertSearch] = useState('');
  const [leadConvertPage, setLeadConvertPage] = useState(1);
  const leadsPerPage = 10;

  const filteredCRMLeads = data.leads.filter(lead => {
    if (!leadConvertSearch.trim()) return true;
    const q = leadConvertSearch.toLowerCase();
    return (
      lead.name?.toLowerCase().includes(q) ||
      lead.email?.toLowerCase().includes(q) ||
      lead.phone?.toLowerCase().includes(q) ||
      lead.country?.toLowerCase().includes(q)
    );
  });

  const convertLeadToClient = (lead) => {
    const alreadyExists = cryptoUsers.some(u => u.email === lead.email);
    if (alreadyExists) {
      showNotification(`${lead.name} is already a client.`);
      return;
    }
    const newClient = {
      id: `client-${lead.id}`,
      name: `${lead.firstName} ${lead.lastName}`,
      email: lead.email,
      phone: lead.phone,
      status: 'active',
      leadStatus: 'Deposit',
      kycStatus: 'Not Submitted',
      lastLogin: 'Never',
      password: lead.clientPassword || 'changeme123',
      balances: { btc: 0, eth: 0, usd: 0 },
      isOnline: false,
      kycNotes: '',
      officeId: lead.assignedToOffice,
      teamId: lead.assignedToTeam,
      agentId: lead.assignedToAgent,
      registeredDate: lead.registeredDate,
      lastContactedAt: lead.lastCommentDate,
      country: lead.country,
      language: lead.language || 'English',
      funnel: lead.funnel,
      affiliate: lead.affiliate,
      convertedFromLead: lead.id,
    };
    setCryptoUsers(prev => [...prev, newClient]);
    logAdminAction('Admin', 'Convert Lead to Client', `Converted lead ${lead.name} (${lead.email}) to client`);
    showNotification(`${lead.name} has been converted to a client and is now visible in Client Management.`);
  };

  // Crypto admin data
  const [cryptoUsers, setCryptoUsers] = useState(initialCryptoUsers);
  const [cryptoTransactionData, setCryptoTransactionData] = useState(initialCryptoTransactionData);
  const [cryptoActivityLog, setCryptoActivityLog] = useState(initialCryptoActivityLog);
  const [cryptoAuditLog, setCryptoAuditLog] = useState(initialCryptoAuditLog);
  const [cryptoCryptoData, setCryptoCryptoData] = useState(initialCryptoData);
  const [cryptoCardData, setCryptoCardData] = useState(initialCryptoCardData);
  const [cryptoCardRequestsData, setCryptoCardRequestsData] = useState(initialCryptoCardRequestsData);
  const [cryptoWithdrawalData, setCryptoWithdrawalData] = useState(initialCryptoWithdrawalData);
  const [cryptoUserFees, setCryptoUserFees] = useState(initialCryptoUserFees);
  const [cryptoClientSpecificFees, setCryptoClientSpecificFees] = useState(initialCryptoClientSpecificFees);
  const [cryptoPlatformSettings, setCryptoPlatformSettings] = useState(initialCryptoPlatformSettings);
  const [cryptoDisplaySettings, setCryptoDisplaySettings] = useState(initialCryptoDisplaySettings);
  const [cryptoGlobalAddressData, setCryptoGlobalAddressData] = useState(initialCryptoGlobalAddressData);
  const [cryptoClientAddressData, setCryptoClientAddressData] = useState(initialCryptoClientAddressData);

  const onlineManagers = data.users.filter((u) => u.role === ROLE.OFFICE_MANAGER && u.isLoggedIn).length;
  const notificationRef = useRef(null);
  const showCryptoNotification = (message, type) => {
    notificationRef.current.show(message, type);
  };
  const logAdminAction = createLogAdminAction(setCryptoAuditLog);
  const logActivity = createLogActivity(setCryptoActivityLog);
  const dataContextValue = {
    users: cryptoUsers, setUsers: setCryptoUsers,
    transactionData: cryptoTransactionData, setTransactionData: setCryptoTransactionData,
    activityLog: cryptoActivityLog, setActivityLog: setCryptoActivityLog,
    auditLog: cryptoAuditLog, setAuditLog: setCryptoAuditLog,
    cryptoData: cryptoCryptoData, setCryptoData: setCryptoCryptoData,
    cardData: cryptoCardData, setCardData: setCryptoCardData,
    cardRequestsData: cryptoCardRequestsData, setCardRequestsData: setCryptoCardRequestsData,
    withdrawalData: cryptoWithdrawalData, setWithdrawalData: setCryptoWithdrawalData,
    userFees: cryptoUserFees, setUserFees: setCryptoUserFees,
    clientSpecificFees: cryptoClientSpecificFees, setClientSpecificFees: setCryptoClientSpecificFees,
    platformSettings: cryptoPlatformSettings, setPlatformSettings: setCryptoPlatformSettings,
    displaySettings: cryptoDisplaySettings, setDisplaySettings: setCryptoDisplaySettings,
    globalAddressData: cryptoGlobalAddressData, setGlobalAddressData: setCryptoGlobalAddressData,
    clientAddressData: cryptoClientAddressData, setClientAddressData: setCryptoClientAddressData,
    logAdminAction,
    logActivity,
  };
  const [activeTab, setActiveTab] = useState('CRM');
  const tabs = [
    { name: 'CRM', icon: faBuilding },
    { name: 'Dashboard', icon: faTachometerAlt },
    { name: 'Client Management', icon: faUsers },
    { name: 'Lead Upload', icon: faUsers },
    { name: 'Balances', icon: faBalanceScale },
    { name: 'Transactions', icon: faExchangeAlt },
    { name: 'Card Management', icon: faCreditCard },
    { name: 'Crypto Addresses', icon: faCoins },
    { name: 'Settings', icon: faCog },
    { name: 'Audit Log', icon: faHistory },
    { name: 'Notifications', icon: faBell },
  ];

  const [leadUploadMode, setLeadUploadMode] = useState('manual');
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploadOfficeId, setUploadOfficeId] = useState('');
  const [uploadTeamId, setUploadTeamId] = useState('');
  const [uploadAgentId, setUploadAgentId] = useState('');
  const [manualLead, setManualLead] = useState({ firstName: '', lastName: '', email: '', phone: '', country: '', funnel: '', affiliate: '' });
  const [csvPreview, setCsvPreview] = useState([]);

  const copyToClipboard = async (link) => {
    try {
      await navigator.clipboard.writeText(link);
      showNotification('Login link copied to clipboard');
    } catch {
      showNotification('Copy failed, please copy manually');
    }
  };

  return (
    <NotificationContext.Provider value={showCryptoNotification}>
      <DataContext.Provider value={dataContextValue}>
        <div className="super-admin-container">
          <div className="super-admin-header">
            <h3 className="super-admin-title">⚙️ Super Admin Panel</h3>
            <div className="super-admin-tabs">
              {tabs.map(tab => (
                <button
                  key={tab.name}
                  onClick={() => setActiveTab(tab.name)}
                  className={`super-admin-tab-btn ${activeTab === tab.name ? 'active' : ''}`}
                >
                  <FontAwesomeIcon icon={tab.icon} />
                  {tab.name}
                </button>
              ))}
            </div>
          </div>
          <div className="super-admin-content">
            {activeTab === 'CRM' ? (
              <div>
                <div className="super-admin-card">
                  <h2>🏢 Super Admin Portfolio</h2>
                  <div className="stats-grid">
                    <div className="stat-card">
                      <span className="stat-label">Online Managers</span>
                      <span className="stat-value">{onlineManagers}</span>
                    </div>
                    <div className="stat-card">
                      <span className="stat-label">Total Offices</span>
                      <span className="stat-value">{data.offices.length}</span>
                    </div>
                    <div className="stat-card">
                      <span className="stat-label">Total Clients</span>
                      <span className="stat-value">{cryptoUsers.length}</span>
                    </div>
                    <div className="stat-card">
                      <span className="stat-label">Total Leads</span>
                      <span className="stat-value">{data.leads.length}</span>
                    </div>
                  </div>
                </div>

                <div className="super-admin-card">
                  <h3>➕ Create Office + Office Manager</h3>
                  <div className="super-admin-form-row">
                    <div className="super-admin-form-group">
                      <label>Office Name</label>
                      <input 
                        className="super-admin-input"
                        autoComplete="off" 
                        placeholder="Enter office name..." 
                        value={officeName} 
                        onChange={(e) => setOfficeName(e.target.value)} 
                      />
                    </div>
                    <div className="super-admin-form-group">
                      <label>Manager Name</label>
                      <input 
                        className="super-admin-input"
                        autoComplete="off" 
                        placeholder="Enter manager name..." 
                        value={managerName} 
                        onChange={(e) => setManagerName(e.target.value)} 
                      />
                    </div>
                    <div className="super-admin-form-group">
                      <label>Manager Password</label>
                      <input 
                        className="super-admin-input"
                        autoComplete="new-password" 
                        placeholder="Enter password..." 
                        value={managerPassword} 
                        onChange={(e) => setManagerPassword(e.target.value)} 
                        type="password" 
                      />
                    </div>
                    <div className="super-admin-form-group">
                      <button 
                        className="super-admin-btn super-admin-btn-small" 
                        disabled={!officeName || !managerName || !managerPassword} 
                        onClick={() => {
                          const newMgr = createOfficeWithManager(officeName, managerName, managerPassword);
                          if (newMgr) setNewManager(newMgr);
                          setOfficeName(''); setManagerName(''); setManagerPassword('');
                          showNotification('Office and Manager created successfully!');
                        }}
                      >
                        ✓ Create
                      </button>
                    </div>
                  </div>
                  {newManager && (
                    <div className="credentials-output-container">
                      <h4>New Office Manager Created</h4>
                      <div className="credential-item">
                        <span>Name:</span>
                        <code>{newManager.name}</code>
                      </div>
                      <div className="credential-item">
                        <span>Login Link:</span>
                        <code>{newManager.loginLink}</code>
                        <button 
                          className="link-copy-btn" 
                          onClick={() => copyToClipboard(newManager.loginLink)} 
                          title="Copy login link"
                        >
                          📋 Copy Link
                        </button>
                      </div>
                      <div className="credential-item">
                        <span>Password:</span>
                        <code>{newManager.password}</code>
                        <button 
                          className="link-copy-btn" 
                          onClick={() => copyToClipboard(newManager.password)} 
                          title="Copy password"
                        >
                          📋 Copy Password
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="super-admin-card">
                  <h3>👤 Assign Office Manager to Existing Office</h3>
                  <div className="super-admin-form-row">
                    <div className="super-admin-form-group">
                      <label>Select Office</label>
                      <select 
                        className="super-admin-select" 
                        value={officeId} 
                        onChange={(e) => setOfficeId(e.target.value)}
                      >
                        <option value="">Choose an office...</option>
                        {data.offices.map((office) => <option key={office.id} value={office.id}>{office.name}</option>)}
                      </select>
                    </div>
                    <div className="super-admin-form-group">
                      <label>Select Manager</label>
                      <select 
                        className="super-admin-select" 
                        value={managerId} 
                        onChange={(e) => setManagerId(e.target.value)}
                      >
                        <option value="">Choose a manager...</option>
                        {data.users.filter((u) => u.role === ROLE.OFFICE_MANAGER).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                      </select>
                    </div>
                    <div className="super-admin-form-group">
                      <button 
                        className="super-admin-btn super-admin-btn-small" 
                        disabled={!officeId || !managerId} 
                        onClick={() => { 
                          assignOfficeManager(officeId, managerId); 
                          showNotification('Manager assigned successfully!');
                          setOfficeId(''); 
                          setManagerId(''); 
                        }}
                      >
                        ✓ Assign
                      </button>
                    </div>
                  </div>
                </div>

                <div className="super-admin-card">
                  <h3>📍 Assign Client to Office</h3>
                  <div className="super-admin-form-row">
                    <div className="super-admin-form-group">
                      <label>Select Client</label>
                      <select 
                        className="super-admin-select" 
                        value={leadId} 
                        onChange={(e) => setLeadId(e.target.value)}
                      >
                        <option value="">Choose a client...</option>
                        {data.users.filter(u => u.role !== ROLE.SUPER_ADMIN && u.role !== ROLE.OFFICE_MANAGER && u.role !== ROLE.TEAM_LEADER && u.role !== ROLE.AGENT).map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
                      </select>
                    </div>
                    <div className="super-admin-form-group">
                      <label>Select Office</label>
                      <select 
                        className="super-admin-select" 
                        value={officeId} 
                        onChange={(e) => setOfficeId(e.target.value)}
                      >
                        <option value="">Choose an office...</option>
                        {data.offices.map((office) => <option key={office.id} value={office.id}>{office.name}</option>)}
                      </select>
                    </div>
                    <div className="super-admin-form-group">
                      <button 
                        className="super-admin-btn super-admin-btn-small" 
                        disabled={!leadId || !officeId} 
                        onClick={() => { 
                          // Update client office assignment
                          setData(prev => ({
                            ...prev,
                            users: prev.users.map(u => u.id === leadId ? { ...u, officeId } : u)
                          }));
                          showNotification('Client assigned to office!');
                          setLeadId(''); 
                          setOfficeId(''); 
                        }}
                      >
                        ✓ Assign
                      </button>
                    </div>
                  </div>
                </div>

                <div className="super-admin-card">
                  <h3>👨‍💼 Create Team Leader</h3>
                  <div className="super-admin-form-row">
                    <div className="super-admin-form-group">
                      <label>Select Office</label>
                      <select 
                        className="super-admin-select" 
                        value={tlOfficeId} 
                        onChange={(e) => setTlOfficeId(e.target.value)}
                      >
                        <option value="">Choose an office...</option>
                        {data.offices.map((office) => <option key={office.id} value={office.id}>{office.name}</option>)}
                      </select>
                    </div>
                    <div className="super-admin-form-group">
                      <label>Team Name</label>
                      <input 
                        className="super-admin-input"
                        autoComplete="off" 
                        placeholder="Enter team name..." 
                        value={tlTeamName} 
                        onChange={(e) => setTlTeamName(e.target.value)} 
                      />
                    </div>
                    <div className="super-admin-form-group">
                      <label>Leader Name</label>
                      <input 
                        className="super-admin-input"
                        autoComplete="off" 
                        placeholder="Enter leader name..." 
                        value={tlLeaderName} 
                        onChange={(e) => setTlLeaderName(e.target.value)} 
                      />
                    </div>
                    <div className="super-admin-form-group">
                      <label>Leader Password</label>
                      <input 
                        className="super-admin-input"
                        autoComplete="new-password" 
                        placeholder="Enter password..." 
                        value={tlLeaderPassword} 
                        onChange={(e) => setTlLeaderPassword(e.target.value)} 
                        type="password" 
                      />
                    </div>
                    <div className="super-admin-form-group">
                      <label>Team Size</label>
                      <input 
                        className="super-admin-input"
                        autoComplete="off" 
                        placeholder="Enter team size..." 
                        value={tlTeamSize} 
                        onChange={(e) => setTlTeamSize(e.target.value)} 
                        type="number" 
                      />
                    </div>
                    <div className="super-admin-form-group">
                      <button 
                        className="super-admin-btn super-admin-btn-small" 
                        disabled={!tlOfficeId || !tlTeamName || !tlLeaderName || !tlLeaderPassword || !tlTeamSize} 
                        onClick={() => {
                          const newTl = createTeamLeader(tlOfficeId, tlTeamName, tlLeaderName, tlLeaderPassword, tlTeamSize);
                          if (newTl) setNewTeamLeader(newTl);
                          setTlOfficeId(''); setTlTeamName(''); setTlLeaderName(''); setTlLeaderPassword(''); setTlTeamSize('');
                          showNotification('Team and Leader created successfully!');
                        }}
                      >
                        ✓ Create
                      </button>
                    </div>
                  </div>
                  {newTeamLeader && (
                    <div className="credentials-output-container">
                      <h4>New Team Leader Created</h4>
                      <div className="credential-item">
                        <span>Name:</span>
                        <code>{newTeamLeader.name}</code>
                      </div>
                      <div className="credential-item">
                        <span>Login Link:</span>
                        <code>{newTeamLeader.loginLink}</code>
                        <button 
                          className="link-copy-btn" 
                          onClick={() => copyToClipboard(newTeamLeader.loginLink)} 
                          title="Copy login link"
                        >
                          📋 Copy Link
                        </button>
                      </div>
                      <div className="credential-item">
                        <span>Password:</span>
                        <code>{newTeamLeader.password}</code>
                        <button 
                          className="link-copy-btn" 
                          onClick={() => copyToClipboard(newTeamLeader.password)} 
                          title="Copy password"
                        >
                          📋 Copy Password
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="super-admin-card">
                  <h3>👤 Create Agent</h3>
                  <div className="super-admin-form-row">
                    <div className="super-admin-form-group">
                      <label>Select Team</label>
                      <select 
                        className="super-admin-select" 
                        value={agTeamId} 
                        onChange={(e) => setAgTeamId(e.target.value)}
                      >
                        <option value="">Choose a team...</option>
                        {data.teams.map((team) => <option key={team.id} value={team.id}>{team.name} ({getOfficeName(team.officeId, data.offices)})</option>)}
                      </select>
                    </div>
                    <div className="super-admin-form-group">
                      <label>Agent Name</label>
                      <input 
                        className="super-admin-input"
                        autoComplete="off" 
                        placeholder="Enter agent name..." 
                        value={agAgentName} 
                        onChange={(e) => setAgAgentName(e.target.value)} 
                      />
                    </div>
                    <div className="super-admin-form-group">
                      <label>Agent Password</label>
                      <input 
                        className="super-admin-input"
                        autoComplete="new-password" 
                        placeholder="Enter password..." 
                        value={agAgentPassword} 
                        onChange={(e) => setAgAgentPassword(e.target.value)} 
                        type="password" 
                      />
                    </div>
                    <div className="super-admin-form-group">
                      <button 
                        className="super-admin-btn super-admin-btn-small" 
                        disabled={!agTeamId || !agAgentName || !agAgentPassword} 
                        onClick={() => {
                          const newAg = createAgent(agTeamId, agAgentName, agAgentPassword);
                          if (newAg) setNewAgent(newAg);
                          setAgTeamId(''); setAgAgentName(''); setAgAgentPassword('');
                          showNotification('Agent created successfully!');
                        }}
                      >
                        ✓ Create
                      </button>
                    </div>
                  </div>
                  {newAgent && (
                    <div className="credentials-output-container">
                      <h4>New Agent Created</h4>
                      <div className="credential-item">
                        <span>Name:</span>
                        <code>{newAgent.name}</code>
                      </div>
                      <div className="credential-item">
                        <span>Login Link:</span>
                        <code>{newAgent.loginLink}</code>
                        <button 
                          className="link-copy-btn" 
                          onClick={() => copyToClipboard(newAgent.loginLink)} 
                          title="Copy login link"
                        >
                          📋 Copy Link
                        </button>
                      </div>
                      <div className="credential-item">
                        <span>Password:</span>
                        <code>{newAgent.password}</code>
                        <button 
                          className="link-copy-btn" 
                          onClick={() => copyToClipboard(newAgent.password)} 
                          title="Copy password"
                        >
                          📋 Copy Password
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="super-admin-card">
                  <h3>🏢 Organizational Hierarchy</h3>
                  {data.offices.length === 0 ? (
                    <p style={{ color: '#a3adc0', textAlign: 'center', padding: '20px' }}>No offices yet. Create one to get started.</p>
                  ) : (
                    <div className="hierarchy-container">
                      {data.offices.map((office) => {
                        const officeManager = data.users.find(u => u.role === ROLE.OFFICE_MANAGER && u.officeId === office.id);
                        const officeTeams = data.teams.filter(t => t.officeId === office.id);
                        const officeLeads = data.leads.filter(l => l.assignedToOffice === office.id);
                        const officeAgents = data.users.filter(u => u.role === ROLE.AGENT && u.officeId === office.id);
                        const officeClients = data.users.filter(u => u.role !== ROLE.SUPER_ADMIN && u.role !== ROLE.OFFICE_MANAGER && u.role !== ROLE.TEAM_LEADER && u.role !== ROLE.AGENT && u.officeId === office.id);
                        const isExpanded = expandedOffices.has(office.id);

                        return (
                          <div key={office.id} className="hierarchy-office">
                            <div className="hierarchy-item office-item" onClick={() => toggleOffice(office.id)}>
                              <div className="hierarchy-toggle">
                                {isExpanded ? '▼' : '▶'} 
                              </div>
                              <div className="hierarchy-content">
                                <div className="hierarchy-name">{office.name}</div>
                                <div className="hierarchy-info">
                                  Manager: {officeManager?.name || 'Unassigned'} | 
                                  Teams: {officeTeams.length} | 
                                  Agents: {officeAgents.length} | 
                                  Clients: {officeClients.length}
                                </div>
                              </div>
                              <div className="hierarchy-actions">
                                {officeManager && (
                                  <>
                                    <span className={`status-indicator ${officeManager.isLoggedIn ? 'online' : 'offline'}`}></span>
                                    <button 
                                      className={`staff-action-btn ${staffBlockedStatus[officeManager.id] ? 'btn-unblock' : 'btn-block'}`}
                                      onClick={(e) => { e.stopPropagation(); blockUnblockStaff(officeManager.id, ROLE.OFFICE_MANAGER); }}
                                      title={staffBlockedStatus[officeManager.id] ? 'Unblock this staff member' : 'Block this staff member'}
                                    >
                                      {staffBlockedStatus[officeManager.id] ? '🔓 Unblock' : '🔒 Block'}
                                    </button>
                                    <button 
                                      className="staff-action-btn btn-edit-name"
                                      onClick={(e) => { e.stopPropagation(); setEditingStaffId(officeManager.id); setEditModalType('name'); setEditingValue(officeManager.name); setStaffMemberName(officeManager.name); setEditModalTitle(`Edit Name - ${officeManager.name}`); setIsEditModalOpen(true); }}
                                      title="Edit staff member name"
                                    >
                                      ✏️ Name
                                    </button>
                                    <button 
                                      className="staff-action-btn btn-edit-password"
                                      onClick={(e) => { e.stopPropagation(); setEditingStaffId(officeManager.id); setEditModalType('password'); setEditingValue(''); setStaffMemberName(officeManager.name); setEditModalTitle(`Change Password - ${officeManager.name}`); setIsEditModalOpen(true); }}
                                      title="Change staff member password"
                                    >
                                      🔐 Password
                                    </button>
                                    <button 
                                      className="staff-action-btn btn-delete"
                                      onClick={(e) => { e.stopPropagation(); deleteStaffPortfolio(officeManager.id, ROLE.OFFICE_MANAGER); }}
                                      title="Delete portfolio"
                                    >
                                      🗑️ Delete
                                    </button>
                                    <button 
                                      className="staff-action-btn btn-impersonate" 
                                      onClick={(e) => { e.stopPropagation(); navigate(`/admin/office-manager/${officeManager.id}`); }}
                                      title="Impersonate this staff member"
                                    >
                                      👁️ View
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                            
                            {isExpanded && (
                              <div className="hierarchy-children">
                                {officeTeams.map((team) => {
                                  const teamLeader = data.users.find(u => u.role === ROLE.TEAM_LEADER && u.teamId === team.id);
                                  const teamAgents = data.users.filter(u => u.role === ROLE.AGENT && u.teamId === team.id);
                                  const teamLeads = data.leads.filter(l => l.assignedToTeam === team.id);
                                  const teamClients = data.users.filter(u => u.role !== ROLE.SUPER_ADMIN && u.role !== ROLE.OFFICE_MANAGER && u.role !== ROLE.TEAM_LEADER && u.role !== ROLE.AGENT && u.teamId === team.id);
                                  const deposits = teamClients.filter(c => c.status === 'active').length; // Using active status as proxy for deposits
                                  const isTeamExpanded = expandedTeams.has(team.id);

                                  return (
                                    <div key={team.id} className="hierarchy-team">
                                      <div className="hierarchy-item team-item" onClick={() => toggleTeam(team.id)}>
                                        <div className="hierarchy-toggle">
                                          {isTeamExpanded ? '▼' : '▶'}
                                        </div>
                                        <div className="hierarchy-content">
                                          <div className="hierarchy-name">{team.name}</div>
                                          <div className="hierarchy-info">
                                            Leader: {teamLeader?.name || 'Unassigned'} | 
                                            Agents: {teamAgents.length} | 
                                            Clients: {teamClients.length} | 
                                            Active: {deposits}
                                          </div>
                                        </div>
                                        <div className="hierarchy-actions">
                                          {teamLeader && (
                                            <>
                                              <span className={`status-indicator ${teamLeader.isLoggedIn ? 'online' : 'offline'}`}></span>
                                              <button 
                                                className={`staff-action-btn ${staffBlockedStatus[teamLeader.id] ? 'btn-unblock' : 'btn-block'}`}
                                                onClick={(e) => { e.stopPropagation(); blockUnblockStaff(teamLeader.id, ROLE.TEAM_LEADER); }}
                                                title={staffBlockedStatus[teamLeader.id] ? 'Unblock this staff member' : 'Block this staff member'}
                                              >
                                                {staffBlockedStatus[teamLeader.id] ? '🔓 Unblock' : '🔒 Block'}
                                              </button>
                                              <button 
                                                className="staff-action-btn btn-edit-name"
                                                onClick={(e) => { e.stopPropagation(); setEditingStaffId(teamLeader.id); setEditModalType('name'); setEditingValue(teamLeader.name); setStaffMemberName(teamLeader.name); setEditModalTitle(`Edit Name - ${teamLeader.name}`); setIsEditModalOpen(true); }}
                                                title="Edit staff member name"
                                              >
                                                ✏️ Name
                                              </button>
                                              <button 
                                                className="staff-action-btn btn-edit-password"
                                                onClick={(e) => { e.stopPropagation(); setEditingStaffId(teamLeader.id); setEditModalType('password'); setEditingValue(''); setStaffMemberName(teamLeader.name); setEditModalTitle(`Change Password - ${teamLeader.name}`); setIsEditModalOpen(true); }}
                                                title="Change staff member password"
                                              >
                                                🔐 Password
                                              </button>
                                              <button 
                                                className="staff-action-btn btn-delete"
                                                onClick={(e) => { e.stopPropagation(); deleteStaffPortfolio(teamLeader.id, ROLE.TEAM_LEADER); }}
                                                title="Delete portfolio"
                                              >
                                                🗑️ Delete
                                              </button>
                                              <button 
                                                className="staff-action-btn btn-impersonate" 
                                                onClick={(e) => { e.stopPropagation(); navigate(`/admin/team-leader/${teamLeader.id}`); }}
                                                title="Impersonate this staff member"
                                              >
                                                👁️ View
                                              </button>
                                            </>
                                          )}
                                        </div>
                                      </div>

                                      {isTeamExpanded && (
                                        <div className="hierarchy-children">
                                          {teamAgents.map((agent) => {
                                            const agentClients = data.users.filter(u => u.role !== ROLE.SUPER_ADMIN && u.role !== ROLE.OFFICE_MANAGER && u.role !== ROLE.TEAM_LEADER && u.role !== ROLE.AGENT && u.teamId === agent.teamId);
                                            const agentDeposits = agentClients.filter(c => c.status === 'active').length;
                                            const agentWithdrawals = agentClients.filter(c => c.status === 'inactive').length; // Using inactive as proxy for withdrawals

                                            return (
                                              <div key={agent.id} className="hierarchy-agent">
                                                <div className="hierarchy-item agent-item">
                                                  <div className="hierarchy-content">
                                                    <div className="hierarchy-name">{agent.name}</div>
                                                    <div className="hierarchy-info">
                                                      Clients: {agentClients.length} | 
                                                      Active: {agentDeposits} | 
                                                      Inactive: {agentWithdrawals}
                                                    </div>
                                                  </div>
                                                  <div className="hierarchy-actions">
                                                    <span className={`status-indicator ${agent.isLoggedIn ? 'online' : 'offline'}`}></span>
                                                    <button 
                                                      className={`staff-action-btn ${staffBlockedStatus[agent.id] ? 'btn-unblock' : 'btn-block'}`}
                                                      onClick={(e) => { e.stopPropagation(); blockUnblockStaff(agent.id, ROLE.AGENT); }}
                                                      title={staffBlockedStatus[agent.id] ? 'Unblock this staff member' : 'Block this staff member'}
                                                    >
                                                      {staffBlockedStatus[agent.id] ? '🔓 Unblock' : '🔒 Block'}
                                                    </button>
                                                    <button 
                                                      className="staff-action-btn btn-edit-name"
                                                      onClick={(e) => { e.stopPropagation(); setEditingStaffId(agent.id); setEditModalType('name'); setEditingValue(agent.name); setStaffMemberName(agent.name); setEditModalTitle(`Edit Name - ${agent.name}`); setIsEditModalOpen(true); }}
                                                      title="Edit staff member name"
                                                    >
                                                      ✏️ Name
                                                    </button>
                                                    <button 
                                                      className="staff-action-btn btn-edit-password"
                                                      onClick={(e) => { e.stopPropagation(); setEditingStaffId(agent.id); setEditModalType('password'); setEditingValue(''); setStaffMemberName(agent.name); setEditModalTitle(`Change Password - ${agent.name}`); setIsEditModalOpen(true); }}
                                                      title="Change staff member password"
                                                    >
                                                      🔐 Password
                                                    </button>
                                                    <button 
                                                      className="staff-action-btn btn-delete"
                                                      onClick={(e) => { e.stopPropagation(); deleteStaffPortfolio(agent.id, ROLE.AGENT); }}
                                                      title="Delete portfolio"
                                                    >
                                                      🗑️ Delete
                                                    </button>
                                                    <button 
                                                      className="staff-action-btn btn-impersonate" 
                                                      onClick={(e) => navigate(`/admin/agent/${agent.id}`)}
                                                      title="Impersonate this staff member"
                                                    >
                                                      👁️ View
                                                    </button>
                                                  </div>
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Convert Leads to Clients */}
                <div className="super-admin-card">
                  <h3>🔄 Convert Leads to Clients</h3>
                  <p style={{ color: '#a3adc0', fontSize: '0.9rem', marginBottom: '12px' }}>
                    Search for a lead and convert them into a full client record visible in Client Management.
                  </p>
                  <div style={{ marginBottom: '12px' }}>
                    <input
                      className="super-admin-input"
                        autoComplete="off"
                      style={{ width: '100%', maxWidth: '400px' }}
                      placeholder="Search leads by name, email, phone, or country..."
                      value={leadConvertSearch}
                      onChange={(e) => { setLeadConvertSearch(e.target.value); setLeadConvertPage(1); }}
                    />
                  </div>
                  {leadConvertSearch.trim().length > 0 && (
                    <>
                      <div className="admin-table-container">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Name</th>
                              <th>Email</th>
                              <th>Phone</th>
                              <th>Country</th>
                              <th>Stage</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredCRMLeads.length === 0 ? (
                              <tr><td colSpan="6" style={{ textAlign: 'center', padding: '20px', color: '#a3adc0' }}>No leads match your search.</td></tr>
                            ) : (
                              filteredCRMLeads.slice((leadConvertPage - 1) * leadsPerPage, leadConvertPage * leadsPerPage).map(lead => {
                                const isClient = cryptoUsers.some(u => u.email === lead.email);
                                return (
                                  <tr key={lead.id}>
                                    <td><strong>{lead.firstName} {lead.lastName}</strong></td>
                                    <td>{lead.email}</td>
                                    <td>{lead.phone}</td>
                                    <td>{lead.country}</td>
                                    <td><span className={`status-badge ${statusClass(lead.stage)}`}>{lead.stage}</span></td>
                                    <td>
                                      {isClient ? (
                                        <span style={{ color: '#4ade80', fontSize: '0.85rem' }}>✅ Already a client</span>
                                      ) : (
                                        <button
                                          className="super-admin-btn super-admin-btn-small super-admin-btn-success"
                                          onClick={() => convertLeadToClient(lead)}
                                        >
                                          ➡️ Convert to Client
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                      {filteredCRMLeads.length > leadsPerPage && (
                        <div style={{ display: 'flex', gap: '8px', marginTop: '12px', alignItems: 'center' }}>
                          <button className="super-admin-btn super-admin-btn-small" disabled={leadConvertPage === 1} onClick={() => setLeadConvertPage(p => p - 1)}>← Prev</button>
                          <span style={{ color: '#a3adc0', fontSize: '0.85rem' }}>Page {leadConvertPage} of {Math.ceil(filteredCRMLeads.length / leadsPerPage)}</span>
                          <button className="super-admin-btn super-admin-btn-small" disabled={leadConvertPage >= Math.ceil(filteredCRMLeads.length / leadsPerPage)} onClick={() => setLeadConvertPage(p => p + 1)}>Next →</button>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Edit Modal */}
                <Modal 
                  isOpen={isEditModalOpen} 
                  onClose={() => { setIsEditModalOpen(false); setEditingStaffId(null); setEditModalType(null); setEditingValue(''); }}
                  title={editModalTitle}
                >
                  {editModalType === 'name' && (
                    <div style={{ padding: '0' }}>
                      <div className="modal-form-group">
                        <label>New Name</label>
                        <input 
                          className="super-admin-input"
                        autoComplete="off" 
                          value={editingValue} 
                          onChange={(e) => setEditingValue(e.target.value)}
                          placeholder="Enter staff member's new name..."
                          autoFocus
                        />
                      </div>
                      <div className="modal-button-group">
                        <button 
                          className="super-admin-btn super-admin-btn-secondary" 
                          onClick={() => { setIsEditModalOpen(false); setEditingStaffId(null); setEditModalType(null); setEditingValue(''); }}
                        >
                          Cancel
                        </button>
                        <button 
                          className="super-admin-btn super-admin-btn-success" 
                          onClick={() => {
                            changeStaffName(editingStaffId, editingValue);
                            setIsEditModalOpen(false);
                            setEditingStaffId(null);
                            setEditModalType(null);
                            setEditingValue('');
                          }}
                        >
                          ✓ Save Name
                        </button>
                      </div>
                    </div>
                  )}
                  {editModalType === 'password' && (
                    <div style={{ padding: '0' }}>
                      <div className="modal-form-group">
                        <label>New Password</label>
                        <input 
                          className="super-admin-input"
                        autoComplete="new-password" 
                          value={editingValue} 
                          onChange={(e) => setEditingValue(e.target.value)}
                          placeholder="Enter new password..."
                          type="password"
                          autoFocus
                        />
                      </div>
                      <div className="modal-button-group">
                        <button 
                          className="super-admin-btn super-admin-btn-secondary" 
                          onClick={() => { setIsEditModalOpen(false); setEditingStaffId(null); setEditModalType(null); setEditingValue(''); }}
                        >
                          Cancel
                        </button>
                        <button 
                          className="super-admin-btn super-admin-btn-success" 
                          onClick={() => {
                            changeStaffPassword(editingStaffId, editingValue);
                            setIsEditModalOpen(false);
                            setEditingStaffId(null);
                            setEditModalType(null);
                            setEditingValue('');
                          }}
                        >
                          ✓ Save Password
                        </button>
                      </div>
                    </div>
                  )}
                </Modal>

              </div>
            ) : activeTab === 'Dashboard' ? (
              <Dashboard />
            ) : activeTab === 'Client Management' ? (
              <UserManagement />
            ) : activeTab === 'Lead Upload' ? (
              <div style={{ padding: 24 }}>
                <div className="super-admin-card">
                  <h2>📤 Lead Upload & Import</h2>
                  <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
                    <button className={`super-admin-btn ${leadUploadMode === 'manual' ? '' : 'super-admin-btn-small'}`} onClick={() => setLeadUploadMode('manual')}>✏️ Manual Entry</button>
                    <button className={`super-admin-btn ${leadUploadMode === 'csv' ? '' : 'super-admin-btn-small'}`} onClick={() => setLeadUploadMode('csv')}>📂 CSV / Excel Import</button>
                  </div>

                  {leadUploadMode === 'manual' && (
                    <div>
                      <div className="super-admin-form-row" style={{ flexWrap: 'wrap', gap: 12 }}>
                        {['firstName', 'lastName', 'email', 'phone', 'country', 'funnel', 'affiliate'].map(field => (
                          <div className="super-admin-form-group" key={field} style={{ minWidth: 160 }}>
                            <label>{field.charAt(0).toUpperCase() + field.slice(1).replace(/([A-Z])/g, ' $1')}</label>
                            <input
                              className="super-admin-input"
                              placeholder={`Enter ${field}...`}
                              value={manualLead[field]}
                              onChange={e => setManualLead(prev => ({ ...prev, [field]: e.target.value }))}
                            />
                          </div>
                        ))}
                      </div>
                      <div className="super-admin-form-row" style={{ flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
                        <div className="super-admin-form-group">
                          <label>Assign to Office</label>
                          <select className="super-admin-select" value={uploadOfficeId} onChange={e => setUploadOfficeId(e.target.value)}>
                            <option value="">No assignment</option>
                            {data.offices.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                          </select>
                        </div>
                        <div className="super-admin-form-group">
                          <label>Assign to Team</label>
                          <select className="super-admin-select" value={uploadTeamId} onChange={e => setUploadTeamId(e.target.value)}>
                            <option value="">No assignment</option>
                            {data.teams.filter(t => !uploadOfficeId || t.officeId === uploadOfficeId).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                          </select>
                        </div>
                        <div className="super-admin-form-group">
                          <label>Assign to Agent</label>
                          <select className="super-admin-select" value={uploadAgentId} onChange={e => setUploadAgentId(e.target.value)}>
                            <option value="">No assignment</option>
                            {data.users.filter(u => u.role === ROLE.AGENT && (!uploadTeamId || u.teamId === uploadTeamId)).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                          </select>
                        </div>
                      </div>
                      <div style={{ marginTop: 16 }}>
                        <button
                          className="super-admin-btn super-admin-btn-small"
                          disabled={!manualLead.email && !manualLead.phone}
                          onClick={() => {
                            const newLead = {
                              id: `lead-${Date.now()}`,
                              name: `${manualLead.firstName} ${manualLead.lastName}`.trim() || 'Unknown',
                              firstName: manualLead.firstName,
                              lastName: manualLead.lastName,
                              email: manualLead.email,
                              phone: manualLead.phone,
                              country: manualLead.country,
                              funnel: manualLead.funnel,
                              affiliate: manualLead.affiliate,
                              stage: 'New',
                              assignedToOffice: uploadOfficeId || null,
                              assignedToTeam: uploadTeamId || null,
                              assignedToAgent: uploadAgentId || null,
                              assignedBy: 'Super Admin',
                              registeredDate: new Date().toISOString().slice(0, 10),
                              commentHistory: [],
                              chatMessages: [],
                              isOnline: false,
                              clientPassword: '',
                            };
                            const normalizedNewLead = normalizeLeadAssignment(newLead, data.users, data.teams);
                            setData(prev => ({ ...prev, leads: [...prev.leads, normalizedNewLead] }));
                            setManualLead({ firstName: '', lastName: '', email: '', phone: '', country: '', funnel: '', affiliate: '' });
                            showNotification('Lead added successfully!');
                            bulkImportLeads([normalizedNewLead]).catch(err => console.warn('Backend lead save failed:', err));
                          }}
                        >
                          ✓ Add Lead
                        </button>
                      </div>
                    </div>
                  )}

                  {leadUploadMode === 'csv' && (
                    <div>
                      <p style={{ color: '#848E9C', marginBottom: 12, fontSize: 14 }}>
                        Upload a CSV file with columns: <code>firstName, lastName, email, phone, country, funnel, affiliate</code>. One lead per row.
                      </p>
                      <div style={{ marginBottom: 16 }}>
                        <input
                          type="file"
                          accept=".csv,.txt"
                          style={{ color: '#EAECEF' }}
                          onChange={e => {
                            const file = e.target.files[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = (ev) => {
                              const text = ev.target.result;
                              const lines = text.split('\n').filter(l => l.trim());
                              if (lines.length < 2) { setUploadStatus('File appears empty or has no data rows.'); return; }
                              const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
                              const parsed = lines.slice(1).map(line => {
                                const vals = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
                                const obj = {};
                                headers.forEach((h, i) => { obj[h] = vals[i] || ''; });
                                return obj;
                              }).filter(r => r.email || r.phone);
                              setCsvPreview(parsed);
                              setUploadStatus(`Parsed ${parsed.length} leads from CSV.`);
                            };
                            reader.readAsText(file);
                          }}
                        />
                      </div>
                      {uploadStatus && <div style={{ color: csvPreview.length > 0 ? '#0ecb81' : '#f6465d', marginBottom: 12, fontSize: 14 }}>{uploadStatus}</div>}
                      {csvPreview.length > 0 && (
                        <div>
                          <div style={{ overflowX: 'auto', maxHeight: 200, marginBottom: 12 }}>
                            <table className="table" style={{ fontSize: 13 }}>
                              <thead>
                                <tr>
                                  {['firstName', 'lastName', 'email', 'phone', 'country'].map(h => <th key={h}>{h}</th>)}
                                </tr>
                              </thead>
                              <tbody>
                                {csvPreview.slice(0, 10).map((row, idx) => (
                                  <tr key={idx}>
                                    <td>{row.firstName || row.first_name || row['First Name'] || ''}</td>
                                    <td>{row.lastName || row.last_name || row['Last Name'] || ''}</td>
                                    <td>{row.email || row.Email || ''}</td>
                                    <td>{row.phone || row.Phone || ''}</td>
                                    <td>{row.country || row.Country || ''}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                            {csvPreview.length > 10 && <p style={{ color: '#848E9C', fontSize: 13 }}>…and {csvPreview.length - 10} more rows</p>}
                          </div>
                          <div className="super-admin-form-row" style={{ flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
                            <div className="super-admin-form-group">
                              <label>Assign all to Office</label>
                              <select className="super-admin-select" value={uploadOfficeId} onChange={e => setUploadOfficeId(e.target.value)}>
                                <option value="">No assignment</option>
                                {data.offices.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                              </select>
                            </div>
                            <div className="super-admin-form-group">
                              <label>Assign all to Team</label>
                              <select className="super-admin-select" value={uploadTeamId} onChange={e => setUploadTeamId(e.target.value)}>
                                <option value="">No assignment</option>
                                {data.teams.filter(t => !uploadOfficeId || t.officeId === uploadOfficeId).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                              </select>
                            </div>
                            <div className="super-admin-form-group">
                              <label>Assign all to Agent</label>
                              <select className="super-admin-select" value={uploadAgentId} onChange={e => setUploadAgentId(e.target.value)}>
                                <option value="">No assignment</option>
                                {data.users.filter(u => u.role === ROLE.AGENT && (!uploadTeamId || u.teamId === uploadTeamId)).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                              </select>
                            </div>
                          </div>
                          <button
                            className="super-admin-btn super-admin-btn-small"
                            onClick={() => {
                              const existingEmails = new Set(data.leads.map(l => l.email).filter(Boolean));
                              const existingPhones = new Set(data.leads.map(l => l.phone).filter(Boolean));
                              const deduped = csvPreview.filter(row => {
                                const email = row.email || row.Email || '';
                                const phone = row.phone || row.Phone || '';
                                if (email && existingEmails.has(email)) return false;
                                if (phone && existingPhones.has(phone)) return false;
                                return true;
                              });
                              const newLeads = deduped.map((row, i) => normalizeLeadAssignment({
                                id: `lead-csv-${Date.now()}-${i}`,
                                name: `${row.firstName || row.first_name || ''} ${row.lastName || row.last_name || ''}`.trim() || 'Unknown',
                                firstName: row.firstName || row.first_name || row['First Name'] || '',
                                lastName: row.lastName || row.last_name || row['Last Name'] || '',
                                email: row.email || row.Email || '',
                                phone: row.phone || row.Phone || '',
                                country: row.country || row.Country || '',
                                funnel: row.funnel || row.Funnel || '',
                                affiliate: row.affiliate || row.Affiliate || '',
                                stage: 'New',
                                assignedToOffice: uploadOfficeId || null,
                                assignedToTeam: uploadTeamId || null,
                                assignedToAgent: uploadAgentId || null,
                                assignedBy: 'Super Admin (CSV Import)',
                                registeredDate: new Date().toISOString().slice(0, 10),
                                commentHistory: [],
                                chatMessages: [],
                                isOnline: false,
                                clientPassword: '',
                              }, data.users, data.teams));
                              setData(prev => ({ ...prev, leads: [...prev.leads, ...newLeads] }));
                              const skipped = csvPreview.length - deduped.length;
                              setCsvPreview([]);
                              setUploadStatus('');
                              showNotification(`Imported ${newLeads.length} leads${skipped > 0 ? `, skipped ${skipped} duplicates` : ''}`);
                              bulkImportLeads(newLeads).catch(err => console.warn('Backend CSV import failed:', err));
                            }}
                          >
                            ✓ Import {csvPreview.length} Leads
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : activeTab === 'Balances' ? (
              <Balances />
            ) : activeTab === 'Transactions' ? (
              <Transactions />
            ) : activeTab === 'Card Management' ? (
              <CardManagement />
            ) : activeTab === 'Crypto Addresses' ? (
              <CryptoAddresses />
            ) : activeTab === 'Settings' ? (
              <Settings />
            ) : activeTab === 'Audit Log' ? (
              <AuditLog />
            ) : activeTab === 'Notifications' ? (
              <Notifications />
            ) : null}
            <NotificationToast ref={notificationRef} />
          </div>
        </div>
      </DataContext.Provider>
    </NotificationContext.Provider>
  );
}

function OfficeManagerPanel({ data, currentUser, assignTeamLeader, createTeamLeader, createAgent, setLeadAssignment, setUserLoginState, showNotification }) {
  const navigate = useNavigate();
  const [teamId, setTeamId] = useState('');
  const [leaderId, setLeaderId] = useState('');
  const [leadId, setLeadId] = useState('');
  const [newTeamName, setNewTeamName] = useState('');
  const [newLeaderName, setNewLeaderName] = useState('');
  const [newLeaderPassword, setNewLeaderPassword] = useState('');
  const [newTeamSize, setNewTeamSize] = useState('');
  const [newAgentName, setNewAgentName] = useState('');
  const [newAgentPassword, setNewAgentPassword] = useState('');
  const [newLeaderLink, setNewLeaderLink] = useState('');
  const [newAgentLink, setNewAgentLink] = useState('');
  // Collapsible sections state
  const [showLeadStatus, setShowLeadStatus] = useState(false);
  const [showTopTeams, setShowTopTeams] = useState(false);
  const [showAgentWorkload, setShowAgentWorkload] = useState(false);
  const [showTeamsOverview, setShowTeamsOverview] = useState(false);
  const [showTeamLeaders, setShowTeamLeaders] = useState(false);
  const [showAgents, setShowAgents] = useState(false);
  const [showLeadsManagement, setShowLeadsManagement] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState('');
  const teamsForOffice = data.teams.filter((t) => t.officeId === currentUser.officeId);
  const onlineTeamLeaders = data.users.filter((u) => u.role === ROLE.TEAM_LEADER && u.isLoggedIn && u.officeId === currentUser.officeId).length;

  const copyToClipboard = async (link) => {
    try {
      await navigator.clipboard.writeText(link);
      showNotification('Login link copied to clipboard');
    } catch {
      showNotification('Copy failed, please copy manually');
    }
  };

  // Calculate useful metrics and analytics
  const officeLeads = data.leads.filter((lead) => lead.assignedToOffice === currentUser.officeId);
  const teamLeaders = data.users.filter((u) => u.role === ROLE.TEAM_LEADER && u.officeId === currentUser.officeId);
  const agents = data.users.filter((u) => u.role === ROLE.AGENT && u.officeId === currentUser.officeId);
  
  // Lead status distribution
  const leadsByStatus = {};
  LEAD_STATUSES.forEach(status => {
    leadsByStatus[status] = officeLeads.filter((lead) => lead.stage === status).length;
  });
  
  // Team performance metrics
  const teamMetrics = teamsForOffice.map((team) => {
    const teamLeads = officeLeads.filter((lead) => lead.assignedToTeam === team.id);
    const teamAgents = agents.filter((u) => u.teamId === team.id);
    const leaderInfo = teamLeaders.find((l) => l.teamId === team.id);
    const depositsCount = teamLeads.filter((l) => l.stage === 'Deposit').length;
    return {
      id: team.id,
      name: team.name,
      leadCount: teamLeads.length,
      agentCount: teamAgents.length,
      leaderName: leaderInfo?.name || 'Unassigned',
      leaderOnline: leaderInfo?.isLoggedIn || false,
      capacity: (teamAgents.length / team.maxSize) * 100,
      depositsCount: depositsCount,
      conversionRate: teamLeads.length > 0 ? ((depositsCount / teamLeads.length) * 100).toFixed(1) : 0
    };
  });

  // Agent activity metrics
  const agentMetrics = agents.map((agent) => {
    const agentLeads = officeLeads.filter((lead) => lead.assignedToAgent === agent.id);
    return {
      id: agent.id,
      name: agent.name,
      leadCount: agentLeads.length,
      isOnline: agent.isLoggedIn,
      team: getTeamName(agent.teamId, data.teams)
    };
  });

  // Overall office metrics
  const totalLeads = officeLeads.length;
  const totalDeposits = officeLeads.filter((l) => l.stage === 'Deposit').length;
  const officeConversionRate = totalLeads > 0 ? ((totalDeposits / totalLeads) * 100).toFixed(1) : 0;
  const avgLeadsPerTeam = teamsForOffice.length > 0 ? (totalLeads / teamsForOffice.length).toFixed(0) : 0;
  const avgLeadsPerAgent = agents.length > 0 ? (totalLeads / agents.length).toFixed(0) : 0;
  
  // Identify teams needing attention
  const teamsNeedingAttention = teamMetrics.filter((t) => t.agentCount === 0 || !t.leaderOnline).sort((a, b) => b.leadCount - a.leadCount);

  return (
    <div style={{ width: '100%' }}>
      {/* Header Section */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h2 style={{ margin: '0 0 8px 0' }}>Office Manager</h2>
            <p style={{ margin: 0, color: '#a3adc0', fontSize: '0.95rem' }}>{getOfficeName(currentUser.officeId, data.offices)}</p>
          </div>
        </div>

        {/* Quick Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
          <div style={{ background: '#131d33', padding: 16, borderRadius: 12, border: '1px solid #1b2a45' }}>
            <div style={{ color: '#a3adc0', fontSize: '0.85rem', marginBottom: 8 }}>Teams</div>
            <div style={{ color: '#f3ba2f', fontSize: '1.8rem', fontWeight: 700 }}>{teamsForOffice.length}</div>
          </div>
          <div style={{ background: '#131d33', padding: 16, borderRadius: 12, border: '1px solid #1b2a45' }}>
            <div style={{ color: '#a3adc0', fontSize: '0.85rem', marginBottom: 8 }}>Team Leaders</div>
            <div style={{ color: '#f3ba2f', fontSize: '1.8rem', fontWeight: 700 }}>{data.users.filter((u) => u.role === ROLE.TEAM_LEADER && u.officeId === currentUser.officeId).length}</div>
            <div style={{ color: '#45d2a0', fontSize: '0.8rem', marginTop: 4 }}>🟢 {onlineTeamLeaders} Online</div>
          </div>
          <div style={{ background: '#131d33', padding: 16, borderRadius: 12, border: '1px solid #1b2a45' }}>
            <div style={{ color: '#a3adc0', fontSize: '0.85rem', marginBottom: 8 }}>Agents</div>
            <div style={{ color: '#f3ba2f', fontSize: '1.8rem', fontWeight: 700 }}>{data.users.filter((u) => u.role === ROLE.AGENT && u.officeId === currentUser.officeId).length}</div>
          </div>
          <div style={{ background: '#131d33', padding: 16, borderRadius: 12, border: '1px solid #1b2a45' }}>
            <div style={{ color: '#a3adc0', fontSize: '0.85rem', marginBottom: 8 }}>Leads</div>
            <div style={{ color: '#f3ba2f', fontSize: '1.8rem', fontWeight: 700 }}>{data.leads.filter((lead) => lead.assignedToOffice === currentUser.officeId).length}</div>
          </div>
        </div>
      </div>

      {/* Key Performance Indicators */}
      <div className="card" style={{ marginBottom: 24, background: 'linear-gradient(135deg, #131d33, #0f172a)', borderLeft: '4px solid #f3ba2f' }}>
        <h3 style={{ margin: '0 0 16px 0', color: '#f3ba2f' }}>📈 Performance Metrics</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
          <div style={{ padding: 12, background: '#0f1628', borderRadius: 8, border: '1px solid #1b2a45' }}>
            <div style={{ color: '#a3adc0', fontSize: '0.8rem', marginBottom: 6 }}>Office Conversion Rate</div>
            <div style={{ color: '#f3ba2f', fontSize: '1.6rem', fontWeight: 700 }}>{officeConversionRate}%</div>
            <div style={{ color: '#45d2a0', fontSize: '0.8rem', marginTop: 4 }}>{totalDeposits} / {totalLeads} leads</div>
          </div>
          <div style={{ padding: 12, background: '#0f1628', borderRadius: 8, border: '1px solid #1b2a45' }}>
            <div style={{ color: '#a3adc0', fontSize: '0.8rem', marginBottom: 6 }}>Avg Leads per Team</div>
            <div style={{ color: '#f3ba2f', fontSize: '1.6rem', fontWeight: 700 }}>{avgLeadsPerTeam}</div>
            <div style={{ color: '#a3adc0', fontSize: '0.8rem', marginTop: 4 }}>Total: {totalLeads}</div>
          </div>
          <div style={{ padding: 12, background: '#0f1628', borderRadius: 8, border: '1px solid #1b2a45' }}>
            <div style={{ color: '#a3adc0', fontSize: '0.8rem', marginBottom: 6 }}>Avg Leads per Agent</div>
            <div style={{ color: '#f3ba2f', fontSize: '1.6rem', fontWeight: 700 }}>{avgLeadsPerAgent}</div>
            <div style={{ color: '#a3adc0', fontSize: '0.8rem', marginTop: 4 }}>{agents.length} agents</div>
          </div>
          <div style={{ padding: 12, background: '#0f1628', borderRadius: 8, border: '1px solid #1b2a45' }}>
            <div style={{ color: '#a3adc0', fontSize: '0.8rem', marginBottom: 6 }}>Online Team Leaders</div>
            <div style={{ color: '#45d2a0', fontSize: '1.6rem', fontWeight: 700 }}>{onlineTeamLeaders} / {teamLeaders.length}</div>
            <div style={{ color: '#45d2a0', fontSize: '0.8rem', marginTop: 4 }}>🟢 {((onlineTeamLeaders / teamLeaders.length) * 100 || 0).toFixed(0)}%</div>
          </div>
        </div>
      </div>

      {/* Alerts & Warnings */}
      {teamsNeedingAttention.length > 0 && (
        <div className="card" style={{ marginBottom: 24, background: 'linear-gradient(135deg, #4a3a0530, #2a2a1f30)', border: '1px solid #ff6464' }}>
          <h3 style={{ margin: '0 0 16px 0', color: '#ff6464' }}>⚠️ Teams Needing Attention</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
            {teamsNeedingAttention.map((team) => (
              <div key={team.id} style={{ padding: 12, background: '#131d33', borderRadius: 8, border: '1px solid #ff6464', borderLeft: '3px solid #ff6464' }}>
                <div style={{ fontWeight: 700, marginBottom: 8, color: '#f5f6fb' }}>{team.name}</div>
                <div style={{ fontSize: '0.85rem', marginBottom: 6 }}>
                  {!team.leaderOnline && <div style={{ color: '#ff6464' }}>❌ Leader: {team.leaderName} ({team.leaderOnline ? 'Online' : 'Offline'})</div>}
                  {team.agentCount === 0 && <div style={{ color: '#ff6464' }}>❌ No agents assigned</div>}
                  <div style={{ color: '#a3adc0', marginTop: 4 }}>📊 Leads: {team.leadCount}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lead Status Distribution */}
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ margin: '0 0 16px 0', color: '#f3ba2f', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          📊 Lead Status Distribution
          <button onClick={() => setShowLeadStatus(!showLeadStatus)} style={{ padding: '4px 8px', background: '#1b2a45', color: '#f3ba2f', border: '1px solid #1b2a45', borderRadius: 4, fontSize: '0.8rem', cursor: 'pointer' }}>
            {showLeadStatus ? 'Hide' : 'Show'}
          </button>
        </h3>
        {showLeadStatus && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
            {Object.entries(leadsByStatus).filter(([_, count]) => count > 0).map(([status, count]) => {
              const statusColors = {
                'Deposit': '#45d2a0',
                'In Line': '#5da8ff',
                'New': '#67ce8f',
                'No Answer': '#ff6464',
                'Failed Deposit': '#ff6464',
                'Not Interested': '#f7a0a8',
              };
              const color = statusColors[status] || '#f3ba2f';
              return (
                <div key={status} style={{ padding: 12, background: '#131d33', borderRadius: 8, border: `1px solid ${color}20` }}>
                  <div style={{ color: '#a3adc0', fontSize: '0.85rem', marginBottom: 6 }}>{status}</div>
                  <div style={{ color: color, fontSize: '1.8rem', fontWeight: 700 }}>{count}</div>
                  <div style={{ color: '#a3adc0', fontSize: '0.75rem', marginTop: 4 }}>{totalLeads > 0 ? ((count / totalLeads) * 100).toFixed(0) : 0}%</div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Top Performing Teams */}
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ margin: '0 0 16px 0', color: '#f3ba2f', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          🏆 Top Performing Teams
          <button onClick={() => setShowTopTeams(!showTopTeams)} style={{ padding: '4px 8px', background: '#1b2a45', color: '#f3ba2f', border: '1px solid #1b2a45', borderRadius: 4, fontSize: '0.8rem', cursor: 'pointer' }}>
            {showTopTeams ? 'Hide' : 'Show'}
          </button>
        </h3>
        {showTopTeams && (
          teamMetrics.sort((a, b) => parseFloat(b.conversionRate) - parseFloat(a.conversionRate)).slice(0, 5).length === 0 ? (
            <p style={{ color: '#a3adc0' }}>No team data available yet.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12 }}>
              {teamMetrics.sort((a, b) => parseFloat(b.conversionRate) - parseFloat(a.conversionRate)).slice(0, 5).map((team, idx) => (
                <div key={team.id} style={{ padding: 14, background: '#131d33', borderRadius: 8, border: '1px solid #1b2a45', borderTop: `3px solid ${['#ffd700', '#c0c0c0', '#cd7f32', '#a3adc0', '#a3adc0'][idx]}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <div style={{ fontWeight: 700 }}>{idx + 1}. {team.name}</div>
                    <div style={{ fontSize: '1.2rem' }}>{['🥇', '🥈', '🥉', '', ''][idx]}</div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '0.85rem' }}>
                    <div>
                      <div style={{ color: '#a3adc0', fontSize: '0.8rem' }}>Conversion</div>
                      <div style={{ color: '#45d2a0', fontWeight: 700 }}>{team.conversionRate}%</div>
                    </div>
                    <div>
                      <div style={{ color: '#a3adc0', fontSize: '0.8rem' }}>Leads</div>
                      <div style={{ color: '#f3ba2f', fontWeight: 700 }}>{team.leadCount}</div>
                    </div>
                    <div>
                      <div style={{ color: '#a3adc0', fontSize: '0.8rem' }}>Agents</div>
                      <div style={{ color: '#f3ba2f' }}>{team.agentCount}/{teamMetrics.find(t => t.name === team.name.replace(/\d+/, ''))?.id ? 'X' : 8}</div>
                    </div>
                    <div>
                      <div style={{ color: '#a3adc0', fontSize: '0.8rem' }}>Deposits</div>
                      <div style={{ color: '#45d2a0', fontWeight: 700 }}>{team.depositsCount}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      {/* Agent Workload Distribution */}
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ margin: '0 0 16px 0', color: '#f3ba2f', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          🤖 Agent Workload
          <button onClick={() => setShowAgentWorkload(!showAgentWorkload)} style={{ padding: '4px 8px', background: '#1b2a45', color: '#f3ba2f', border: '1px solid #1b2a45', borderRadius: 4, fontSize: '0.8rem', cursor: 'pointer' }}>
            {showAgentWorkload ? 'Hide' : 'Show'}
          </button>
        </h3>
        {showAgentWorkload && (
          agentMetrics.length === 0 ? (
            <p style={{ color: '#a3adc0' }}>No agents yet.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #1b2a45', background: '#131d33' }}>
                    <th style={{ padding: 10, textAlign: 'left', color: '#a3adc0' }}>Agent</th>
                    <th style={{ padding: 10, textAlign: 'left', color: '#a3adc0' }}>Team</th>
                    <th style={{ padding: 10, textAlign: 'center', color: '#a3adc0' }}>Leads</th>
                    <th style={{ padding: 10, textAlign: 'center', color: '#a3adc0' }}>Status</th>
                    <th style={{ padding: 10, textAlign: 'center', color: '#a3adc0' }}>Workload</th>
                  </tr>
                </thead>
                <tbody>
                  {agentMetrics.sort((a, b) => b.leadCount - a.leadCount).map((agent) => (
                    <tr key={agent.id} style={{ borderBottom: '1px solid #1b2a45' }}>
                      <td style={{ padding: 10, color: '#f5f6fb' }}>{agent.name}</td>
                      <td style={{ padding: 10, color: '#a3adc0' }}>{agent.team}</td>
                      <td style={{ padding: 10, textAlign: 'center', color: '#f3ba2f', fontWeight: 700 }}>{agent.leadCount}</td>
                      <td style={{ padding: 10, textAlign: 'center' }}>
                        <span style={{ fontSize: '0.8rem', padding: '4px 8px', background: agent.isOnline ? '#45d2a0 ' : '#6b7280', color: '#0f1628', borderRadius: 12, fontWeight: 600 }}>
                          {agent.isOnline ? '🟢 Online' : '⚪ Offline'}
                        </span>
                      </td>
                      <td style={{ padding: 10, textAlign: 'center' }}>
                        <div style={{ background: '#0f1628', height: 6, borderRadius: 3, overflow: 'hidden' }}>
                          <div style={{ width: `${(agent.leadCount / avgLeadsPerAgent) * 100}%`, height: '100%', background: agent.leadCount > avgLeadsPerAgent * 1.5 ? '#ff6464' : agent.leadCount > avgLeadsPerAgent ? '#f8d463' : '#45d2a0', borderRadius: 3 }} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>

      {/* Main Grid Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 24, marginBottom: 24 }}>
        {/* Create Team Leader */}
        <div className="card">
          <h3 style={{ margin: '0 0 16px 0', color: '#f3ba2f' }}>➕ Create Team & Leader</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input placeholder="Team Name" value={newTeamName} onChange={(e) => setNewTeamName(e.target.value)} style={{ padding: '10px 12px', background: '#131d33', border: '1px solid #1b2a45', borderRadius: 8, color: '#f5f6fb' }}
              autoComplete="off" />
            <input placeholder="Team Size" type="number" min="1" value={newTeamSize} onChange={(e) => setNewTeamSize(e.target.value)} style={{ padding: '10px 12px', background: '#131d33', border: '1px solid #1b2a45', borderRadius: 8, color: '#f5f6fb' }}
              autoComplete="off" />
            <input placeholder="Leader Name" value={newLeaderName} onChange={(e) => setNewLeaderName(e.target.value)} style={{ padding: '10px 12px', background: '#131d33', border: '1px solid #1b2a45', borderRadius: 8, color: '#f5f6fb' }}
              autoComplete="new-password" />
            <input placeholder="Leader Password" type="password" value={newLeaderPassword} onChange={(e) => setNewLeaderPassword(e.target.value)} style={{ padding: '10px 12px', background: '#131d33', border: '1px solid #1b2a45', borderRadius: 8, color: '#f5f6fb' }}
              autoComplete="new-password" />
            <button disabled={!newTeamName || !newTeamSize || !newLeaderName || !newLeaderPassword} onClick={() => {
              const managerResult = createTeamLeader(currentUser.officeId, newTeamName, newLeaderName, newLeaderPassword, newTeamSize);
              if (managerResult?.loginLink) setNewLeaderLink(managerResult.loginLink);
              setNewTeamName(''); setNewTeamSize(''); setNewLeaderName(''); setNewLeaderPassword('');
            }} style={{ padding: '12px 16px', background: '#f3ba2f', color: '#0f1628', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>Create</button>
            {newLeaderLink && (
              <div style={{ background: '#131d33', padding: 12, borderRadius: 8, border: '1px solid #45d2a0' }}>
                <div style={{ fontSize: '0.8rem', color: '#a3adc0', marginBottom: 6 }}>✅ Leader Link Created:</div>
                <input value={newLeaderLink} readOnly style={{ width: '100%', padding: '8px', background: '#0f1628', border: '1px solid #1b2a45', borderRadius: 4, color: '#f5f6fb', fontSize: '0.85rem', marginBottom: 8 }} />
                <button className="copy-btn" onClick={() => copyToClipboard(newLeaderLink)} style={{ width: '100%', padding: '8px', background: '#45d2a0', color: '#0f1628', border: 'none', borderRadius: 4, fontWeight: 600, cursor: 'pointer' }}>📋 Copy Link</button>
              </div>
            )}
          </div>
        </div>

        {/* Create Agent */}
        <div className="card">
          <h3 style={{ margin: '0 0 16px 0', color: '#f3ba2f' }}>➕ Create Agent</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <select value={teamId} onChange={(e) => setTeamId(e.target.value)} style={{ padding: '10px 12px', background: '#131d33', border: '1px solid #1b2a45', borderRadius: 8, color: '#f5f6fb' }}>
              <option value="">Select Team</option>
              {teamsForOffice.map((team) => <option key={team.id} value={team.id}>{team.name} ({getTeamAgentCount(team.id, data.users)}/{team.maxSize})</option>)}
            </select>
            <input placeholder="Agent Name" value={newAgentName} onChange={(e) => setNewAgentName(e.target.value)} style={{ padding: '10px 12px', background: '#131d33', border: '1px solid #1b2a45', borderRadius: 8, color: '#f5f6fb' }}
              autoComplete="new-password" />
            <input placeholder="Agent Password" type="password" value={newAgentPassword} onChange={(e) => setNewAgentPassword(e.target.value)} style={{ padding: '10px 12px', background: '#131d33', border: '1px solid #1b2a45', borderRadius: 8, color: '#f5f6fb' }}
              autoComplete="new-password" />
            <button disabled={!teamId || !newAgentName || !newAgentPassword} onClick={() => {
              const agentResult = createAgent(teamId, newAgentName, newAgentPassword);
              if (agentResult?.loginLink) setNewAgentLink(agentResult.loginLink);
              setNewAgentName(''); setNewAgentPassword('');
            }} style={{ padding: '12px 16px', background: '#f3ba2f', color: '#0f1628', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>Create & Assign</button>
            {newAgentLink && (
              <div style={{ background: '#131d33', padding: 12, borderRadius: 8, border: '1px solid #45d2a0' }}>
                <div style={{ fontSize: '0.8rem', color: '#a3adc0', marginBottom: 6 }}>✅ Agent Link Created:</div>
                <input value={newAgentLink} readOnly style={{ width: '100%', padding: '8px', background: '#0f1628', border: '1px solid #1b2a45', borderRadius: 4, color: '#f5f6fb', fontSize: '0.85rem', marginBottom: 8 }} />
                <button className="copy-btn" onClick={() => copyToClipboard(newAgentLink)} style={{ width: '100%', padding: '8px', background: '#45d2a0', color: '#0f1628', border: 'none', borderRadius: 4, fontWeight: 600, cursor: 'pointer' }}>📋 Copy Link</button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Teams Summary */}
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ margin: '0 0 16px 0', color: '#f3ba2f', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          📊 Teams Overview
          <button onClick={() => setShowTeamsOverview(!showTeamsOverview)} style={{ padding: '4px 8px', background: '#1b2a45', color: '#f3ba2f', border: '1px solid #1b2a45', borderRadius: 4, fontSize: '0.8rem', cursor: 'pointer' }}>
            {showTeamsOverview ? 'Hide' : 'Show'}
          </button>
        </h3>
        {showTeamsOverview && (
          teamsForOffice.length === 0 ? (
            <p style={{ color: '#a3adc0' }}>No teams yet. Create one above to get started.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 12 }}>
              {teamsForOffice.map((team) => {
                const used = getTeamAgentCount(team.id, data.users);
                const percentage = Math.round((used / (team.maxSize || 1)) * 100);
                const leader = data.users.find((u) => u.id === team.leaderId);
                return (
                  <div key={team.id} style={{ background: '#131d33', padding: 16, borderRadius: 12, border: '1px solid #1b2a45' }}>
                    <div style={{ fontWeight: 700, marginBottom: 8 }}>{team.name}</div>
                    <div style={{ fontSize: '0.85rem', color: '#a3adc0', marginBottom: 4 }}>Agents: {used}/{team.maxSize}</div>
                    <div style={{ background: '#0f1628', height: 6, borderRadius: 3, overflow: 'hidden', marginBottom: 8 }}>
                      <div style={{ width: `${percentage}%`, height: '100%', background: percentage >= 90 ? '#ff6464' : percentage >= 70 ? '#f8d463' : '#45d2a0', borderRadius: 3 }} />
                    </div>
                    <div style={{ fontSize: '0.8rem', color: percentage >= 90 ? '#ff6464' : percentage >= 70 ? '#f8d463' : '#45d2a0' }}>{percentage}% Capacity</div>
                    {leader && <div style={{ fontSize: '0.8rem', color: '#a3adc0', marginTop: 8 }}>Leader: {leader.name}</div>}
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>

      {/* Team Leaders */}
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ margin: '0 0 16px 0', color: '#f3ba2f', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          👥 Team Leaders
          <button onClick={() => setShowTeamLeaders(!showTeamLeaders)} style={{ padding: '4px 8px', background: '#1b2a45', color: '#f3ba2f', border: '1px solid #1b2a45', borderRadius: 4, fontSize: '0.8rem', cursor: 'pointer' }}>
            {showTeamLeaders ? 'Hide' : 'Show'}
          </button>
        </h3>
        {showTeamLeaders && (
          data.users.filter((u) => u.role === ROLE.TEAM_LEADER && u.officeId === currentUser.officeId).length === 0 ? (
            <p style={{ color: '#a3adc0' }}>No team leaders yet.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
              {data.users.filter((u) => u.role === ROLE.TEAM_LEADER && u.officeId === currentUser.officeId).map((leader) => (
                <div key={leader.id} style={{ background: '#131d33', padding: 16, borderRadius: 12, border: '1px solid #1b2a45' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <div style={{ fontWeight: 700 }}>{leader.name}</div>
                    <div style={{ fontSize: '0.8rem', padding: '4px 8px', background: leader.isLoggedIn ? '#45d2a0' : '#6b7280', color: '#0f1628', borderRadius: 12, fontWeight: 600 }}>
                      {leader.isLoggedIn ? '🟢 Online' : '⚪ Offline'}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#a3adc0', marginBottom: 12 }}>{leader.email}</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button onClick={() => navigate(`/admin/team-leader/${leader.id}`)} style={{ flex: 1, padding: '8px 12px', background: '#f3ba2f', color: '#0f1628', border: 'none', borderRadius: 6, fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}>Impersonate</button>
                    <button onClick={() => setUserLoginState(leader.id, !leader.isLoggedIn)} style={{ flex: 1, padding: '8px 12px', background: '#1b2a45', color: '#f3ba2f', border: '1px solid #1b2a45', borderRadius: 6, fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}>{leader.isLoggedIn ? 'Set Offline' : 'Set Online'}</button>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      {/* Agents */}
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ margin: '0 0 16px 0', color: '#f3ba2f', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          🤖 Agents
          <button onClick={() => setShowAgents(!showAgents)} style={{ padding: '4px 8px', background: '#1b2a45', color: '#f3ba2f', border: '1px solid #1b2a45', borderRadius: 4, fontSize: '0.8rem', cursor: 'pointer' }}>
            {showAgents ? 'Hide' : 'Show'}
          </button>
        </h3>
        {showAgents && (
          data.users.filter((u) => u.role === ROLE.AGENT && u.officeId === currentUser.officeId).length === 0 ? (
            <p style={{ color: '#a3adc0' }}>No agents yet.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #1b2a45' }}>
                    <th style={{ padding: 12, textAlign: 'left', color: '#a3adc0', fontWeight: 600 }}>Agent Name</th>
                    <th style={{ padding: 12, textAlign: 'left', color: '#a3adc0', fontWeight: 600 }}>Team</th>
                    <th style={{ padding: 12, textAlign: 'left', color: '#a3adc0', fontWeight: 600 }}>Status</th>
                    <th style={{ padding: 12, textAlign: 'left', color: '#a3adc0', fontWeight: 600 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.users.filter((u) => u.role === ROLE.AGENT && u.officeId === currentUser.officeId).map((agent) => (
                    <tr key={agent.id} style={{ borderBottom: '1px solid #1b2a45' }}>
                      <td style={{ padding: 12, color: '#f5f6fb' }}>{agent.name}</td>
                      <td style={{ padding: 12, color: '#a3adc0' }}>{getTeamName(agent.teamId, data.teams)}</td>
                      <td style={{ padding: 12 }}>
                        <span style={{ fontSize: '0.85rem', padding: '4px 8px', background: agent.isLoggedIn ? '#45d2a0' : '#6b7280', color: '#0f1628', borderRadius: 12, fontWeight: 600 }}>
                          {agent.isLoggedIn ? '🟢 Online' : '⚪ Offline'}
                        </span>
                      </td>
                      <td style={{ padding: 12 }}>
                        <button onClick={() => setUserLoginState(agent.id, !agent.isLoggedIn)} style={{ padding: '6px 10px', background: '#1b2a45', color: '#f3ba2f', border: '1px solid #1b2a45', borderRadius: 4, fontSize: '0.8rem', cursor: 'pointer', marginRight: 4 }}>
                          {agent.isLoggedIn ? 'Offline' : 'Online'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>

      {/* Leads Management */}
      <div className="card">
        <h3 style={{ margin: '0 0 16px 0', color: '#f3ba2f', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          📋 Assign Leads
          <button onClick={() => setShowLeadsManagement(!showLeadsManagement)} style={{ padding: '4px 8px', background: '#1b2a45', color: '#f3ba2f', border: '1px solid #1b2a45', borderRadius: 4, fontSize: '0.8rem', cursor: 'pointer' }}>
            {showLeadsManagement ? 'Hide' : 'Show'}
          </button>
        </h3>
        {showLeadsManagement && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 16 }}>
              <select value={leadId} onChange={(e) => setLeadId(e.target.value)} style={{ padding: '10px 12px', background: '#131d33', border: '1px solid #1b2a45', borderRadius: 8, color: '#f5f6fb' }}>
                <option value="">Select Lead</option>
                {data.leads.filter((lead) => lead.assignedToOffice === currentUser.officeId).map((lead) => <option key={lead.id} value={lead.id}>{lead.name}</option>)}
              </select>
              <select value={teamId} onChange={(e) => setTeamId(e.target.value)} style={{ padding: '10px 12px', background: '#131d33', border: '1px solid #1b2a45', borderRadius: 8, color: '#f5f6fb' }}>
                <option value="">Select Team</option>
                {teamsForOffice.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
              </select>
              <button disabled={!leadId || !teamId} onClick={() => { setLeadAssignment({ leadId, officeId: currentUser.officeId, teamId, agentId: null }); setLeadId(''); setTeamId(''); }} style={{ padding: '10px 16px', background: '#f3ba2f', color: '#0f1628', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>Assign to Team</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 16 }}>
              <select value={leadId} onChange={(e) => setLeadId(e.target.value)} style={{ padding: '10px 12px', background: '#131d33', border: '1px solid #1b2a45', borderRadius: 8, color: '#f5f6fb' }}>
                <option value="">Select Lead</option>
                {data.leads.filter((lead) => lead.assignedToOffice === currentUser.officeId).map((lead) => <option key={lead.id} value={lead.id}>{lead.name}</option>)}
              </select>
              <select value={selectedAgent} onChange={(e) => setSelectedAgent(e.target.value)} style={{ padding: '10px 12px', background: '#131d33', border: '1px solid #1b2a45', borderRadius: 8, color: '#f5f6fb' }}>
                <option value="">Select Agent</option>
                {agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name} ({getTeamName(agent.teamId, data.teams)})</option>)}
              </select>
              <button disabled={!leadId || !selectedAgent} onClick={() => { 
                const agent = agents.find(a => a.id === selectedAgent);
                if (agent) {
                  setLeadAssignment({ leadId, officeId: currentUser.officeId, teamId: agent.teamId, agentId: selectedAgent }); 
                  setLeadId(''); 
                  setSelectedAgent(''); 
                }
              }} style={{ padding: '10px 16px', background: '#45d2a0', color: '#0f1628', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>Assign to Agent</button>
            </div>

            {/* Leads Table */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #1b2a45', background: '#131d33' }}>
                    <th style={{ padding: 12, textAlign: 'left', color: '#a3adc0', fontWeight: 600 }}>Lead</th>
                    <th style={{ padding: 12, textAlign: 'left', color: '#a3adc0', fontWeight: 600 }}>Team</th>
                    <th style={{ padding: 12, textAlign: 'left', color: '#a3adc0', fontWeight: 600 }}>Agent</th>
                  </tr>
                </thead>
                <tbody>
                  {data.leads.filter((lead) => lead.assignedToOffice === currentUser.officeId).slice(0, 20).map((lead) => (
                    <tr key={lead.id} style={{ borderBottom: '1px solid #1b2a45' }}>
                      <td style={{ padding: 12, color: '#f5f6fb' }}>{lead.name}</td>
                      <td style={{ padding: 12, color: '#a3adc0' }}>{getTeamName(lead.assignedToTeam, data.teams)}</td>
                      <td style={{ padding: 12, color: '#a3adc0' }}>{getUserName(lead.assignedToAgent, data.users)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {data.leads.filter((lead) => lead.assignedToOffice === currentUser.officeId).length > 20 && (
                <div style={{ padding: 12, textAlign: 'center', color: '#a3adc0', fontSize: '0.85rem' }}>
                  Showing 20 of {data.leads.filter((lead) => lead.assignedToOffice === currentUser.officeId).length} leads
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function TeamLeaderPanel({ data, currentUser, setLeadAssignment, setUserLoginState, showNotification }) {
  const navigate = useNavigate();
  const [agentId, setAgentId] = useState('');
  const [leadId, setLeadId] = useState('');
  const [bulkAgentId, setBulkAgentId] = useState('');
  const [bulkSelectedLeads, setBulkSelectedLeads] = useState([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCountry, setFilterCountry] = useState('');
  const [filterFunnel, setFilterFunnel] = useState('');
  const [filterAffiliate, setFilterAffiliate] = useState('');
  const [filterLastComment, setFilterLastComment] = useState('');
  const [filterRegistered, setFilterRegistered] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortColumn, setSortColumn] = useState('name');
  const [sortDirection, setSortDirection] = useState('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [activeTab, setActiveTab] = useState('agents');
  // Agent activity analysis filters
  const [activityDateFrom, setActivityDateFrom] = useState('');
  const [activityDateTo, setActivityDateTo] = useState('');
  const [minComments, setMinComments] = useState('');
  const [maxComments, setMaxComments] = useState('');
  const [contactStatusFilter, setContactStatusFilter] = useState('all'); // all, contacted, not-contacted
  const [compactTable, setCompactTable] = useState(false);
  // Enhanced agent management state
  const [agentSearchQuery, setAgentSearchQuery] = useState('');
  const [agentSortBy, setAgentSortBy] = useState('name');
  const [agentSortDirection, setAgentSortDirection] = useState('asc');
  const [agentFilterStatus, setAgentFilterStatus] = useState('all'); // all, online, offline
  const [agentFilterWorkload, setAgentFilterWorkload] = useState('all'); // all, low, medium, high
  const [agentFilterPerformance, setAgentFilterPerformance] = useState('all'); // all, high, medium, low
  const [selectedAgents, setSelectedAgents] = useState([]);
  const [showAgentDetails, setShowAgentDetails] = useState(null);
  const [agentGoals, setAgentGoals] = useState({});
  const [agentNotes, setAgentNotes] = useState({});
  const [reassignModal, setReassignModal] = useState({ show: false, agentId: null, leads: [] });
  const [reassignSelectedLeadIds, setReassignSelectedLeadIds] = useState([]);
  const [reassignFromAgent, setReassignFromAgent] = useState('');
  const [reassignToAgent, setReassignToAgent] = useState('');
  const [communicationModal, setCommunicationModal] = useState({ show: false, agentId: null, type: 'message' });
  const [performanceReviewModal, setPerformanceReviewModal] = useState({ show: false, agentId: null });
  const [scheduleModal, setScheduleModal] = useState({ show: false, agentId: null });
  // View mode and UI state
  const [agentViewMode, setAgentViewMode] = useState('compact'); // compact, detailed, list
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [openActionMenu, setOpenActionMenu] = useState(null);
  // Global search functionality
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [globalSearchResults, setGlobalSearchResults] = useState([]);
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);
  const teamAgents = data.users.filter((u) => u.role === ROLE.AGENT && u.teamId === currentUser.teamId);

  // Enhanced modal effects
  useEffect(() => {
    if (communicationModal.show) {
      // Character counter and preview for communication modal
      const handleMessageInput = () => {
        const textarea = document.getElementById('messageContent');
        const charCount = document.getElementById('charCount');
        const preview = document.getElementById('messagePreview');
        const messageType = document.getElementById('messageType');

        if (textarea && charCount) {
          const count = textarea.value.length;
          charCount.textContent = count;
          charCount.style.color = count > 900 ? '#ef4444' : count > 800 ? '#f59e0b' : 'var(--muted)';
        }

        if (textarea && preview && messageType) {
          const typeIcons = {
            'message': '💬',
            'announcement': '📢',
            'reminder': '⏰',
            'performance': '📊',
            'training': '🎓'
          };

          const typeText = messageType.options[messageType.selectedIndex]?.text || 'Message';
          const content = textarea.value.trim();

          if (content) {
            preview.innerHTML = `
              <div style="font-weight: 600; color: var(--accent); margin-bottom: 8px;">
                ${typeIcons[messageType.value] || '💬'} ${typeText}
              </div>
              <div style="color: var(--text); line-height: 1.5;">
                ${content.replace(/\n/g, '<br>')}
              </div>
            `;
            preview.style.fontStyle = 'normal';
          } else {
            preview.textContent = 'Preview will appear here as you type...';
            preview.style.fontStyle = 'italic';
          }
        }
      };

      // Add event listeners with a small delay to ensure DOM is ready
      setTimeout(() => {
        document.getElementById('messageContent')?.addEventListener('input', handleMessageInput);
        document.getElementById('messageType')?.addEventListener('change', handleMessageInput);
        handleMessageInput(); // Initial call
      }, 100);

      // Cleanup
      return () => {
        document.getElementById('messageContent')?.removeEventListener('input', handleMessageInput);
        document.getElementById('messageType')?.removeEventListener('change', handleMessageInput);
      };
    }
  }, [communicationModal.show]);
  const onlineAgents = teamAgents.filter((a) => a.isLoggedIn).length;
  const teamLeads = data.leads.filter((lead) => lead.assignedToTeam === currentUser.teamId);

  // Global search function
  const performGlobalSearch = (query) => {
    if (!query.trim()) {
      setGlobalSearchResults([]);
      return;
    }

    const lowerQuery = query.toLowerCase().trim();
    const results = teamLeads.filter((lead) => {
      return (
        lead.id.toString().toLowerCase().includes(lowerQuery) ||
        lead.firstName.toLowerCase().includes(lowerQuery) ||
        lead.lastName.toLowerCase().includes(lowerQuery) ||
        `${lead.firstName} ${lead.lastName}`.toLowerCase().includes(lowerQuery) ||
        lead.email.toLowerCase().includes(lowerQuery) ||
        lead.phone.toLowerCase().includes(lowerQuery)
      );
    }).map((lead) => ({
      ...lead,
      agentName: getUserName(lead.assignedToAgent, data.users),
      fullName: `${lead.firstName} ${lead.lastName}`
    }));

    setGlobalSearchResults(results);
  };

  // Effect to perform search when query changes
  useEffect(() => {
    performGlobalSearch(globalSearchQuery);
  }, [globalSearchQuery, teamLeads]);

  // Compute agent stats with enhanced analytics
  const agentStats = teamAgents.map((agent) => {
    const agentLeads = teamLeads.filter((lead) => lead.assignedToAgent === agent.id);
    const deposits = agentLeads.filter((lead) => lead.depositRecord && ['Deposit', 'Failed Deposit'].includes(lead.depositRecord.status));
    const successfulDeposits = deposits.filter((lead) => lead.depositRecord.status === 'Deposit');
    const contactedLeads = agentLeads.filter((lead) => lead.commentHistory && lead.commentHistory.length > 0);
    const allComments = agentLeads.flatMap((lead) => lead.commentHistory || []);
    const agentComments = allComments.filter((comment) => comment.by === agent.name);

    // Calculate activity metrics
    const today = new Date().toISOString().split('T')[0];
    const todaysComments = agentComments.filter((comment) => comment.date === today);
    const recentComments = agentComments.filter((comment) => {
      const commentDate = new Date(comment.date);
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return commentDate >= weekAgo;
    });

    // Lead stage distribution
    const stageStats = {
      new: agentLeads.filter(l => normalizeStage(l.stage) === 'New').length,
      contacted: agentLeads.filter(l => normalizeStage(l.stage) === 'In Line').length,
      qualified: agentLeads.filter(l => ['Qualified', 'Deposit', 'Failed Deposit'].includes(l.stage)).length,
      closed: agentLeads.filter(l => ['Deposit', 'Failed Deposit'].includes(l.stage)).length,
    };

    // Performance trends (mock data for now)
    const performanceTrend = Math.random() > 0.5 ? 'up' : Math.random() > 0.3 ? 'down' : 'stable';

    return {
      ...agent,
      totalLeads: agentLeads.length,
      deposits: deposits.length,
      successfulDeposits: successfulDeposits.length,
      conversionRate: agentLeads.length > 0 ? ((successfulDeposits.length / agentLeads.length) * 100).toFixed(1) : 0,
      contactedLeads: contactedLeads.length,
      contactRate: agentLeads.length > 0 ? ((contactedLeads.length / agentLeads.length) * 100).toFixed(1) : 0,
      totalComments: agentComments.length,
      todaysComments: todaysComments.length,
      recentComments: recentComments.length,
      avgCommentsPerLead: contactedLeads.length > 0 ? (agentComments.length / contactedLeads.length).toFixed(1) : 0,
      stageStats,
      performanceTrend,
      lastActivity: agentComments.length > 0 ? agentComments[agentComments.length - 1].date : 'Never',
      workloadLevel: agentLeads.length > 20 ? 'high' : agentLeads.length > 10 ? 'medium' : 'low',
    };
  });

  // Compute agent activity analysis
  const agentActivityStats = teamAgents.map((agent) => {
    const agentLeads = teamLeads.filter((lead) => lead.assignedToAgent === agent.id);
    const contactedLeads = agentLeads.filter((lead) => lead.commentHistory && lead.commentHistory.length > 0);
    const allComments = agentLeads.flatMap((lead) => lead.commentHistory || []);
    const agentComments = allComments.filter((comment) => comment.by === agent.name);

    // Comments by date range
    const commentsInRange = agentComments.filter((comment) => {
      if (!activityDateFrom && !activityDateTo) return true;
      const commentDate = new Date(comment.date);
      const fromDate = activityDateFrom ? new Date(activityDateFrom) : new Date('1900-01-01');
      const toDate = activityDateTo ? new Date(activityDateTo) : new Date('2100-01-01');
      return commentDate >= fromDate && commentDate <= toDate;
    });

    // Today's comments
    const today = new Date().toISOString().split('T')[0];
    const todaysComments = agentComments.filter((comment) => comment.date === today);

    return {
      ...agent,
      totalLeads: agentLeads.length,
      contactedLeads: contactedLeads.length,
      contactRate: agentLeads.length > 0 ? ((contactedLeads.length / agentLeads.length) * 100).toFixed(1) : 0,
      totalComments: agentComments.length,
      commentsInRange: commentsInRange.length,
      todaysComments: todaysComments.length,
      avgCommentsPerLead: contactedLeads.length > 0 ? (agentComments.length / contactedLeads.length).toFixed(1) : 0,
    };
  });
  const filteredTeamLeads = teamLeads.filter((lead) => {
    const stage = normalizeStage(lead.stage);
    const lowerQuery = searchQuery.toLowerCase();
    if (filterStatus && stage !== filterStatus) return false;
    if (filterCountry && lead.country !== filterCountry) return false;
    if (filterFunnel && (lead.funnel || '') !== filterFunnel) return false;
    if (filterAffiliate && (lead.affiliate || '') !== filterAffiliate) return false;
    if (filterLastComment && (lead.lastCommentDate || '') !== filterLastComment) return false;
    if (filterRegistered && (lead.registeredDate || '') !== filterRegistered) return false;
    if (searchQuery && !(
      lead.firstName.toLowerCase().includes(lowerQuery) ||
      lead.lastName.toLowerCase().includes(lowerQuery) ||
      lead.phone.toLowerCase().includes(lowerQuery) ||
      lead.email.toLowerCase().includes(lowerQuery)
    )) return false;

    // Agent activity filters
    const leadComments = lead.commentHistory || [];
    const commentCount = leadComments.length;
    if (contactStatusFilter === 'contacted' && commentCount === 0) return false;
    if (contactStatusFilter === 'not-contacted' && commentCount > 0) return false;
    if (minComments && commentCount < parseInt(minComments)) return false;
    if (maxComments && commentCount > parseInt(maxComments)) return false;

    // Date range filter for comments
    if (activityDateFrom || activityDateTo) {
      const hasCommentsInRange = leadComments.some((comment) => {
        const commentDate = new Date(comment.date);
        const fromDate = activityDateFrom ? new Date(activityDateFrom) : new Date('1900-01-01');
        const toDate = activityDateTo ? new Date(activityDateTo) : new Date('2100-01-01');
        return commentDate >= fromDate && commentDate <= toDate;
      });
      if (!hasCommentsInRange) return false;
    }

    return true;
  }).sort((a, b) => {
    let aVal, bVal;
    switch (sortColumn) {
      case 'name': aVal = `${a.firstName} ${a.lastName}`; bVal = `${b.firstName} ${b.lastName}`; break;
      case 'agent': aVal = getUserName(a.assignedToAgent, data.users) || ''; bVal = getUserName(b.assignedToAgent, data.users) || ''; break;
      case 'stage': aVal = normalizeStage(a.stage); bVal = normalizeStage(b.stage); break;
      case 'country': aVal = a.country; bVal = b.country; break;
      case 'funnel': aVal = a.funnel || ''; bVal = b.funnel || ''; break;
      case 'lastComment': aVal = a.lastCommentDate || ''; bVal = b.lastCommentDate || ''; break;
      case 'registered': aVal = a.registeredDate || ''; bVal = b.registeredDate || ''; break;
      case 'comments': aVal = a.commentHistory ? a.commentHistory.length : 0; bVal = b.commentHistory ? b.commentHistory.length : 0; break;
      default: return 0;
    }
    if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });
  const totalFiltered = filteredTeamLeads.length;
  const paginatedLeads = filteredTeamLeads.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.ceil(totalFiltered / pageSize);
  const filteredLeadIds = filteredTeamLeads.map((lead) => lead.id);

  const toggleLeadSelection = (leadIdToToggle) => {
    setBulkSelectedLeads((prev) =>
      prev.includes(leadIdToToggle)
        ? prev.filter((id) => id !== leadIdToToggle)
        : [...prev, leadIdToToggle]
    );
  };

  const handleSelectAllLeads = (checked) => {
    setBulkSelectedLeads(checked ? filteredLeadIds : []);
  };

  const handleBulkAssign = () => {
    if (!bulkAgentId) {
      showNotification('Please choose an agent for bulk assignment.');
      return;
    }
    if (bulkSelectedLeads.length === 0) {
      showNotification('Please select at least one lead to assign.');
      return;
    }
    bulkSelectedLeads.forEach((selectedLeadId) => {
      setLeadAssignment({ leadId: selectedLeadId, officeId: currentUser.officeId, teamId: currentUser.teamId, agentId: bulkAgentId });
    });
    showNotification(`Assigned ${bulkSelectedLeads.length} leads to agent.`);
    setBulkSelectedLeads([]);
    setBulkAgentId('');
  };

  const handleShuffleLeads = () => {
    if (teamAgents.length === 0) {
      showNotification('No team agents available to shuffle leads.');
      return;
    }
    const agentIds = teamAgents.map((agent) => agent.id);
    teamLeads.forEach((lead, index) => {
      const assignedAgentId = agentIds[index % agentIds.length];
      setLeadAssignment({ leadId: lead.id, officeId: currentUser.officeId, teamId: currentUser.teamId, agentId: assignedAgentId });
    });
    showNotification('Leads shuffled across team agents.');
  };

  const handleBulkSetAgentsOnline = (online) => {
    teamAgents.forEach((agent) => {
      setUserLoginState(agent.id, online);
    });
    showNotification(`All agents set ${online ? 'online' : 'offline'}.`);
  };

  // Enhanced Agent Management Functions
  const handleAgentSearch = (query) => {
    setAgentSearchQuery(query);
  };

  const handleAgentSort = (column) => {
    if (agentSortBy === column) {
      setAgentSortDirection(agentSortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setAgentSortBy(column);
      setAgentSortDirection('asc');
    }
  };

  const handleAgentFilter = (type, value) => {
    switch (type) {
      case 'status':
        setAgentFilterStatus(value);
        break;
      case 'workload':
        setAgentFilterWorkload(value);
        break;
      case 'performance':
        setAgentFilterPerformance(value);
        break;
    }
  };

  const handleAgentSelection = (agentId, selected) => {
    if (selected) {
      setSelectedAgents([...selectedAgents, agentId]);
    } else {
      setSelectedAgents(selectedAgents.filter(id => id !== agentId));
    }
  };

  const handleBulkAgentAction = (action) => {
    if (selectedAgents.length === 0) {
      showNotification('Please select at least one agent.');
      return;
    }

    switch (action) {
      case 'setOnline':
        selectedAgents.forEach(agentId => setUserLoginState(agentId, true));
        showNotification(`${selectedAgents.length} agents set online.`);
        break;
      case 'setOffline':
        selectedAgents.forEach(agentId => setUserLoginState(agentId, false));
        showNotification(`${selectedAgents.length} agents set offline.`);
        break;
      case 'sendMessage':
        setCommunicationModal({ show: true, agentId: null, type: 'bulk' });
        break;
    }
    setSelectedAgents([]);
  };

  const handleReassignLeads = (fromAgentId, toAgentId, leadIds) => {
    if (!fromAgentId || !toAgentId) {
      showNotification('Choose source and target agents.');
      return;
    }
    if (fromAgentId === toAgentId) {
      showNotification('Source and target cannot be the same agent.');
      return;
    }
    const uniqueIds = [...new Set(leadIds)];
    const validatedLeadIds = uniqueIds.filter((id) => {
      const lead = teamLeads.find((l) => l.id === id);
      return lead && lead.assignedToAgent === fromAgentId;
    });

    if (validatedLeadIds.length === 0) {
      showNotification('No leads selected from the source agent to reassign.');
      return;
    }

    validatedLeadIds.forEach((leadId) => {
      setLeadAssignment({ leadId, officeId: currentUser.officeId, teamId: currentUser.teamId, agentId: toAgentId });
    });

    setReassignModal({ show: false, agentId: null, leads: [] });
    setReassignSelectedLeadIds([]);
    setReassignFromAgent('');
    setReassignToAgent('');

    showNotification(`${validatedLeadIds.length} leads reassigned to ${getUserName(toAgentId, data.users)}.`);
  };

  const handleSetAgentGoal = (agentId, goalType, target) => {
    setAgentGoals({
      ...agentGoals,
      [agentId]: {
        ...agentGoals[agentId],
        [goalType]: target
      }
    });
    showNotification(`Goal set for agent.`);
  };

  const handleAddAgentNote = (agentId, note) => {
    const currentNotes = agentNotes[agentId] || [];
    setAgentNotes({
      ...agentNotes,
      [agentId]: [...currentNotes, { text: note, date: new Date().toISOString().split('T')[0], by: currentUser.name }]
    });
    showNotification('Note added to agent profile.');
  };

  const handleSendMessage = (agentId, message, type = 'message') => {
    showNotification(`${type === 'message' ? 'Message' : 'Announcement'} sent to agent.`);
    setCommunicationModal({ show: false, agentId: null, type: 'message' });
  };

  const handleScheduleReview = (agentId, reviewDate, reviewType) => {
    showNotification(`Performance review scheduled for ${reviewDate}.`);
    setPerformanceReviewModal({ show: false, agentId: null });
  };

  const handleUpdateSchedule = (agentId, schedule) => {
    showNotification('Agent schedule updated.');
    setScheduleModal({ show: false, agentId: null });
  };

  const getFilteredAgents = () => {
    let filtered = agentStats.filter(agent => {
      // Search filter
      if (agentSearchQuery) {
        const query = agentSearchQuery.toLowerCase();
        if (!agent.name.toLowerCase().includes(query) && !agent.email.toLowerCase().includes(query)) {
          return false;
        }
      }

      // Status filter
      if (agentFilterStatus !== 'all') {
        if (agentFilterStatus === 'online' && !agent.isLoggedIn) return false;
        if (agentFilterStatus === 'offline' && agent.isLoggedIn) return false;
      }

      // Workload filter
      if (agentFilterWorkload !== 'all' && agent.workloadLevel !== agentFilterWorkload) {
        return false;
      }

      // Performance filter
      if (agentFilterPerformance !== 'all') {
        const rate = parseFloat(agent.conversionRate);
        if (agentFilterPerformance === 'high' && rate < 20) return false;
        if (agentFilterPerformance === 'medium' && (rate < 10 || rate >= 20)) return false;
        if (agentFilterPerformance === 'low' && rate >= 10) return false;
      }

      return true;
    });

    // Sort agents
    filtered.sort((a, b) => {
      let aVal, bVal;
      switch (agentSortBy) {
        case 'name':
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case 'leads':
          aVal = a.totalLeads;
          bVal = b.totalLeads;
          break;
        case 'conversion':
          aVal = parseFloat(a.conversionRate);
          bVal = parseFloat(b.conversionRate);
          break;
        case 'activity':
          aVal = a.recentComments;
          bVal = b.recentComments;
          break;
        default:
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
      }

      if (agentSortDirection === 'asc') {
        return aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
      } else {
        return aVal < bVal ? 1 : aVal > bVal ? -1 : 0;
      }
    });

    return filtered;
  };

  const handleSingleAssign = (leadId, agentId) => {
    if (!leadId || !agentId) return;
    setLeadAssignment({ leadId, officeId: currentUser.officeId, teamId: currentUser.teamId, agentId });
    showNotification('Lead assigned to agent.');
    setLeadId('');
    setAgentId('');
  };

  const handleSort = (column) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
    setPage(1); // Reset to first page on sort
  };

  return (
    <div className="card team-leader-panel">
      <div className="panel-header">
        <h2>Team Leader Portfolio</h2>
        <div className="team-stats">
          <span>Team: {getTeamName(currentUser.teamId, data.teams)}</span>
          <span>Agents Online: {onlineAgents}/{teamAgents.length}</span>
        </div>
      </div>

      <div className="global-search-section">
        <div className="global-search-header">
          <h3>Global Client Search</h3>
          <button 
            className="toggle-search-btn"
            onClick={() => setShowGlobalSearch(!showGlobalSearch)}
          >
            {showGlobalSearch ? 'Hide Search' : 'Show Search'}
          </button>
        </div>
        
        {showGlobalSearch && (
          <div className="global-search-content">
            <div className="search-input-group">
              <input
                type="text"
                placeholder="Search by ID, name, email, or phone number..."
                value={globalSearchQuery}
                onChange={(e) => setGlobalSearchQuery(e.target.value)}
                className="global-search-input"
              />
              <span className="search-results-count">
                {globalSearchResults.length} result{globalSearchResults.length !== 1 ? 's' : ''}
              </span>
            </div>
            
            {globalSearchResults.length > 0 && (
              <div className="global-search-results">
                <table className="table search-results-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Phone</th>
                      <th>Email</th>
                      <th>Agent</th>
                      <th>Stage</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {globalSearchResults.slice(0, 10).map((lead) => (
                      <tr key={lead.id}>
                        <td>{lead.id}</td>
                        <td>{lead.fullName}</td>
                        <td>{lead.phone}</td>
                        <td>{lead.email}</td>
                        <td>{lead.agentName}</td>
                        <td>{normalizeStage(lead.stage)}</td>
                        <td>
                          <button 
                            className="small-btn"
                            onClick={() => navigate(`/admin/agent/${lead.assignedToAgent}/lead/${lead.id}`)}
                            title="View Client Profile"
                          >
                            👁️ View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {globalSearchResults.length > 10 && (
                  <div className="search-more-results">
                    And {globalSearchResults.length - 10} more results... Refine your search for better results.
                  </div>
                )}
              </div>
            )}
            
            {globalSearchQuery && globalSearchResults.length === 0 && (
              <div className="no-search-results">
                No clients found matching "{globalSearchQuery}"
              </div>
            )}
          </div>
        )}
      </div>

      <div className="tab-row">
        <button className={`tab-btn ${activeTab === 'agents' ? 'active' : ''}`} onClick={() => setActiveTab('agents')}>
          Manage Agents
        </button>
        <button className={`tab-btn ${activeTab === 'leads' ? 'active' : ''}`} onClick={() => setActiveTab('leads')}>
          Manage Leads
        </button>
      </div>

      {activeTab === 'agents' && (
        <div className="tab-content">
          {/* Clean Header Section */}
          <div style={{marginBottom: '20px'}}>
            <h3 style={{marginBottom: '15px'}}>Team Agent Management</h3>
            
            {/* Bulk Actions - Only show useful ones */}
            {selectedAgents.length > 0 && (
              <div style={{marginBottom: '15px', padding: '12px', backgroundColor: 'var(--surface)', borderRadius: '8px', display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap'}}>
                <span style={{fontSize: '14px', color: 'var(--text-secondary)'}}>{selectedAgents.length} agents selected</span>
                <button className="action-btn" onClick={() => setCommunicationModal({ show: true, agentId: null, type: 'bulk', selectedAgents })}>
                  💬 Send Bulk Message
                </button>
                <button className="action-btn" onClick={() => setSelectedAgents([])}>
                  Clear Selection
                </button>
              </div>
            )}
          </div>

          {/* Controls Header - Search, Filter Toggle, Sort */}
          <div className="agent-controls-header">
            <div className="search-sort-controls">
              <input
                type="text"
                placeholder="🔍 Search agents by name or email..."
                value={agentSearchQuery}
                onChange={(e) => handleAgentSearch(e.target.value)}
                className="search-input"
                style={{flex: 1, maxWidth: '350px'}}
              />
              <select value={agentSortBy} onChange={(e) => handleAgentSort(e.target.value)} style={{padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text)'}}>
                <option value="name">Sort: Name</option>
                <option value="leads">Sort: Total Leads</option>
                <option value="conversion">Sort: Conversion Rate</option>
                <option value="activity">Sort: Activity</option>
              </select>
            </div>
            <button className="filter-toggle-btn" onClick={() => setShowFiltersPanel(!showFiltersPanel)} style={{padding: '8px 16px', borderRadius: '6px', border: '1px solid var(--border)', backgroundColor: showFiltersPanel ? 'var(--accent)' : 'var(--surface)', color: showFiltersPanel ? '#000' : 'var(--text)', cursor: 'pointer', fontWeight: 'bold'}}>
              {showFiltersPanel ? '✕ Hide Filters' : '⚙️ Show Filters'}
            </button>
          </div>

          {/* Collapsible Filters Panel */}
          {showFiltersPanel && (
            <div className="filters-panel" style={{marginBottom: '20px', padding: '15px', backgroundColor: 'var(--surface)', borderRadius: '8px', border: '1px solid var(--border)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px'}}>
              <div>
                <label style={{display: 'block', fontSize: '12px', fontWeight: 'bold', marginBottom: '6px', color: 'var(--text-secondary)'}}>Status</label>
                <select value={agentFilterStatus} onChange={(e) => handleAgentFilter('status', e.target.value)} style={{width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text)'}}>
                  <option value="all">All Status</option>
                  <option value="online">Online Only</option>
                  <option value="offline">Offline Only</option>
                </select>
              </div>
              <div>
                <label style={{display: 'block', fontSize: '12px', fontWeight: 'bold', marginBottom: '6px', color: 'var(--text-secondary)'}}>Workload</label>
                <select value={agentFilterWorkload} onChange={(e) => handleAgentFilter('workload', e.target.value)} style={{width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text)'}}>
                  <option value="all">All Workloads</option>
                  <option value="low">Low Workload</option>
                  <option value="medium">Medium Workload</option>
                  <option value="high">High Workload</option>
                </select>
              </div>
              <div>
                <label style={{display: 'block', fontSize: '12px', fontWeight: 'bold', marginBottom: '6px', color: 'var(--text-secondary)'}}>Performance</label>
                <select value={agentFilterPerformance} onChange={(e) => handleAgentFilter('performance', e.target.value)} style={{width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text)'}}>
                  <option value="all">All Performance</option>
                  <option value="high">High Performers (≥20%)</option>
                  <option value="medium">Medium (10-19%)</option>
                  <option value="low">Low Performers (&lt;10%)</option>
                </select>
              </div>
              <div style={{display: 'flex', flexDirection: 'column', justifyContent: 'flex-end'}}>
                <button className="action-btn" onClick={() => {
                  setAgentSearchQuery('');
                  setAgentFilterStatus('all');
                  setAgentFilterWorkload('all');
                  setAgentFilterPerformance('all');
                  setSelectedAgents([]);
                }} style={{backgroundColor: 'var(--danger)', color: '#fff'}}>
                  Clear All Filters
                </button>
              </div>
            </div>
          )}

          {/* Agents Grid - Clean and Compact */}
          <div className="agents-grid" style={{display: 'grid', gridTemplateColumns: '1fr', gap: '16px'}}>
            {getFilteredAgents().map((agent) => (
                <div key={agent.id} className={`agent-card ${selectedAgents.includes(agent.id) ? 'selected' : ''}`} style={{backgroundColor: 'var(--panel)', border: '1px solid var(--border)', borderRadius: '10px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px'}}>
                  {/* Card Header - Name, Status, Checkbox */}
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px'}}>
                    <div style={{display: 'flex', gap: '10px', alignItems: 'center', flex: 1}}>
                      <input
                        type="checkbox"
                        checked={selectedAgents.includes(agent.id)}
                        onChange={(e) => handleAgentSelection(agent.id, e.target.checked)}
                        style={{cursor: 'pointer'}}
                      />
                      <div style={{flex: 1}}>
                        <h4 style={{margin: 0, marginBottom: '4px'}}>{agent.name}</h4>
                        <p style={{margin: 0, fontSize: '12px', color: 'var(--text-secondary)'}}>{agent.email || 'No email'}</p>
                      </div>
                    </div>
                    <div style={{display: 'flex', gap: '6px', alignItems: 'center'}}>
                      <span className={`status-dot ${agent.isLoggedIn ? 'online' : 'offline'}`} title={agent.isLoggedIn ? 'Online' : 'Offline'}></span>
                      <span className={`workload-indicator ${agent.workloadLevel}`} title={`${agent.workloadLevel} workload`}></span>
                    </div>
                  </div>

                  {/* Key Metrics - 4 Most Important */}
                  <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '13px'}}>
                    <div style={{padding: '8px', backgroundColor: 'var(--surface)', borderRadius: '6px'}}>
                      <div style={{fontSize: '11px', color: 'var(--text-secondary)'}}>Total Leads</div>
                      <div style={{fontWeight: 'bold', fontSize: '16px'}}>{agent.totalLeads}</div>
                    </div>
                    <div style={{padding: '8px', backgroundColor: 'var(--surface)', borderRadius: '6px'}}>
                      <div style={{fontSize: '11px', color: 'var(--text-secondary)'}}>Success Rate</div>
                      <div style={{fontWeight: 'bold', fontSize: '16px', color: agent.conversionRate >= 20 ? 'var(--success)' : agent.conversionRate >= 10 ? '#f3ba2f' : 'var(--danger)'}}>{agent.conversionRate}%</div>
                    </div>
                    <div style={{padding: '8px', backgroundColor: 'var(--surface)', borderRadius: '6px'}}>
                      <div style={{fontSize: '11px', color: 'var(--text-secondary)'}}>Deposits</div>
                      <div style={{fontWeight: 'bold', fontSize: '16px'}}>{agent.deposits}</div>
                    </div>
                    <div style={{padding: '8px', backgroundColor: 'var(--surface)', borderRadius: '6px'}}>
                      <div style={{fontSize: '11px', color: 'var(--text-secondary)'}}>Today</div>
                      <div style={{fontWeight: 'bold', fontSize: '16px'}}>{agent.todaysComments}</div>
                    </div>
                  </div>

                  {/* Action Buttons - Clean and Minimal */}
                  <div style={{display: 'flex', gap: '8px', justifyContent: 'space-between'}}>
                    <button className="action-btn" onClick={() => navigate(`/admin/agent/${agent.id}`)} title="Impersonate Agent" style={{flex: 1, padding: '8px', fontSize: '13px'}}>
                      👤 Impersonate
                    </button>
                    <button className="action-btn" onClick={() => setShowAgentDetails(agent.id)} title="View Profile" style={{flex: 1, padding: '8px', fontSize: '13px'}}>
                      📊 Details
                    </button>
                    <button className="action-btn" onClick={() => setCommunicationModal({ show: true, agentId: agent.id, type: 'message' })} title="Send Message" style={{flex: 1, padding: '8px', fontSize: '13px'}}>
                      💬 Message
                    </button>
                    {/* More Actions Dropdown */}
                    <div style={{position: 'relative'}}>
                      <button className="action-btn" onClick={() => setOpenActionMenu(openActionMenu === agent.id ? null : agent.id)} title="More actions" style={{padding: '8px 10px', fontSize: '16px'}}>
                        ⋮
                      </button>
                      {openActionMenu === agent.id && (
                        <div className="action-dropdown-menu" style={{position: 'absolute', top: '100%', right: 0, backgroundColor: 'var(--panel)', border: '1px solid var(--border)', borderRadius: '6px', boxShadow: '0 4px 12px rgba(0,0,0,0.3)', zIndex: 100, minWidth: '140px', marginTop: '4px'}}>
                          <button className="action-dropdown-item" onClick={() => { setReassignModal({ show: true, agentId: agent.id, leads: teamLeads.filter(l => l.assignedToAgent === agent.id) }); setOpenActionMenu(null); }} style={{display: 'block', width: '100%', padding: '10px 12px', textAlign: 'left', border: 'none', backgroundColor: 'transparent', color: 'var(--text)', cursor: 'pointer', fontSize: '13px', borderBottom: '1px solid var(--border)'}}>
                            🔄 Reassign Leads
                          </button>
                          <button className="action-dropdown-item" onClick={() => { setPerformanceReviewModal({ show: true, agentId: agent.id }); setOpenActionMenu(null); }} style={{display: 'block', width: '100%', padding: '10px 12px', textAlign: 'left', border: 'none', backgroundColor: 'transparent', color: 'var(--text)', cursor: 'pointer', fontSize: '13px', borderBottom: '1px solid var(--border)'}}>
                            📅 Schedule Review
                          </button>
                          <button className="action-dropdown-item" onClick={() => { setUserLoginState(agent.id, !agent.isLoggedIn); setOpenActionMenu(null); }} style={{display: 'block', width: '100%', padding: '10px 12px', textAlign: 'left', border: 'none', backgroundColor: 'transparent', color: 'var(--text)', cursor: 'pointer', fontSize: '13px'}}>
                            {agent.isLoggedIn ? '🔴 Set Offline' : '🟢 Set Online'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Mini Lead Stage Bar */}
                  <div style={{borderTop: '1px solid var(--border)', paddingTop: '10px'}}>
                    <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '2px', height: '30px'}}>
                      <div style={{backgroundColor: '#4a90e2', borderRadius: '3px 0 0 3px', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center'}} title={`New: ${agent.stageStats.new}`}>
                        <span style={{fontSize: '9px', color: '#fff', fontWeight: 'bold'}}>{agent.stageStats.new}</span>
                      </div>
                      <div style={{backgroundColor: '#f59e0b', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center'}} title={`Contacted: ${agent.stageStats.contacted}`}>
                        <span style={{fontSize: '9px', color: '#fff', fontWeight: 'bold'}}>{agent.stageStats.contacted}</span>
                      </div>
                      <div style={{backgroundColor: '#8b5cf6', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center'}} title={`Qualified: ${agent.stageStats.qualified}`}>
                        <span style={{fontSize: '9px', color: '#fff', fontWeight: 'bold'}}>{agent.stageStats.qualified}</span>
                      </div>
                      <div style={{backgroundColor: 'var(--success)', borderRadius: '0 3px 3px 0', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center'}} title={`Closed: ${agent.stageStats.closed}`}>
                        <span style={{fontSize: '9px', color: '#fff', fontWeight: 'bold'}}>{agent.stageStats.closed}</span>
                      </div>
                    </div>
                    <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '2px', marginTop: '4px', fontSize: '10px', color: 'var(--text-secondary)', textAlign: 'center'}}>
                      <div>New</div>
                      <div>Contacted</div>
                      <div>Qualified</div>
                      <div>Closed</div>
                    </div>
                  </div>

                  {/* Goals Badge - if exists */}
                  {agentGoals[agent.id] && (agentGoals[agent.id].monthlyLeads || agentGoals[agent.id].conversionTarget) && (
                    <div style={{borderTop: '1px solid var(--border)', paddingTop: '10px', fontSize: '12px'}}>
                      {agentGoals[agent.id].monthlyLeads && (
                        <div style={{marginBottom: '4px'}}>
                          <span style={{color: 'var(--text-secondary)'}}>Monthly Goal:</span> <span style={{fontWeight: 'bold'}}>{agent.totalLeads}/{agentGoals[agent.id].monthlyLeads}</span>
                        </div>
                      )}
                      {agentGoals[agent.id].conversionTarget && (
                        <div>
                          <span style={{color: 'var(--text-secondary)'}}>Conversion:</span> <span style={{fontWeight: 'bold'}}>{agent.conversionRate}%/{agentGoals[agent.id].conversionTarget}%</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            {getFilteredAgents().length === 0 && (
              <div style={{gridColumn: '1/-1', padding: '40px', textAlign: 'center', backgroundColor: 'var(--surface)', borderRadius: '10px', border: '1px dashed var(--border)'}}>
                <p style={{margin: 0, marginBottom: '10px', color: 'var(--text-secondary)'}}>No agents match the current filters.</p>
                <button className="action-btn" onClick={() => {
                  setAgentSearchQuery('');
                  setAgentFilterStatus('all');
                  setAgentFilterWorkload('all');
                  setAgentFilterPerformance('all');
                  setShowFiltersPanel(false);
                }}>
                  Reset Filters
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'leads' && (
        <div className="tab-content">
          <div className="leads-summary">
            <div className="summary-stats">
              <div className="stat-item">
                <span className="stat-label">Total Leads:</span>
                <span className="stat-value">{teamLeads.length}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Filtered:</span>
                <span className="stat-value">{totalFiltered}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Contacted:</span>
                <span className="stat-value">{teamLeads.filter(l => l.commentHistory && l.commentHistory.length > 0).length}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Deposits:</span>
                <span className="stat-value">{teamLeads.filter(l => l.depositRecord).length}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Total Comments:</span>
                <span className="stat-value">{teamLeads.reduce((sum, l) => sum + (l.commentHistory ? l.commentHistory.length : 0), 0)}</span>
              </div>
            </div>
            <div className="search-bar">
              <input
                type="text"
                placeholder="Search by name, phone, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input"
              />
            </div>
          </div>

          <div className="contact-filters-section">
            <h3>Contact Status Filters</h3>
            <div className="contact-filters-grid">
              <div className="filter-group">
                <label>Contact Status:</label>
                <select value={contactStatusFilter} onChange={(e) => setContactStatusFilter(e.target.value)}>
                  <option value="all">All Leads</option>
                  <option value="contacted">Contacted Only</option>
                  <option value="not-contacted">Not Contacted Only</option>
                </select>
              </div>
              <div className="filter-group">
                <label>Contact Count Range:</label>
                <div className="contact-range">
                  <input
                    type="number"
                    placeholder="Min contacts"
                    value={minComments}
                    onChange={(e) => setMinComments(e.target.value)}
                    min="0"
                  />
                  <span>to</span>
                  <input
                    type="number"
                    placeholder="Max contacts"
                    value={maxComments}
                    onChange={(e) => setMaxComments(e.target.value)}
                    min="0"
                  />
                </div>
              </div>
              <button className="clear-btn" onClick={() => { setContactStatusFilter('all'); setMinComments(''); setMaxComments(''); }}>
                Clear Contact Filters
              </button>
            </div>
          </div>

          <div className="filters-section">
            <h3>Additional Filters</h3>
            <div className="filters-grid">
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="">All Statuses</option>
                {LEAD_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
              <select value={filterCountry} onChange={(e) => setFilterCountry(e.target.value)}>
                <option value="">All Countries</option>
                {Array.from(new Set(teamLeads.map((lead) => lead.country).filter(Boolean))).map((country) => <option key={country} value={country}>{country}</option>)}
              </select>
              <select value={filterFunnel} onChange={(e) => setFilterFunnel(e.target.value)}>
                <option value="">All Funnels</option>
                {Array.from(new Set(teamLeads.map((lead) => lead.funnel).filter(Boolean))).map((funnel) => <option key={funnel} value={funnel}>{funnel}</option>)}
              </select>
              <select value={filterAffiliate} onChange={(e) => setFilterAffiliate(e.target.value)}>
                <option value="">All Affiliates</option>
                {Array.from(new Set(teamLeads.map((lead) => lead.affiliate).filter(Boolean))).map((affiliate) => <option key={affiliate} value={affiliate}>{affiliate}</option>)}
              </select>
              <select value={filterLastComment} onChange={(e) => setFilterLastComment(e.target.value)}>
                <option value="">All Last Comment Dates</option>
                {Array.from(new Set(teamLeads.map((lead) => lead.lastCommentDate).filter(Boolean))).map((dt) => <option key={dt} value={dt}>{dt}</option>)}
              </select>
              <select value={filterRegistered} onChange={(e) => setFilterRegistered(e.target.value)}>
                <option value="">All Registered Dates</option>
                {Array.from(new Set(teamLeads.map((lead) => lead.registeredDate).filter(Boolean))).map((dt) => <option key={dt} value={dt}>{dt}</option>)}
              </select>
              <button className="clear-btn" onClick={() => { setFilterStatus(''); setFilterCountry(''); setFilterFunnel(''); setFilterAffiliate(''); setFilterLastComment(''); setFilterRegistered(''); setSearchQuery(''); }}>Clear All Filters</button>
            </div>
          </div>

          <div className="activity-analysis">
            <h3>Agent Activity Analysis</h3>
            <div className="activity-filters">
              <div className="filter-group">
                <label>Comment Date Range:</label>
                <div className="date-range">
                  <input
                    type="date"
                    value={activityDateFrom}
                    onChange={(e) => setActivityDateFrom(e.target.value)}
                    placeholder="From"
                  />
                  <span>to</span>
                  <input
                    type="date"
                    value={activityDateTo}
                    onChange={(e) => setActivityDateTo(e.target.value)}
                    placeholder="To"
                  />
                </div>
              </div>
              <div className="filter-group">
                <label>Comment Count Range:</label>
                <div className="comment-range">
                  <input
                    type="number"
                    placeholder="Min comments"
                    value={minComments}
                    onChange={(e) => setMinComments(e.target.value)}
                    min="0"
                  />
                  <span>to</span>
                  <input
                    type="number"
                    placeholder="Max comments"
                    value={maxComments}
                    onChange={(e) => setMaxComments(e.target.value)}
                    min="0"
                  />
                </div>
              </div>
              <button className="clear-btn" onClick={() => { setActivityDateFrom(''); setActivityDateTo(''); setMinComments(''); setMaxComments(''); }}>
                Clear Activity Filters
              </button>
            </div>

            <div className="agent-activity-grid">
              {agentActivityStats.map((agent) => (
                <div key={agent.id} className="activity-card">
                  <div className="activity-header">
                    <h4>{agent.name}</h4>
                    <span className={`status-dot ${agent.isLoggedIn ? 'online' : 'offline'}`}></span>
                  </div>
                  <div className="activity-stats">
                    <div className="stat-row">
                      <span className="stat-label">Total Leads:</span>
                      <span className="stat-value">{agent.totalLeads}</span>
                    </div>
                    <div className="stat-row">
                      <span className="stat-label">Contacted:</span>
                      <span className="stat-value">{agent.contactedLeads} ({agent.contactRate}%)</span>
                    </div>
                    <div className="stat-row">
                      <span className="stat-label">Total Comments:</span>
                      <span className="stat-value">{agent.totalComments}</span>
                    </div>
                    <div className="stat-row">
                      <span className="stat-label">Comments Today:</span>
                      <span className="stat-value">{agent.todaysComments}</span>
                    </div>
                    <div className="stat-row">
                      <span className="stat-label">Avg Comments/Lead:</span>
                      <span className="stat-value">{agent.avgCommentsPerLead}</span>
                    </div>
                    {activityDateFrom || activityDateTo ? (
                      <div className="stat-row">
                        <span className="stat-label">Comments in Range:</span>
                        <span className="stat-value">{agent.commentsInRange}</span>
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bulk-actions">
            <h3>Bulk Assign Leads</h3>
            <div className="bulk-controls">
              <select value={bulkAgentId} onChange={(e) => setBulkAgentId(e.target.value)}>
                <option value="">Select Agent</option>
                {teamAgents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
              </select>
              <button className="action-btn" onClick={handleBulkAssign} disabled={bulkSelectedLeads.length === 0 || !bulkAgentId}>
                Assign Selected ({bulkSelectedLeads.length})
              </button>
              <button className="action-btn" onClick={handleShuffleLeads} disabled={filteredTeamLeads.length === 0 || teamAgents.length === 0}>
                Shuffle All Filtered
              </button>
            </div>
          </div>

          <div className="quick-assign">
            <h3>Quick Assign Single Lead</h3>
            <div className="quick-assign-controls">
              <select value={leadId} onChange={(e) => setLeadId(e.target.value)}>
                <option value="">Select Lead</option>
                {teamLeads.map((lead) => <option key={lead.id} value={lead.id}>{lead.name}</option>)}
              </select>
              <select value={agentId} onChange={(e) => setAgentId(e.target.value)}>
                <option value="">Select Agent</option>
                {teamAgents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
              </select>
              <button className="action-btn" onClick={() => handleSingleAssign(leadId, agentId)} disabled={!leadId || !agentId}>
                Assign Lead
              </button>
            </div>
          </div>

          <div className="leads-table-wrapper">
            <div className="table-header">
              <div className="table-title-group">
                <h3 className="table-title">Client Management</h3>
                <button
                  className={`action-btn compact-toggle ${compactTable ? 'active' : ''}`}
                  onClick={() => setCompactTable((prev) => !prev)}
                >
                  {compactTable ? 'Regular View' : 'Compact View'}
                </button>
              </div>
              <div className="table-stats">
                <div className="stat-item">
                  <span className="stat-label">Showing:</span>
                  <span className="stat-value">{paginatedLeads.length}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Total:</span>
                  <span className="stat-value">{totalFiltered}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Selected:</span>
                  <span className="stat-value">{bulkSelectedLeads.length}</span>
                </div>
              </div>
            </div>

            {totalPages > 1 && (
              <div className="pagination pagination-top">
                <div className="page-size-selector">
                  <label htmlFor="pageSizeTop">Show:</label>
                  <select 
                    id="pageSizeTop"
                    value={pageSize} 
                    onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                  >
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                  <span>per page</span>
                </div>
                <div className="pagination-controls">
                  <button 
                    className="action-btn" 
                    onClick={() => setPage(page - 1)} 
                    disabled={page <= 1}
                  >
                    ← Previous
                  </button>
                  <span className="pagination-info">Page {page} of {totalPages}</span>
                  <button 
                    className="action-btn" 
                    onClick={() => setPage(page + 1)} 
                    disabled={page >= totalPages}
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}

            <table className={`table leads-table${compactTable ? ' compact' : ''}`}>
              <thead>
                <tr>
                  <th className="checkbox-col">
                    <input 
                      type="checkbox" 
                      checked={bulkSelectedLeads.length === paginatedLeads.length && paginatedLeads.length > 0} 
                      onChange={(e) => handleSelectAllLeads(e.target.checked)} 
                    />
                  </th>
                  <th onClick={() => handleSort('name')} className="sortable name-col">
                    <div className="header-content">
                      <span>Client</span>
                      <span className="sort-indicator">
                        {sortColumn === 'name' ? (sortDirection === 'asc' ? '↑' : '↓') : '↕'}
                      </span>
                    </div>
                  </th>
                  <th className="contact-col">Contact</th>
                  <th onClick={() => handleSort('agent')} className="sortable agent-col">
                    <div className="header-content">
                      <span>Agent</span>
                      <span className="sort-indicator">
                        {sortColumn === 'agent' ? (sortDirection === 'asc' ? '↑' : '↓') : '↕'}
                      </span>
                    </div>
                  </th>
                  <th onClick={() => handleSort('stage')} className="sortable status-col">
                    <div className="header-content">
                      <span>Status</span>
                      <span className="sort-indicator">
                        {sortColumn === 'stage' ? (sortDirection === 'asc' ? '↑' : '↓') : '↕'}
                      </span>
                    </div>
                  </th>
                  <th onClick={() => handleSort('country')} className="sortable country-col">
                    <div className="header-content">
                      <span>Country</span>
                      <span className="sort-indicator">
                        {sortColumn === 'country' ? (sortDirection === 'asc' ? '↑' : '↓') : '↕'}
                      </span>
                    </div>
                  </th>
                  <th onClick={() => handleSort('funnel')} className="sortable funnel-col">
                    <div className="header-content">
                      <span>Source</span>
                      <span className="sort-indicator">
                        {sortColumn === 'funnel' ? (sortDirection === 'asc' ? '↑' : '↓') : '↕'}
                      </span>
                    </div>
                  </th>
                  <th onClick={() => handleSort('comments')} className="sortable activity-col">
                    <div className="header-content">
                      <span>Contact Status</span>
                      <span className="sort-indicator">
                        {sortColumn === 'comments' ? (sortDirection === 'asc' ? '↑' : '↓') : '↕'}
                      </span>
                    </div>
                  </th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedLeads.map((lead) => {
                  const commentCount = lead.commentHistory ? lead.commentHistory.length : 0;
                  const hasRecentActivity = lead.lastCommentDate && 
                    new Date(lead.lastCommentDate) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
                  
                  return (
                    <tr key={lead.id} className={`lead-row ${hasRecentActivity ? 'recent-activity' : ''}`}>
                      <td className="checkbox-col">
                        <input 
                          type="checkbox" 
                          checked={bulkSelectedLeads.includes(lead.id)} 
                          onChange={() => toggleLeadSelection(lead.id)} 
                        />
                      </td>
                      <td className="name-col">
                        <div className="client-info">
                          <div className="client-name">{lead.firstName} {lead.lastName}</div>
                          <div className="client-id">ID: {lead.id}</div>
                        </div>
                      </td>
                      <td className="contact-col">
                        <div className="contact-info">
                          <div className="contact-phone">{lead.phone}</div>
                          <div className="contact-email">{lead.email}</div>
                        </div>
                      </td>
                      <td className="agent-col">
                        <div className="agent-info">
                          <span className="agent-name">{getUserName(lead.assignedToAgent, data.users)}</span>
                        </div>
                      </td>
                      <td className="status-col">
                        <span className={`status-badge status-${normalizeStage(lead.stage).toLowerCase().replace(' ', '-')}`}>
                          {normalizeStage(lead.stage)}
                        </span>
                      </td>
                      <td className="country-col">
                        <div className="country-info">
                          <span className="country-flag">{getCountryFlag(lead.countryCode, lead.country)}</span>
                          <span className="country-name">{lead.country}</span>
                        </div>
                      </td>
                      <td className="funnel-col">
                        <div className="funnel-info">
                          <span className="funnel-type">{lead.funnel || 'N/A'}</span>
                          <span className="affiliate-tag">{lead.affiliate}</span>
                        </div>
                      </td>
                      <td className="activity-col">
                        <div className="activity-info">
                          <div className="contact-status">
                            {commentCount > 0 ? (
                              <span className="contact-indicator contacted">
                                <span className="contact-icon">✅</span>
                                <span className="contact-text">Contacted</span>
                              </span>
                            ) : (
                              <span className="contact-indicator not-contacted">
                                <span className="contact-icon">❌</span>
                                <span className="contact-text">Not Contacted</span>
                              </span>
                            )}
                          </div>
                          {commentCount > 0 && (
                            <div className="contact-count">
                              <span className="contact-number">{commentCount} contact{commentCount !== 1 ? 's' : ''}</span>
                            </div>
                          )}
                          {lead.lastCommentDate && (
                            <div className="last-activity">
                              <span className="activity-date">Last: {lead.lastCommentDate}</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="actions-col">
                        <div className="action-buttons">
                          <button 
                            className="action-btn view-btn" 
                            onClick={() => navigate(`/admin/agent/${lead.assignedToAgent}/lead/${lead.id}`)} 
                            title="View Client Profile"
                          >
                            👁️ View
                          </button>
                          <button 
                            className="action-btn" 
                            style={{ background: '#F0B90B', color: '#0B0E11', fontWeight: 600 }}
                            onClick={() => {
                              const emailEnc = encodeURIComponent(lead.email || '');
                              const nameEnc = encodeURIComponent(`${lead.firstName || ''} ${lead.lastName || ''}`.trim());
                              window.location.href = `${window.location.origin}/login?clientEmail=${emailEnc}&clientName=${nameEnc}&autoLogin=1`;
                            }}
                            title="Enter client account"
                          >
                            ⚡ Enter Account
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {paginatedLeads.length === 0 && <div className="empty-state">No leads match the current filters.</div>}
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <div className="page-size-selector">
                <label htmlFor="pageSizeBottom">Show:</label>
                <select 
                  id="pageSizeBottom"
                  value={pageSize} 
                  onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                >
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <span>per page</span>
              </div>
              <div className="pagination-controls">
                <button 
                  className="action-btn" 
                  onClick={() => setPage(page - 1)} 
                  disabled={page <= 1}
                >
                  ← Previous
                </button>
                <span className="pagination-info">Page {page} of {totalPages}</span>
                <button 
                  className="action-btn" 
                  onClick={() => setPage(page + 1)} 
                  disabled={page >= totalPages}
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Agent Management Modals */}
      {showAgentDetails && (
        <div className="modal-overlay" onClick={() => setShowAgentDetails(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Agent Details</h3>
                <button className="close-btn" onClick={() => setShowAgentDetails(null)}>×</button>
              </div>
              <div className="modal-body">
              {(() => {
                const agent = agentStats.find(a => a.id === showAgentDetails);
                if (!agent) return <p>Agent not found.</p>;

                return (
                  <div className="agent-details">
                    <div className="details-section">
                      <h4>Performance Overview</h4>
                      <div className="performance-grid">
                        <div className="metric-card">
                          <h5>Total Leads</h5>
                          <span className="metric-value">{agent.totalLeads}</span>
                        </div>
                        <div className="metric-card">
                          <h5>Conversion Rate</h5>
                          <span className="metric-value">{agent.conversionRate}%</span>
                        </div>
                        <div className="metric-card">
                          <h5>Contact Rate</h5>
                          <span className="metric-value">{agent.contactRate}%</span>
                        </div>
                        <div className="metric-card">
                          <h5>Today's Activity</h5>
                          <span className="metric-value">{agent.todaysComments} comments</span>
                        </div>
                      </div>
                    </div>

                    <div className="details-section">
                      <h4>Lead Distribution by Stage</h4>
                      <div className="stage-breakdown">
                        <div className="stage-item">
                          <span>New Leads:</span>
                          <span>{agent.stageStats.new}</span>
                        </div>
                        <div className="stage-item">
                          <span>Contacted:</span>
                          <span>{agent.stageStats.contacted}</span>
                        </div>
                        <div className="stage-item">
                          <span>Qualified:</span>
                          <span>{agent.stageStats.qualified}</span>
                        </div>
                        <div className="stage-item">
                          <span>Closed:</span>
                          <span>{agent.stageStats.closed}</span>
                        </div>
                      </div>
                    </div>

                    <div className="details-section">
                      <h4>Recent Activity</h4>
                      <div className="activity-timeline">
                        <div className="activity-item">
                          <span>Last Activity:</span>
                          <span>{agent.lastActivity}</span>
                        </div>
                        <div className="activity-item">
                          <span>Recent Comments (7 days):</span>
                          <span>{agent.recentComments}</span>
                        </div>
                        <div className="activity-item">
                          <span>Avg Comments per Lead:</span>
                          <span>{agent.avgCommentsPerLead}</span>
                        </div>
                      </div>
                    </div>

                    <div className="details-section">
                      <h4>Agent Notes</h4>
                      <div className="notes-section">
                        {agentNotes[agent.id]?.map((note, index) => (
                          <div key={index} className="note-item">
                            <p>{note.text}</p>
                            <small>Added on {note.date} by {note.by}</small>
                          </div>
                        )) || <p>No notes yet.</p>}
                        <div className="add-note">
                          <textarea
                            placeholder="Add a note about this agent..."
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleAddAgentNote(agent.id, e.target.value);
                                e.target.value = '';
                              }
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Lead Reassignment Modal */}
      {reassignModal.show && (
        <div className="modal-overlay" onClick={() => { setReassignModal({ show: false, agentId: null, leads: [] }); setReassignSelectedLeadIds([]); setReassignToAgent(''); }}>
          <div className="modal-content large-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🔄 Reassign Leads</h3>
              <button className="close-btn" onClick={() => { setReassignModal({ show: false, agentId: null, leads: [] }); setReassignSelectedLeadIds([]); setReassignToAgent(''); }}>×</button>
            </div>
            <div className="modal-body">
              <div className="enhanced-form">
                <div className="form-section">
                  <div className="form-section-title">📋 Reassignment Details</div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Current Agent</label>
                      <select disabled value={reassignModal.agentId || ''}>
                        <option value="">Select source agent</option>
                        <option value={reassignModal.agentId}>{agentStats.find(a => a.id === reassignModal.agentId)?.name}</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Target Agent</label>
                      <select value={reassignToAgent} onChange={(e) => setReassignToAgent(e.target.value)}>
                        <option value="">Select target agent...</option>
                        {agentStats.filter((a) => a.id !== reassignModal.agentId).map((agent) => (
                          <option key={agent.id} value={agent.id}>{agent.name} ({agent.totalLeads} leads)</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Reassignment Reason (Optional)</label>
                    <textarea
                      placeholder="e.g., Agent workload balancing, specialization reassignment..."
                      rows="3"
                    />
                  </div>
                </div>

                <div className="form-section">
                  <div className="form-section-title">📝 Select Leads to Reassign ({reassignSelectedLeadIds.length} selected)</div>

                  <div className="history-filters">
                    <input
                      type="text"
                      className="history-search"
                      placeholder="Search leads by name, email, or phone..."
                      onChange={(e) => {
                        // Simple search functionality
                        const searchTerm = e.target.value.toLowerCase();
                        const filtered = reassignModal.leads.filter(lead =>
                          lead.firstName.toLowerCase().includes(searchTerm) ||
                          lead.lastName.toLowerCase().includes(searchTerm) ||
                          lead.email.toLowerCase().includes(searchTerm) ||
                          lead.phone.toLowerCase().includes(searchTerm)
                        );
                        // For now, just log - in a real app this would filter the displayed leads
                        console.log('Filtered leads:', filtered);
                      }}
                    />
                    <select className="history-filter-select">
                      <option value="">All Stages</option>
                      <option value="New">New</option>
                      <option value="In Line">In Line</option>
                      <option value="Qualified">Qualified</option>
                      <option value="Deposit">Deposit</option>
                    </select>
                    <button
                      className="modal-btn modal-btn-secondary"
                      onClick={() => {
                        const allIds = reassignModal.leads.map(l => l.id);
                        setReassignSelectedLeadIds(
                          reassignSelectedLeadIds.length === allIds.length ? [] : allIds
                        );
                      }}
                    >
                      {reassignSelectedLeadIds.length === reassignModal.leads.length ? 'Deselect All' : 'Select All'}
                    </button>
                  </div>

                  <div className="leads-selection">
                    {reassignModal.leads.length === 0 ? (
                      <div className="empty-state">
                        <div className="empty-state-icon">📋</div>
                        <div className="empty-state-title">No Leads Available</div>
                        <div className="empty-state-description">This agent currently has no assigned leads to reassign.</div>
                      </div>
                    ) : (
                      reassignModal.leads.map((lead) => (
                        <div key={lead.id} className="lead-selection-item">
                          <input
                            type="checkbox"
                            id={`reassign-${lead.id}`}
                            checked={reassignSelectedLeadIds.includes(lead.id)}
                            onChange={(e) => {
                              setReassignSelectedLeadIds((prev) =>
                                e.target.checked
                                  ? [...prev, lead.id]
                                  : prev.filter((id) => id !== lead.id)
                              );
                            }}
                          />
                          <label htmlFor={`reassign-${lead.id}`}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                              <div>
                                <strong>{lead.firstName} {lead.lastName}</strong>
                                <div style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '2px' }}>
                                  {lead.email} • {lead.phone}
                                </div>
                              </div>
                              <span className={`status-chip ${statusClass(normalizeStage(lead.stage))}`} style={{ fontSize: '11px', padding: '4px 8px' }}>
                                {normalizeStage(lead.stage)}
                              </span>
                            </div>
                          </label>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="form-actions">
                  <button
                    className="modal-btn modal-btn-secondary"
                    onClick={() => { setReassignModal({ show: false, agentId: null, leads: [] }); setReassignSelectedLeadIds([]); setReassignToAgent(''); }}
                  >
                    Cancel
                  </button>
                  <button
                    className="modal-btn modal-btn-primary"
                    onClick={() => {
                      handleReassignLeads(reassignModal.agentId, reassignToAgent, reassignSelectedLeadIds);
                    }}
                    disabled={reassignSelectedLeadIds.length === 0 || !reassignToAgent}
                  >
                    🔄 Reassign {reassignSelectedLeadIds.length} Lead{reassignSelectedLeadIds.length === 1 ? '' : 's'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Communication Modal */}
      {communicationModal.show && (
        <div className="modal-overlay" onClick={() => setCommunicationModal({ show: false, agentId: null, type: 'message' })}>
          <div className="modal-content large-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>💬 {communicationModal.type === 'bulk' ? 'Send Bulk Message' : 'Send Message'}</h3>
              <button className="close-btn" onClick={() => setCommunicationModal({ show: false, agentId: null, type: 'message' })}>×</button>
            </div>
            <div className="modal-body">
              <div className="enhanced-form">
                <div className="form-section">
                  <div className="form-section-title">📨 Message Details</div>

                  {communicationModal.type === 'bulk' ? (
                    <div className="form-group">
                      <label>Recipients</label>
                      <div style={{ padding: '12px', background: 'var(--surface)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                        <strong>{selectedAgents.length} agents selected:</strong>
                        <div style={{ marginTop: '8px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {selectedAgents.slice(0, 5).map(agentId => {
                            const agent = agentStats.find(a => a.id === agentId);
                            return agent ? (
                              <span key={agentId} style={{
                                padding: '4px 8px',
                                background: 'rgba(241, 180, 40, 0.1)',
                                color: 'var(--accent)',
                                borderRadius: '12px',
                                fontSize: '12px',
                                fontWeight: '500'
                              }}>
                                {agent.name}
                              </span>
                            ) : null;
                          })}
                          {selectedAgents.length > 5 && (
                            <span style={{
                              padding: '4px 8px',
                              background: 'var(--surface)',
                              color: 'var(--muted)',
                              borderRadius: '12px',
                              fontSize: '12px'
                            }}>
                              +{selectedAgents.length - 5} more
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="form-group">
                      <label>Recipient</label>
                      <div style={{ padding: '12px', background: 'var(--surface)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                        <strong>{agentStats.find(a => a.id === communicationModal.agentId)?.name}</strong>
                        <div style={{ marginTop: '4px', fontSize: '12px', color: 'var(--muted)' }}>
                          {agentStats.find(a => a.id === communicationModal.agentId)?.totalLeads || 0} leads assigned
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="form-row">
                    <div className="form-group">
                      <label>Message Type</label>
                      <select id="messageType" className="form-group">
                        <option value="message">💬 Direct Message</option>
                        <option value="announcement">📢 Team Announcement</option>
                        <option value="reminder">⏰ Reminder</option>
                        <option value="performance">📊 Performance Feedback</option>
                        <option value="training">🎓 Training Update</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Priority Level</label>
                      <select id="messagePriority">
                        <option value="normal">📋 Normal</option>
                        <option value="important">⚠️ Important</option>
                        <option value="urgent">🚨 Urgent</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Message Content</label>
                    <textarea
                      id="messageContent"
                      placeholder="Type your message here..."
                      rows="6"
                      style={{ resize: 'vertical', minHeight: '120px' }}
                    />
                    <div style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '4px' }}>
                      Characters: <span id="charCount">0</span>/1000
                    </div>
                  </div>

                  <div className="form-group">
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input type="checkbox" id="sendEmail" defaultChecked />
                      Also send as email notification
                    </label>
                  </div>
                </div>

                <div className="form-section">
                  <div className="form-section-title">📋 Message Preview</div>
                  <div style={{
                    padding: '16px',
                    background: 'var(--surface)',
                    borderRadius: '8px',
                    border: '1px solid var(--border)',
                    minHeight: '80px'
                  }}>
                    <div id="messagePreview" style={{ color: 'var(--muted)', fontStyle: 'italic' }}>
                      Preview will appear here as you type...
                    </div>
                  </div>
                </div>

                <div className="form-actions">
                  <button
                    className="modal-btn modal-btn-secondary"
                    onClick={() => setCommunicationModal({ show: false, agentId: null, type: 'message' })}
                  >
                    Cancel
                  </button>
                  <button
                    className="modal-btn modal-btn-primary"
                    onClick={() => {
                      const message = document.getElementById('messageContent').value;
                      const type = document.getElementById('messageType').value;
                      const priority = document.getElementById('messagePriority').value;
                      const sendEmail = document.getElementById('sendEmail').checked;

                      if (!message.trim()) {
                        showNotification('Please enter a message.');
                        return;
                      }

                      handleSendMessage(communicationModal.agentId, message, type, { priority, sendEmail });
                    }}
                  >
                    📤 Send Message
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Performance Review Modal */}
      {performanceReviewModal.show && (
        <div className="modal-overlay" onClick={() => setPerformanceReviewModal({ show: false, agentId: null })}>
          <div className="modal-content large-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📊 Schedule Performance Review</h3>
              <button className="close-btn" onClick={() => setPerformanceReviewModal({ show: false, agentId: null })}>×</button>
            </div>
            <div className="modal-body">
              <div className="enhanced-form">
                <div className="form-section">
                  <div className="form-section-title">👤 Agent Information</div>
                  <div style={{ padding: '16px', background: 'var(--surface)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{
                        width: '48px',
                        height: '48px',
                        background: 'linear-gradient(135deg, var(--accent), #ff6b35)',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        fontSize: '20px',
                        fontWeight: 'bold'
                      }}>
                        {agentStats.find(a => a.id === performanceReviewModal.agentId)?.name?.charAt(0) || '?'}
                      </div>
                      <div>
                        <div style={{ fontSize: '18px', fontWeight: '600', color: 'var(--text)' }}>
                          {agentStats.find(a => a.id === performanceReviewModal.agentId)?.name}
                        </div>
                        <div style={{ fontSize: '14px', color: 'var(--muted)' }}>
                          {agentStats.find(a => a.id === performanceReviewModal.agentId)?.totalLeads || 0} leads •
                          {agentStats.find(a => a.id === performanceReviewModal.agentId)?.conversionRate || 0}% conversion rate
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="form-section">
                  <div className="form-section-title">📅 Review Scheduling</div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Review Date</label>
                      <input
                        type="date"
                        id="reviewDate"
                        min={new Date().toISOString().split('T')[0]}
                        style={{ padding: '12px 16px' }}
                      />
                    </div>

                    <div className="form-group">
                      <label>Review Time</label>
                      <input
                        type="time"
                        id="reviewTime"
                        defaultValue="10:00"
                        style={{ padding: '12px 16px' }}
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Review Type</label>
                      <select id="reviewType">
                        <option value="monthly">📅 Monthly Review</option>
                        <option value="quarterly">📊 Quarterly Review</option>
                        <option value="annual">🎯 Annual Review</option>
                        <option value="performance">⚡ Performance Improvement</option>
                        <option value="probation">⚠️ Probation Review</option>
                        <option value="promotion">🚀 Promotion Review</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Review Format</label>
                      <select id="reviewFormat">
                        <option value="in-person">👥 In-Person</option>
                        <option value="video">📹 Video Call</option>
                        <option value="phone">📞 Phone Call</option>
                        <option value="written">📝 Written Review</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="form-section">
                  <div className="form-section-title">📝 Review Details</div>

                  <div className="form-group">
                    <label>Review Focus Areas</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
                      {[
                        'Lead Conversion', 'Communication Skills', 'Time Management',
                        'Product Knowledge', 'Client Satisfaction', 'Goal Achievement'
                      ].map(area => (
                        <label key={area} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px' }}>
                          <input type="checkbox" defaultChecked={area === 'Lead Conversion'} />
                          {area}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Agenda/Topics to Discuss</label>
                    <textarea
                      id="reviewNotes"
                      placeholder="• Review monthly performance metrics&#10;• Discuss conversion strategies&#10;• Set goals for next period&#10;• Address any challenges or concerns"
                      rows="6"
                    />
                  </div>

                  <div className="form-group">
                    <label>Additional Notes</label>
                    <textarea
                      id="additionalNotes"
                      placeholder="Any specific feedback, achievements to highlight, or concerns to address..."
                      rows="3"
                    />
                  </div>
                </div>

                <div className="form-section">
                  <div className="form-section-title">📧 Notifications</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input type="checkbox" id="notifyAgent" defaultChecked />
                      Send notification to agent
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input type="checkbox" id="notifyManager" defaultChecked />
                      Notify team leader/manager
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input type="checkbox" id="addToCalendar" defaultChecked />
                      Add to team calendar
                    </label>
                  </div>
                </div>

                <div className="form-actions">
                  <button
                    className="modal-btn modal-btn-secondary"
                    onClick={() => setPerformanceReviewModal({ show: false, agentId: null })}
                  >
                    Cancel
                  </button>
                  <button
                    className="modal-btn modal-btn-primary"
                    onClick={() => {
                      const reviewDate = document.getElementById('reviewDate').value;
                      const reviewTime = document.getElementById('reviewTime').value;
                      const reviewType = document.getElementById('reviewType').value;
                      const reviewFormat = document.getElementById('reviewFormat').value;
                      const reviewNotes = document.getElementById('reviewNotes').value;
                      const additionalNotes = document.getElementById('additionalNotes').value;

                      if (!reviewDate) {
                        showNotification('Please select a review date.');
                        return;
                      }

                      handleScheduleReview(performanceReviewModal.agentId, {
                        date: reviewDate,
                        time: reviewTime,
                        type: reviewType,
                        format: reviewFormat,
                        notes: reviewNotes,
                        additionalNotes: additionalNotes,
                        notifyAgent: document.getElementById('notifyAgent').checked,
                        notifyManager: document.getElementById('notifyManager').checked,
                        addToCalendar: document.getElementById('addToCalendar').checked
                      });
                    }}
                  >
                    📅 Schedule Review
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Management Modal */}
      {scheduleModal.show && (
        <div className="modal-overlay" onClick={() => setScheduleModal({ show: false, agentId: null })}>
          <div className="modal-content extra-large-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>⏰ Update Agent Schedule</h3>
              <button className="close-btn" onClick={() => setScheduleModal({ show: false, agentId: null })}>×</button>
            </div>
            <div className="modal-body">
              <div className="enhanced-form">
                <div className="form-section">
                  <div className="form-section-title">👤 Agent Information</div>
                  <div style={{ padding: '16px', background: 'var(--surface)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{
                        width: '48px',
                        height: '48px',
                        background: 'linear-gradient(135deg, var(--accent), #ff6b35)',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        fontSize: '20px',
                        fontWeight: 'bold'
                      }}>
                        {agentStats.find(a => a.id === scheduleModal.agentId)?.name?.charAt(0) || '?'}
                      </div>
                      <div>
                        <div style={{ fontSize: '18px', fontWeight: '600', color: 'var(--text)' }}>
                          {agentStats.find(a => a.id === scheduleModal.agentId)?.name}
                        </div>
                        <div style={{ fontSize: '14px', color: 'var(--muted)' }}>
                          Current schedule: Mon-Fri, 9:00-17:00
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="form-section">
                  <div className="form-section-title">📅 Weekly Schedule</div>
                  <div className="schedule-days">
                    {[
                      { name: 'Monday', short: 'Mon' },
                      { name: 'Tuesday', short: 'Tue' },
                      { name: 'Wednesday', short: 'Wed' },
                      { name: 'Thursday', short: 'Thu' },
                      { name: 'Friday', short: 'Fri' },
                      { name: 'Saturday', short: 'Sat' },
                      { name: 'Sunday', short: 'Sun' }
                    ].map(day => (
                      <div key={day.name} className="schedule-day">
                        <label>
                          <input
                            type="checkbox"
                            defaultChecked={day.name !== 'Saturday' && day.name !== 'Sunday'}
                            id={`day-${day.short}`}
                          />
                          <strong>{day.name}</strong>
                        </label>
                        <div className="time-inputs">
                          <div className="form-group" style={{ margin: 0 }}>
                            <label style={{ fontSize: '11px', color: 'var(--muted)' }}>Start</label>
                            <input
                              type="time"
                              defaultValue="09:00"
                              id={`start-${day.short}`}
                              style={{ padding: '6px 8px', fontSize: '14px' }}
                            />
                          </div>
                          <span style={{ color: 'var(--muted)', fontSize: '14px', margin: '0 8px' }}>to</span>
                          <div className="form-group" style={{ margin: 0 }}>
                            <label style={{ fontSize: '11px', color: 'var(--muted)' }}>End</label>
                            <input
                              type="time"
                              defaultValue="17:00"
                              id={`end-${day.short}`}
                              style={{ padding: '6px 8px', fontSize: '14px' }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="form-section">
                  <div className="form-section-title">⚙️ Schedule Settings</div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Timezone</label>
                      <select id="timezone">
                        <option value="UTC">🌍 UTC</option>
                        <option value="EST">🇺🇸 Eastern Time</option>
                        <option value="PST">🇺🇸 Pacific Time</option>
                        <option value="GMT">🇬🇧 GMT</option>
                        <option value="CET">🇪🇺 Central European Time</option>
                        <option value="JST">🇯🇵 Japan Standard Time</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Max Hours per Week</label>
                      <input
                        type="number"
                        id="maxHours"
                        defaultValue="40"
                        min="1"
                        max="60"
                        style={{ padding: '12px 16px' }}
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Break Duration (minutes)</label>
                      <input
                        type="number"
                        id="breakDuration"
                        defaultValue="60"
                        min="0"
                        max="180"
                        style={{ padding: '12px 16px' }}
                      />
                    </div>

                    <div className="form-group">
                      <label>Preferred Shift</label>
                      <select id="preferredShift">
                        <option value="morning">🌅 Morning (9AM-5PM)</option>
                        <option value="afternoon">🌞 Afternoon (1PM-9PM)</option>
                        <option value="evening">🌙 Evening (5PM-1AM)</option>
                        <option value="flexible">🔄 Flexible</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="form-section">
                  <div className="form-section-title">📝 Additional Notes</div>
                  <div className="form-group">
                    <label>Schedule Notes/Comments</label>
                    <textarea
                      id="scheduleNotes"
                      placeholder="Any special scheduling requirements, availability constraints, or notes..."
                      rows="3"
                    />
                  </div>
                </div>

                <div className="form-section">
                  <div className="form-section-title">🔔 Notifications</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input type="checkbox" id="notifyScheduleChange" defaultChecked />
                      Notify agent of schedule change
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input type="checkbox" id="updateCalendar" defaultChecked />
                      Update team calendar
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input type="checkbox" id="sendConfirmation" defaultChecked />
                      Send confirmation email
                    </label>
                  </div>
                </div>

                <div className="form-actions">
                  <button
                    className="modal-btn modal-btn-secondary"
                    onClick={() => setScheduleModal({ show: false, agentId: null })}
                  >
                    Cancel
                  </button>
                  <button
                    className="modal-btn modal-btn-primary"
                    onClick={() => {
                      // Collect all form data
                      const schedule = {
                        timezone: document.getElementById('timezone').value,
                        maxHours: document.getElementById('maxHours').value,
                        breakDuration: document.getElementById('breakDuration').value,
                        preferredShift: document.getElementById('preferredShift').value,
                        notes: document.getElementById('scheduleNotes').value,
                        notifyAgent: document.getElementById('notifyScheduleChange').checked,
                        updateCalendar: document.getElementById('updateCalendar').checked,
                        sendConfirmation: document.getElementById('sendConfirmation').checked,
                        weeklySchedule: {}
                      };

                      // Collect weekly schedule
                      ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach(day => {
                        const isChecked = document.getElementById(`day-${day}`).checked;
                        const startTime = document.getElementById(`start-${day}`).value;
                        const endTime = document.getElementById(`end-${day}`).value;

                        schedule.weeklySchedule[day] = {
                          enabled: isChecked,
                          start: startTime,
                          end: endTime
                        };
                      });

                      handleUpdateSchedule(scheduleModal.agentId, schedule);
                    }}
                  >
                    💾 Update Schedule
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AgentPanel({ data, currentUser, setData, setUserLoginState, showNotification }) {
  const navigate = useNavigate();
  const myLeads = data.leads.filter((lead) => lead.assignedToAgent === currentUser.id);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [filterCountry, setFilterCountry] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterFunnel, setFilterFunnel] = useState('');
  const [filterAffiliate, setFilterAffiliate] = useState('');
  const [filterLastComment, setFilterLastComment] = useState('');
  const [filterRegistered, setFilterRegistered] = useState('');
  const [activeFilterDropdown, setActiveFilterDropdown] = useState('');
  const [sortColumn, setSortColumn] = useState('');
  const [sortDirection, setSortDirection] = useState('asc');
  const [activeTab, setActiveTab] = useState('leads');
  const firstLead = myLeads[0];

  // Load filters from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('agentFilters');
    if (saved) {
      const filters = JSON.parse(saved);
      setFilterCountry(filters.country || '');
      setFilterStatus(filters.status || '');
      setFilterFunnel(filters.funnel || '');
      setFilterAffiliate(filters.affiliate || '');
      setFilterLastComment(filters.lastComment || '');
      setFilterRegistered(filters.registered || '');
      setSortColumn(filters.sortColumn || '');
      setSortDirection(filters.sortDirection || 'asc');
    }
  }, []);

  // Keyboard navigation for dropdowns
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!activeFilterDropdown) return;
      const dropdown = document.querySelector('.column-filter-menu');
      if (!dropdown) return;
      const options = dropdown.querySelectorAll('option');
      let currentIndex = Array.from(options).findIndex(opt => opt.selected);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        currentIndex = Math.min(currentIndex + 1, options.length - 1);
        options[currentIndex].selected = true;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        currentIndex = Math.max(currentIndex - 1, 0);
        options[currentIndex].selected = true;
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const select = dropdown.querySelector('select');
        if (select) handleFilterChange(activeFilterDropdown, select.value);
      } else if (e.key === 'Escape') {
        setActiveFilterDropdown('');
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [activeFilterDropdown]);

  const handleFilterChange = (column, value) => {
    if (column === 'country') setFilterCountry(value);
    if (column === 'status') setFilterStatus(value);
    if (column === 'funnel') setFilterFunnel(value);
    if (column === 'affiliate') setFilterAffiliate(value);
    if (column === 'lastComment') setFilterLastComment(value);
    if (column === 'registered') setFilterRegistered(value);
    setActiveFilterDropdown('');
  };

  const handleClearAll = () => {
    setFilterCountry('');
    setFilterStatus('');
    setFilterFunnel('');
    setFilterAffiliate('');
    setFilterLastComment('');
    setFilterRegistered('');
    setSortColumn('');
    setSortDirection('asc');
    setSearch('');
    setPage(1);
  };

  const handleSort = (column) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const countries = Array.from(new Set(myLeads.map((lead) => lead.country || '').filter(Boolean))).sort();
  const statuses = Array.from(new Set(myLeads.map((lead) => normalizeStage(lead.stage || '')).filter(Boolean))).sort();
  const funnels = Array.from(new Set(myLeads.map((lead) => lead.funnel || '').filter(Boolean))).sort();
  const affiliates = Array.from(new Set(myLeads.map((lead) => lead.affiliate || '').filter(Boolean))).sort();
  const lastComments = Array.from(new Set(myLeads.map((lead) => lead.lastCommentDate || '').filter(Boolean))).sort();
  const registeredDates = Array.from(new Set(myLeads.map((lead) => lead.registeredDate || '').filter(Boolean))).sort();

  const filteredLeads = myLeads.filter((lead) => {
    const lower = search.toLowerCase();
    const stage = normalizeStage(lead.stage || '');

    if (filterCountry && lead.country !== filterCountry) return false;
    if (filterStatus && stage !== filterStatus) return false;
    if (filterFunnel && (lead.funnel || '') !== filterFunnel) return false;
    if (filterAffiliate && (lead.affiliate || '') !== filterAffiliate) return false;
    if (filterLastComment && (lead.lastCommentDate || '') !== filterLastComment) return false;
    if (filterRegistered && (lead.registeredDate || '') !== filterRegistered) return false;

    return (
      lead.id.toLowerCase().includes(lower) ||
      lead.firstName.toLowerCase().includes(lower) ||
      lead.lastName.toLowerCase().includes(lower) ||
      lead.phone.toLowerCase().includes(lower) ||
      lead.email.toLowerCase().includes(lower) ||
      lead.country.toLowerCase().includes(lower) ||
      (lead.funnel || '').toLowerCase().includes(lower) ||
      (lead.affiliate || '').toLowerCase().includes(lower) ||
      stage.toLowerCase().includes(lower)
    );
  });

  const sortedLeads = [...filteredLeads].sort((a, b) => {
    if (!sortColumn) return 0;
    let aVal, bVal;
    switch (sortColumn) {
      case 'firstName': aVal = a.firstName; bVal = b.firstName; break;
      case 'lastName': aVal = a.lastName; bVal = b.lastName; break;
      case 'country': aVal = a.country; bVal = b.country; break;
      case 'status': aVal = normalizeStage(a.stage); bVal = normalizeStage(b.stage); break;
      case 'funnel': aVal = a.funnel || ''; bVal = b.funnel || ''; break;
      case 'affiliate': aVal = a.affiliate || ''; bVal = b.affiliate || ''; break;
      case 'lastComment': aVal = a.lastCommentDate || ''; bVal = b.lastCommentDate || ''; break;
      case 'registered': aVal = a.registeredDate || ''; bVal = b.registeredDate || ''; break;
      default: return 0;
    }
    if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  const pendingAppointments = myLeads
    .flatMap((lead) => (lead.appointments || []).map((appt) => ({
      ...appt,
      leadName: `${lead.firstName} ${lead.lastName}`,
      leadId: lead.id,
    })))
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  const totalPages = Math.max(1, Math.ceil(sortedLeads.length / pageSize));
  useEffect(() => {
    setPage(1);
  }, [search, pageSize, myLeads.length]);

  const pagedLeads = sortedLeads.slice((page - 1) * pageSize, page * pageSize);

  if (!currentUser) {
    return (
      <div className="card">
        <h2>Agent Portfolio</h2>
        <p>No agent data found. Please select or login as an Agent.</p>
      </div>
    );
  }

  return (
    <div className="card agent-portfolio">
      <div className="agent-hero">
        <div>
          <h2>Agent Portfolio</h2>
          <p>{currentUser.name} - {getTeamName(currentUser.teamId, data.teams)} / {getOfficeName(currentUser.officeId, data.offices)}</p>
        </div>
        <div className="agent-status-chip">{currentUser.isLoggedIn ? 'Online' : 'Offline'}</div>
      </div>

      <div className="agent-tab-row" style={{ marginBottom: 14 }}>
        {['leads', 'notifications', 'deposits'].map((tab) => (
          <button
            key={tab}
            className={`small-btn ${activeTab === tab ? 'active-tab' : ''}`}
            onClick={() => setActiveTab(tab)}
            aria-label={`Switch to ${tab}`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {pendingAppointments.length > 0 && (
        <div className="card" style={{ background: '#101f38', marginBottom: 12 }}>
          <h3>Pending Appointments</h3>
          <ul className="pending-appointments-list">
            {pendingAppointments.slice(0, 8).map((appt) => (
              <li key={`${appt.id}-${appt.leadId}`}>
                <strong>{appt.date} {appt.time}</strong> - {appt.title || 'Untitled'} for {appt.leadName}
              </li>
            ))}
          </ul>
          {pendingAppointments.length > 8 && <small>{pendingAppointments.length} upcoming appointments total</small>}
        </div>
      )}

      {activeTab === 'leads' && (
        <>
          <div className="agent-tools-row" style={{ marginBottom: 12 }}>
            <input type="text" className="input" placeholder="Search leads..." value={search} onChange={(e) => setSearch(e.target.value)} />
            <label>
              Page size:
              <select className="small-select" value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
                {[25, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}
              </select>
            </label>
            <button className="small-btn" onClick={handleClearAll}>Clear All Filters</button>
          </div>

          <div className="lead-table-wrapper">
            <table className="table lead-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th onClick={() => handleSort('firstName')} className="sortable">
                    First {sortColumn === 'firstName' ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}
                  </th>
                  <th onClick={() => handleSort('lastName')} className="sortable">
                    Last {sortColumn === 'lastName' ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}
                  </th>
                  <th>Online</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th className={`filter-column ${filterCountry ? 'filtered' : ''}`}>
                    Country
                    <button className="column-filter-btn" onClick={() => setActiveFilterDropdown(activeFilterDropdown === 'country' ? '' : 'country')} aria-label="Filter Country">v</button>
                    {activeFilterDropdown === 'country' && (
                      <>
                        <input type="text" className="column-filter-search" placeholder="Search countries..." onChange={(e) => {}} />
                        <div className="column-filter-menu">
                          <select value={filterCountry} onChange={(e) => handleFilterChange('country', e.target.value)}>
                            <option value="">All</option>
                            {countries.map((c) => <option key={c} value={c}>{c}</option>)}
                          </select>
                          <div className="column-filter-actions">
                            <button className="small-btn" onClick={() => { setFilterCountry(''); setActiveFilterDropdown(''); }}>Clear</button>
                          </div>
                        </div>
                      </>
                    )}
                  </th>
                  <th className={`filter-column ${filterStatus ? 'filtered' : ''}`}>
                    Status
                    <button className="column-filter-btn" onClick={() => setActiveFilterDropdown(activeFilterDropdown === 'status' ? '' : 'status')} aria-label="Filter Status">v</button>
                    {activeFilterDropdown === 'status' && (
                      <>
                        <input type="text" className="column-filter-search" placeholder="Search statuses..." onChange={(e) => {}} />
                        <div className="column-filter-menu">
                          <select value={filterStatus} onChange={(e) => handleFilterChange('status', e.target.value)}>
                            <option value="">All</option>
                            {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                          <div className="column-filter-actions">
                            <button className="small-btn" onClick={() => { setFilterStatus(''); setActiveFilterDropdown(''); }}>Clear</button>
                          </div>
                        </div>
                      </>
                    )}
                  </th>
                  <th className={`filter-column ${filterFunnel ? 'filtered' : ''}`}>
                    Funnel
                    <button className="column-filter-btn" onClick={() => setActiveFilterDropdown(activeFilterDropdown === 'funnel' ? '' : 'funnel')} aria-label="Filter Funnel">v</button>
                    {activeFilterDropdown === 'funnel' && (
                      <>
                        <input type="text" className="column-filter-search" placeholder="Search funnels..." onChange={(e) => {}} />
                        <div className="column-filter-menu">
                          <select value={filterFunnel} onChange={(e) => handleFilterChange('funnel', e.target.value)}>
                            <option value="">All</option>
                            {funnels.map((f) => <option key={f} value={f}>{f}</option>)}
                          </select>
                          <div className="column-filter-actions">
                            <button className="small-btn" onClick={() => { setFilterFunnel(''); setActiveFilterDropdown(''); }}>Clear</button>
                          </div>
                        </div>
                      </>
                    )}
                  </th>
                  <th className={`filter-column ${filterAffiliate ? 'filtered' : ''}`}>
                    Affiliate
                    <button className="column-filter-btn" onClick={() => setActiveFilterDropdown(activeFilterDropdown === 'affiliate' ? '' : 'affiliate')} aria-label="Filter Affiliate">v</button>
                    {activeFilterDropdown === 'affiliate' && (
                      <>
                        <input type="text" className="column-filter-search" placeholder="Search affiliates..." onChange={(e) => {}} />
                        <div className="column-filter-menu">
                          <select value={filterAffiliate} onChange={(e) => handleFilterChange('affiliate', e.target.value)}>
                            <option value="">All</option>
                            {affiliates.map((a) => <option key={a} value={a}>{a}</option>)}
                          </select>
                          <div className="column-filter-actions">
                            <button className="small-btn" onClick={() => { setFilterAffiliate(''); setActiveFilterDropdown(''); }}>Clear</button>
                          </div>
                        </div>
                      </>
                    )}
                  </th>
                  <th className={`filter-column ${filterLastComment ? 'filtered' : ''}`}>
                    Last Comment
                    <button className="column-filter-btn" onClick={() => setActiveFilterDropdown(activeFilterDropdown === 'lastComment' ? '' : 'lastComment')} aria-label="Filter Last Comment">v</button>
                    {activeFilterDropdown === 'lastComment' && (
                      <>
                        <input type="text" className="column-filter-search" placeholder="Search dates..." onChange={(e) => {}} />
                        <div className="column-filter-menu">
                          <select value={filterLastComment} onChange={(e) => handleFilterChange('lastComment', e.target.value)}>
                            <option value="">All</option>
                            {lastComments.map((l) => <option key={l} value={l}>{l}</option>)}
                          </select>
                          <div className="column-filter-actions">
                            <button className="small-btn" onClick={() => { setFilterLastComment(''); setActiveFilterDropdown(''); }}>Clear</button>
                          </div>
                        </div>
                      </>
                    )}
                  </th>
                  <th className={`filter-column ${filterRegistered ? 'filtered' : ''}`}>
                    Registered
                    <button className="column-filter-btn" onClick={() => setActiveFilterDropdown(activeFilterDropdown === 'registered' ? '' : 'registered')} aria-label="Filter Registered">v</button>
                    {activeFilterDropdown === 'registered' && (
                      <>
                        <input type="text" className="column-filter-search" placeholder="Search dates..." onChange={(e) => {}} />
                        <div className="column-filter-menu">
                          <select value={filterRegistered} onChange={(e) => handleFilterChange('registered', e.target.value)}>
                            <option value="">All</option>
                            {registeredDates.map((d) => <option key={d} value={d}>{d}</option>)}
                          </select>
                          <div className="column-filter-actions">
                            <button className="small-btn" onClick={() => { setFilterRegistered(''); setActiveFilterDropdown(''); }}>Clear</button>
                          </div>
                        </div>
                      </>
                    )}
                  </th>
                </tr>
              </thead>
              <tbody>
                {pagedLeads.map((lead) => (
                  <tr key={lead.id} onClick={() => navigate(`/admin/agent/${currentUser.id}/lead/${lead.id}`)}>
                    <td>{formatLeadId(lead.id)}</td>
                    <td>{lead.firstName}</td>
                    <td>{lead.lastName}</td>
                    <td>
                      <span className={`online-dot ${lead.isOnline ? 'online' : 'offline'}`} title={lead.isOnline ? 'Online' : 'Offline'}></span>
                    </td>
                    <td>{lead.phone}</td>
                    <td>{lead.email}</td>
                    <td>{getCountryFlag(lead.countryCode, lead.country)}</td>
                    <td><span className={`status-chip ${statusClass(normalizeStage(lead.stage))}`}>{normalizeStage(lead.stage)}</span></td>
                    <td>{lead.funnel || '-'}</td>
                    <td>{lead.affiliate || '-'}</td>
                    <td>{lead.lastCommentDate || '-'}</td>
                    <td>{lead.registeredDate || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredLeads.length === 0 && <div className="empty-state">No assigned leads</div>}
          </div>

          <div className="table-controls" style={{ marginTop: 12 }}>
            <span>Showing {pagedLeads.length} of {sortedLeads.length} leads</span>
            <button className="small-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page}/{totalPages}</span>
            <button className="small-btn" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>
      )}

      {activeTab === 'notifications' && (
        <div className="card">
          <h3>Notifications</h3>
          <ul>
            {myLeads.length > 0 ? myLeads.map((lead) => (
              <li key={lead.id}>{`Lead ${lead.name} status is ${normalizeStage(lead.stage)}, last comment ${lead.lastCommentDate}`}</li>
            )) : <li>No notifications yet.</li>}
          </ul>
        </div>
      )}

      {activeTab === 'deposits' && (() => {
        const depositLeads = myLeads.filter((lead) => lead.depositRecord && ['Deposit', 'Failed Deposit'].includes(lead.depositRecord.status));
        return (
          <div className="card">
            <h3>Deposits</h3>
            {depositLeads.length === 0 ? (
              <p>There are no deposit records yet. This panel is reserved for CRM deposit tracking.</p>
            ) : (
              <div className="deposit-list">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Client</th>
                      <th>Stage</th>
                      <th>Amount</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {depositLeads.map((lead) => (
                      <tr key={lead.id}>
                        <td>{lead.firstName} {lead.lastName}</td>
                        <td>{lead.depositRecord.status}</td>
                        <td>{Number(lead.depositRecord.amount).toFixed(2)}</td>
                        <td>{lead.depositRecord.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })()}

    </div>
  );
}

function AgentLeadDetail({ data, updateLead, showNotification }) {
  const { userId, leadId } = useParams();
  const navigate = useNavigate();
  const agentLeads = data.leads.filter((l) => l.assignedToAgent === userId);
  const lead = agentLeads.find((l) => l.id === leadId);
  const [status, setStatus] = useState(normalizeStage(lead?.stage || 'New'));
  const [comment, setComment] = useState(lead?.comment || '');
  const [passwordInput, setPasswordInput] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [clientChat, setClientChat] = useState(lead?.chatMessages || []);
  const [appointmentDate, setAppointmentDate] = useState('');
  const [appointmentTime, setAppointmentTime] = useState('');
  const [appointmentTitle, setAppointmentTitle] = useState('');
  const [appointmentNotes, setAppointmentNotes] = useState('');
  const [showAppointmentModal, setShowAppointmentModal] = useState(false);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositStatus, setDepositStatus] = useState('');
  const [prevStatus, setPrevStatus] = useState('');
  const [showClientPassword, setShowClientPassword] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [showTxModal, setShowTxModal] = useState(false);
  const [txType, setTxType] = useState('Deposit');
  const [txAmount, setTxAmount] = useState('');
  const [txAsset, setTxAsset] = useState('USD');
  const [txDesc, setTxDesc] = useState('');
  const [txStatus, setTxStatus] = useState('Completed');
  const [txDate, setTxDate] = useState(new Date().toISOString().slice(0, 10));
  const chatEndRef = useRef(null);

  useEffect(() => {
    setClientChat(lead?.chatMessages || []);
  }, [lead?.id, lead?.chatMessages]);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [clientChat, showChatModal]);

  const handleSetClientPassword = () => {
    if (!lead || !passwordInput.trim()) return;
    updateLead(lead.id, { clientPassword: passwordInput.trim() });
    setPasswordInput('');
    showNotification(`Client password updated for ${lead.firstName} ${lead.lastName}`);
  };

  const handleAddTransaction = () => {
    if (!txAmount || Number(txAmount) <= 0) {
      showNotification('Please enter a valid amount.');
      return;
    }
    const newTx = {
      id: `tx-${Date.now()}`,
      type: txType,
      amount: txAmount,
      asset: txAsset,
      description: txDesc,
      status: txStatus,
      date: txDate,
    };
    const currentTxs = lead.transactions || [];
    updateLead(lead.id, { transactions: [...currentTxs, newTx] });
    setTxAmount('');
    setTxDesc('');
    setShowTxModal(false);
    showNotification(`Transaction added: ${txType} ${txAmount} ${txAsset}`);
  };

  const handleDeleteTransaction = (txId) => {
    const updated = (lead.transactions || []).filter(tx => tx.id !== txId);
    updateLead(lead.id, { transactions: updated });
    showNotification('Transaction removed.');
  };

  useEffect(() => {
    if (lead) {
      setStatus(normalizeStage(lead.stage || 'New'));
      setComment(lead.comment || '');
    }
  }, [lead?.id, lead?.stage, lead?.comment]);

  const handleSendClientMessage = () => {
    if (!lead || !chatInput.trim()) return;
    const message = { id: `${Date.now()}`, sender: 'agent', text: chatInput.trim(), date: new Date().toLocaleTimeString() };
    const nextChat = [...clientChat, message];
    setClientChat(nextChat);
    updateLead(lead.id, { chatMessages: nextChat });
    setChatInput('');

    setTimeout(() => {
      const response = { id: `${Date.now()}-c`, sender: 'client', text: `Hi ${lead.firstName}, I got your message and I am checking on it.`, date: new Date().toLocaleTimeString() };
      setClientChat((prev) => {
        const updated = [...prev, response];
        return updated;
      });
      updateLead(lead.id, { chatMessages: [...(lead.chatMessages || []), message, { id: `${Date.now()}-c`, sender: 'client', text: `Hi ${lead.firstName}, I got your message and I am checking on it.`, date: new Date().toLocaleTimeString() }] });
      showNotification(`Client ${lead.firstName} sent a reply`);
    }, 1200);
  };

  if (!lead) {
    return (
      <div className="card">
        <h2>Lead Not Found</h2>
        <p>This lead either does not exist or is not assigned to this agent.</p>
        <button className="small-btn" onClick={() => navigate(`/admin/agent/${userId}`)}>Back to leads</button>
      </div>
    );
  }

  const currentIndex = agentLeads.findIndex((l) => l.id === lead.id);
  const prevLead = agentLeads[currentIndex - 1] || null;
  const nextLead = agentLeads[currentIndex + 1] || null;

  const handleStatusChange = (newStatus) => {
    if (newStatus === status) return;
    setPrevStatus(status);
    setStatus(newStatus);
    if (newStatus === 'Deposit' || newStatus === 'Failed Deposit') {
      setDepositStatus(newStatus);
      setDepositAmount('');
      setShowDepositModal(true);
    }
  };

  const handleConfirmDeposit = () => {
    const amount = Number(depositAmount);
    if (!lead || isNaN(amount) || amount <= 0) {
      showNotification('Please enter a valid deposit amount.');
      return;
    }

    const depositEntry = {
      status: depositStatus,
      amount,
      date: new Date().toISOString().slice(0, 10),
    };

    updateLead(lead.id, {
      stage: depositStatus,
      depositRecord: depositEntry,
      lastCommentDate: new Date().toISOString().slice(0, 10),
    });

    setShowDepositModal(false);
    setDepositAmount('');
    setPrevStatus('');

    showNotification(`Deposit ${depositStatus === 'Deposit' ? 'confirmed' : 'marked as failed'}: ${amount}`);
  };

  const handleSave = () => {
    const needsDeposit = (status === 'Deposit' || status === 'Failed Deposit') && (!lead.depositRecord || lead.depositRecord.status !== status);
    if (needsDeposit) {
      setDepositStatus(status);
      setShowDepositModal(true);
      showNotification('Please enter deposit amount before saving.');
      return;
    }

    updateLead(lead.id, { stage: status, comment, lastCommentDate: new Date().toISOString().slice(0, 10) });
    showNotification('Lead updated successfully.');
    navigate(`/admin/agent/${userId}`);
  };

  const handleAddComment = () => {
    if (!comment.trim()) return;
    const newEntry = { text: comment.trim(), by: `Agent ${userId === 'agent1' ? '1' : userId === 'agent2' ? '2' : '1'}`, date: new Date().toISOString().slice(0, 10) };
    const nextHistory = [...(lead.commentHistory || []), newEntry].slice(-100);
    updateLead(lead.id, { commentHistory: nextHistory, comment, lastCommentDate: new Date().toISOString().slice(0, 10) });
    showNotification('Comment posted successfully.');
    setComment('');
  };

  const handleAddAppointment = () => {
    if (!appointmentDate || !appointmentTime || !appointmentTitle.trim()) {
      showNotification('Date, time, and title are required to create appointment.');
      return;
    }
    const newAppointment = {
      id: `${Date.now()}`,
      date: appointmentDate,
      time: appointmentTime,
      title: appointmentTitle.trim(),
      notes: appointmentNotes.trim() || 'No additional notes',
      createdBy: `Agent ${userId === 'agent1' ? '1' : userId === 'agent2' ? '2' : '1'}`,
    };
    const nextAppointments = [...(lead.appointments || []), newAppointment].slice(-50);
    updateLead(lead.id, { appointments: nextAppointments });
    showNotification('Appointment scheduled successfully.');
    setAppointmentDate('');
    setAppointmentTime('');
    setAppointmentTitle('');
    setAppointmentNotes('');
    setShowAppointmentModal(false);
  };

  const placeholderCommentHistory = Array.from({ length: 20 }, (_, i) => ({

    text: `Agent ${i % 3 + 1} comment ${i + 1}: client follow-up, experience and next action.`,
    by: `Agent ${i % 3 + 1}`,
    date: `2026-04-${String((i % 30) + 1).padStart(2, '0')}`,
  }));

  const commentHistorySource = (lead.commentHistory && lead.commentHistory.length > 0) ? lead.commentHistory : placeholderCommentHistory;
  const commentHistory = commentHistorySource.filter((entry) => /agent/i.test(entry.by));

  return (
    <div className="card agent-profile-full">
      <div className="panel-header">
        <div className="nav-left">
          <button className="small-btn" onClick={() => navigate(`/admin/agent/${userId}`)}>← Back to leads</button>
        </div>
        <div className="nav-right">
          <button className="small-btn" onClick={() => prevLead && navigate(`/admin/agent/${userId}/lead/${prevLead.id}`)} disabled={!prevLead}>◀ Prev</button>
          <button className="small-btn" onClick={() => nextLead && navigate(`/admin/agent/${userId}/lead/${nextLead.id}`)} disabled={!nextLead}>Next ▶</button>
        </div>
      </div>
      <div className="section-title" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <h2>Client Profile: {lead.firstName} {lead.lastName}</h2>
          <span className={`online-dot ${lead.isOnline ? 'online' : 'offline'}`} title={lead.isOnline ? 'Online' : 'Offline'} />
          <span style={{ color: lead.isOnline ? '#45d2a0' : '#9ca3af', fontWeight: 600 }}>{lead.isOnline ? 'Online' : 'Offline'}</span>
        </div>
        <div className="profile-action-buttons" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button className="small-btn action-btn deposit-btn" onClick={() => setShowDepositModal(true)} title="View deposit history">💰 Deposits</button>
          <button className="small-btn action-btn withdraw-btn" onClick={() => setShowWithdrawModal(true)} title="View withdrawal history">💸 Withdrawals</button>
          <button className="small-btn action-btn activity-btn" onClick={() => setShowActivityModal(true)} title="View client activity">📊 Activity</button>
          <button className="small-btn action-btn appointment-btn" onClick={() => setShowAppointmentModal(true)} title="Schedule appointment">⏰</button>
          <button className="small-btn action-btn security-btn" onClick={() => setShowSecurityModal(true)}>Client Security</button>
          <button className="small-btn action-btn support-btn" onClick={() => setShowChatModal(true)}>Client Support Chat</button>
          <button className="small-btn action-btn" style={{ background: '#2B3139', color: '#F0B90B', border: '1px solid #F0B90B' }} onClick={() => setShowTxModal(true)}>💳 Transactions</button>
          <button
            className="small-btn action-btn login-btn"
            onClick={() => {
              const clientEmailEnc = encodeURIComponent(lead.email || '');
              const clientNameEnc = encodeURIComponent(`${lead.firstName || ''} ${lead.lastName || ''}`.trim());
              const url = `${window.location.origin}/login?clientEmail=${clientEmailEnc}&clientName=${clientNameEnc}&autoLogin=1`;
              window.location.href = url;
            }}
          >
            Enter Client Account
          </button>
        </div>
      </div>

      <div className="detail-grid detail-grid-three">
        <div className="detail-column">
          <div className="detail-row"><span className="label">ID</span><span className="value">{formatLeadId(lead.id)}</span></div>
          <div className="detail-row"><span className="label">Name</span><span className="value">{lead.firstName} {lead.lastName}</span></div>
          <div className="detail-row"><span className="label">Phone</span><span className="value">{lead.phone} <button type="button" className="copy-icon" onClick={() => { navigator.clipboard.writeText(lead.phone); showNotification('Phone copied to clipboard'); }} aria-label="Copy phone"><svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><path d="M16 1H4C2.9 1 2 1.9 2 3V17H4V3H16V1ZM19 5H8C6.9 5 6 5.9 6 7V21C6 22.1 6.9 23 8 23H19C20.1 23 21 22.1 21 21V7C21 5.9 20.1 5 19 5ZM19 21H8V7H19V21Z"/></svg></button></span></div>
          <div className="detail-row"><span className="label">Email</span><span className="value">{lead.email} <button type="button" className="copy-icon" onClick={() => { navigator.clipboard.writeText(lead.email); showNotification('Email copied to clipboard'); }} aria-label="Copy email"><svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><path d="M16 1H4C2.9 1 2 1.9 2 3V17H4V3H16V1ZM19 5H8C6.9 5 6 5.9 6 7V21C6 22.1 6.9 23 8 23H19C20.1 23 21 22.1 21 21V7C21 5.9 20.1 5 19 5ZM19 21H8V7H19V21Z"/></svg></button></span></div>
          <div className="detail-row"><span className="label">Country</span><span className="value">{getCountryFlag(lead.countryCode, lead.country)}</span></div>
        </div>
        <div className="detail-column">
          <div className="detail-row"><span className="label">Office</span><span className="value">{getOfficeName(lead.assignedToOffice, data.offices)}</span></div>
          <div className="detail-row"><span className="label">Team</span><span className="value">{getTeamName(lead.assignedToTeam, data.teams)}</span></div>
          <div className="detail-row"><span className="label">Assigned To</span><span className="value">{getUserName(lead.assignedToAgent, data.users)}</span></div>
          <div className="detail-row"><span className="label">Assigned By</span><span className="value">{lead.assignedBy || '-'}</span></div>
          <div className="detail-row"><span className="label">Funnel</span><span className="value">{lead.funnel || '-'}</span></div>
          <div className="detail-row"><span className="label">Affiliate</span><span className="value">{lead.affiliate || '-'}</span></div>
        </div>
        <div className="detail-column">
          <div className="detail-row"><span className="label">Stage</span><span className={`status-chip ${statusClass(status)}`}>{status}</span></div>
          <div className="field-group status-dropdown-right">
            <label>Status</label>
            <select value={status} onChange={(e) => handleStatusChange(e.target.value)}>
              {LEAD_STATUSES.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>
          <div className="detail-row"><span className="label">Last Comment</span><span className="value">{lead.lastCommentDate || '-'}</span></div>
          <div className="detail-row"><span className="label">Registered</span><span className="value">{lead.registeredDate || '-'}</span></div>
        </div>
      </div>

      <div className="profile-grid">
        <div className="profile-column comment-column">
          <div className="field-group">
            <label>Comment</label>
            <div className="comment-input-area">
              <textarea rows={14} value={comment} onChange={(e) => setComment(e.target.value)} />
              <div className="comment-input-actions">
                <button className="post-comment-btn" onClick={handleAddComment} disabled={!comment.trim()}>Save</button>
              </div>
            </div>
          </div>

          <div className="card" style={{ background: '#111f33', marginTop: 12 }}>
            <h3>Comment History</h3>
            {commentHistory.length === 0 ? (
              <p>No agent comments yet. Please add client interaction notes.</p>
            ) : (
              <div className="comment-history-container">
                <ul className="comment-history-list">
                  {[...commentHistory].reverse().map((entry, idx) => (
                    <li key={idx} className="comment-history-item">
                      <div className="comment-meta">
                        <span className="comment-author">{entry.by || 'Unknown Agent'}</span>
                        <span className="comment-date">{entry.date}</span>
                      </div>
                      <div className="comment-text">{entry.text}</div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card" style={{ background: '#111f33', marginTop: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>Transaction History</h3>
          <button className="small-btn" style={{ background: '#F0B90B', color: '#0B0E11', fontWeight: 700 }} onClick={() => setShowTxModal(true)}>+ Add Transaction</button>
        </div>
        {(!lead.transactions || lead.transactions.length === 0) ? (
          <p style={{ color: '#848E9C', textAlign: 'center', padding: 20 }}>No transactions recorded for this client.</p>
        ) : (
          <table className="table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Asset</th>
                <th>Status</th>
                <th>Description</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {[...lead.transactions].reverse().map((tx) => (
                <tr key={tx.id}>
                  <td>{tx.date}</td>
                  <td><span style={{ color: tx.type === 'Deposit' ? '#0ecb81' : tx.type === 'Withdrawal' ? '#f6465d' : '#F0B90B', fontWeight: 600 }}>{tx.type}</span></td>
                  <td style={{ fontWeight: 600 }}>{tx.amount}</td>
                  <td>{tx.asset}</td>
                  <td><span style={{ color: tx.status === 'Completed' ? '#0ecb81' : tx.status === 'Pending' ? '#F0B90B' : '#f6465d' }}>{tx.status}</span></td>
                  <td style={{ color: '#848E9C' }}>{tx.description || '-'}</td>
                  <td>
                    <button className="small-btn" style={{ color: '#f6465d', background: 'transparent', border: '1px solid #f6465d', padding: '2px 8px', fontSize: 12 }} onClick={() => handleDeleteTransaction(tx.id)}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showTxModal && (
        <div className="modal-overlay" onClick={() => setShowTxModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Transaction — {lead.firstName} {lead.lastName}</h3>
              <button className="small-btn" onClick={() => setShowTxModal(false)}>Close</button>
            </div>
            <div className="super-admin-form-row" style={{ flexWrap: 'wrap', gap: 12 }}>
              <div className="field-group" style={{ flex: 1, minWidth: 140 }}>
                <label>Type</label>
                <select className="input" value={txType} onChange={e => setTxType(e.target.value)}>
                  <option>Deposit</option>
                  <option>Withdrawal</option>
                  <option>Credit</option>
                  <option>Debit</option>
                  <option>Bonus</option>
                  <option>Fee</option>
                </select>
              </div>
              <div className="field-group" style={{ flex: 1, minWidth: 140 }}>
                <label>Amount</label>
                <input className="input" type="number" min="0" step="0.01" value={txAmount} onChange={e => setTxAmount(e.target.value)} placeholder="0.00" />
              </div>
              <div className="field-group" style={{ flex: 1, minWidth: 120 }}>
                <label>Asset / Currency</label>
                <select className="input" value={txAsset} onChange={e => setTxAsset(e.target.value)}>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="BTC">BTC</option>
                  <option value="ETH">ETH</option>
                  <option value="USDT">USDT</option>
                </select>
              </div>
              <div className="field-group" style={{ flex: 1, minWidth: 120 }}>
                <label>Status</label>
                <select className="input" value={txStatus} onChange={e => setTxStatus(e.target.value)}>
                  <option>Completed</option>
                  <option>Pending</option>
                  <option>Failed</option>
                  <option>Cancelled</option>
                </select>
              </div>
              <div className="field-group" style={{ flex: 1, minWidth: 140 }}>
                <label>Date</label>
                <input className="input" type="date" value={txDate} onChange={e => setTxDate(e.target.value)} />
              </div>
            </div>
            <div className="field-group">
              <label>Description (optional)</label>
              <input className="input" type="text" value={txDesc} onChange={e => setTxDesc(e.target.value)} placeholder="e.g., Initial client deposit" />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
              <button className="small-btn" onClick={() => setShowTxModal(false)}>Cancel</button>
              <button className="small-btn" style={{ background: '#F0B90B', color: '#0B0E11', fontWeight: 700 }} onClick={handleAddTransaction} disabled={!txAmount || Number(txAmount) <= 0}>Save Transaction</button>
            </div>
          </div>
        </div>
      )}

      {showAppointmentModal && (
        <div className="modal-overlay" onClick={() => setShowAppointmentModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Schedule Appointment for {lead.firstName} {lead.lastName}</h3>
              <button className="small-btn" onClick={() => setShowAppointmentModal(false)}>Close</button>
            </div>
            <div className="field-group">
              <label>Title</label>
              <input className="input" type="text" value={appointmentTitle} placeholder="e.g., Proposal meeting" onChange={(e) => setAppointmentTitle(e.target.value)} />
            </div>
            <div className="field-group">
              <label>Date</label>
              <input className="input" type="date" value={appointmentDate} onChange={(e) => setAppointmentDate(e.target.value)} />
            </div>
            <div className="field-group">
              <label>Time</label>
              <input className="input" type="time" value={appointmentTime} onChange={(e) => setAppointmentTime(e.target.value)} />
            </div>
            <div className="field-group">
              <label>Notes</label>
              <textarea className="input" rows={4} value={appointmentNotes} placeholder="Optional notes" onChange={(e) => setAppointmentNotes(e.target.value)} />
            </div>
            <div className="comment-input-actions" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
              <button className="post-comment-btn" onClick={handleAddAppointment} disabled={!appointmentDate || !appointmentTime || !appointmentTitle.trim()}>Save Appointment</button>
            </div>
          </div>
        </div>
      )}

      {showSecurityModal && (
        <div className="modal-overlay" onClick={() => setShowSecurityModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Client Security for {lead.firstName}</h3>
              <button className="small-btn" onClick={() => setShowSecurityModal(false)}>Close</button>
            </div>
            <div className="field-group" style={{ marginBottom: 12 }}>
              <label>Current Password</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  className="input"
                  type={showClientPassword ? 'text' : 'password'}
                  value={lead.clientPassword || ''}
                  readOnly
                  placeholder="Not set"
                  style={{ flex: 1 }}
                />
                <button
                  className="small-btn"
                  type="button"
                  onClick={() => setShowClientPassword((prev) => !prev)}
                >
                  {showClientPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <div className="field-group" style={{ marginBottom: 12 }}>
              <label>New Password</label>
              <input className="input" type="password" value={passwordInput} placeholder="Enter new password" onChange={(e) => setPasswordInput(e.target.value)} autoComplete="new-password" />
            </div>
            <div className="row" style={{ gap: 8, marginBottom: 12 }}>
              <button className="small-btn" onClick={handleSetClientPassword} disabled={!passwordInput.trim()}>Save Password</button>
            </div>
          </div>
        </div>
      )}

      {showChatModal && (
        <div className="modal-overlay" onClick={() => setShowChatModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Support Chat with {lead.firstName}</h3>
              <button className="small-btn" onClick={() => setShowChatModal(false)}>Close</button>
            </div>
            <div className="chat-window">
              <div className="chat-header">
                <span>{lead.firstName} {lead.lastName}</span>
                <span className={`online-dot ${lead.isOnline ? 'online' : 'offline'}`} />
              </div>
              <div className="chat-box">
                {clientChat.length === 0 && <div className="chat-empty">No messages yet. Start the chat below.</div>}
                {clientChat.map((msg) => (
                  <div key={msg.id} className={`chat-message ${msg.sender === 'agent' ? 'chat-agent' : 'chat-client'}`}>
                    <div className="chat-bubble">
                      <span>{msg.text}</span>
                      <small>{msg.date}</small>
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
              <div className="chat-input-row">
                <input type="text" className="input" placeholder="Type a message" value={chatInput} onChange={(e) => setChatInput(e.target.value)} />
                <button className="small-btn" onClick={handleSendClientMessage} disabled={!chatInput.trim()}>Send</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showDepositModal && (
        <div className="modal-overlay" onClick={() => { setShowDepositModal(false); setStatus(prevStatus || status); }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{depositStatus === 'Failed Deposit' ? 'Failed Deposit Amount' : 'Deposit Amount'} for {lead.firstName} {lead.lastName}</h3>
              <button className="small-btn" onClick={() => { setShowDepositModal(false); setStatus(prevStatus || status); }}>Close</button>
            </div>
            <div className="field-group">
              <label>Amount</label>
              <input
                className="input"
                type="number"
                min="0"
                step="0.01"
                value={depositAmount}
                placeholder="e.g. 1200.00"
                onChange={(e) => setDepositAmount(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
              <button className="small-btn" onClick={() => { setShowDepositModal(false); setStatus(prevStatus || status); }}>Cancel</button>
              <button className="small-btn" onClick={handleConfirmDeposit} disabled={!depositAmount || Number(depositAmount) <= 0}>Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Deposit History Modal */}
      {showDepositModal && !depositStatus && (
        <div className="modal-overlay" onClick={() => setShowDepositModal(false)}>
          <div className="modal-content large-modal">
            <div className="modal-header">
              <h3>💰 Deposit History - {lead.firstName} {lead.lastName}</h3>
              <button className="close-btn" onClick={() => setShowDepositModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="history-container">
                <div className="history-header">
                  <div className="history-stats">
                    <div className="history-stat-card">
                      <div className="history-stat-value">{lead.depositRecord ? 1 : 0}</div>
                      <div className="history-stat-label">Total Deposits</div>
                    </div>
                    <div className="history-stat-card">
                      <div className="history-stat-value">${lead.depositRecord ? Number(lead.depositRecord.amount).toFixed(0) : '0'}</div>
                      <div className="history-stat-label">Total Amount</div>
                    </div>
                    <div className="history-stat-card">
                      <div className="history-stat-value">{lead.depositRecord ? '100%' : '0%'}</div>
                      <div className="history-stat-label">Success Rate</div>
                    </div>
                  </div>
                  <div className="export-section">
                    <button className="export-btn" onClick={() => {
                      const data = lead.depositRecord ? [lead.depositRecord] : [];
                      const csv = 'Date,Amount,Status\n' + data.map(d => `${d.date},${d.amount},${d.status}`).join('\n');
                      const blob = new Blob([csv], { type: 'text/csv' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `deposit-history-${lead.firstName}-${lead.lastName}.csv`;
                      a.click();
                      showNotification('Deposit history exported successfully');
                    }}>
                      📊 Export CSV
                    </button>
                  </div>
                </div>

                {lead.depositRecord ? (
                  <div className="history-item">
                    <div className="history-item-header">
                      <div>
                        <div className="history-amount positive">+${Number(lead.depositRecord.amount).toFixed(2)}</div>
                        <div className="history-date">Deposited on {new Date(lead.depositRecord.date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}</div>
                        <div className="history-status">{lead.depositRecord.status}</div>
                      </div>
                    </div>
                    <div className="history-details">
                      <div className="history-detail">
                        <div className="history-detail-label">Transaction ID</div>
                        <div className="history-detail-value">DEP-{lead.id.split('-')[1]}-{Date.now().toString().slice(-6)}</div>
                      </div>
                      <div className="history-detail">
                        <div className="history-detail-label">Payment Method</div>
                        <div className="history-detail-value">Bank Transfer</div>
                      </div>
                      <div className="history-detail">
                        <div className="history-detail-label">Processing Time</div>
                        <div className="history-detail-value">2-3 business days</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="empty-state">
                    <div className="empty-state-icon">💰</div>
                    <div className="empty-state-title">No Deposit History</div>
                    <div className="empty-state-description">This client hasn't made any deposits yet. Deposits will appear here once completed.</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Withdrawal History Modal */}
      {showWithdrawModal && (
        <div className="modal-overlay" onClick={() => setShowWithdrawModal(false)}>
          <div className="modal-content large-modal">
            <div className="modal-header">
              <h3>💸 Withdrawal History - {lead.firstName} {lead.lastName}</h3>
              <button className="close-btn" onClick={() => setShowWithdrawModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="history-container">
                <div className="history-header">
                  <div className="history-stats">
                    <div className="history-stat-card">
                      <div className="history-stat-value">{lead.withdrawalRecord ? 1 : 0}</div>
                      <div className="history-stat-label">Total Withdrawals</div>
                    </div>
                    <div className="history-stat-card">
                      <div className="history-stat-value">${lead.withdrawalRecord ? Number(lead.withdrawalRecord.amount).toFixed(0) : '0'}</div>
                      <div className="history-stat-label">Total Amount</div>
                    </div>
                    <div className="history-stat-card">
                      <div className="history-stat-value">{lead.withdrawalRecord ? '1.2 days' : 'N/A'}</div>
                      <div className="history-stat-label">Avg Processing</div>
                    </div>
                  </div>
                  <div className="export-section">
                    <button className="export-btn" onClick={() => {
                      const data = lead.withdrawalRecord ? [lead.withdrawalRecord] : [];
                      const csv = 'Date,Amount,Status\n' + data.map(d => `${d.date},${d.amount},Completed`).join('\n');
                      const blob = new Blob([csv], { type: 'text/csv' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `withdrawal-history-${lead.firstName}-${lead.lastName}.csv`;
                      a.click();
                      showNotification('Withdrawal history exported successfully');
                    }}>
                      📊 Export CSV
                    </button>
                  </div>
                </div>

                {lead.withdrawalRecord ? (
                  <div className="history-item">
                    <div className="history-item-header">
                      <div>
                        <div className="history-amount negative">-${Number(lead.withdrawalRecord.amount).toFixed(2)}</div>
                        <div className="history-date">Withdrawn on {new Date(lead.withdrawalRecord.date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}</div>
                        <div className="history-status">Completed</div>
                      </div>
                    </div>
                    <div className="history-details">
                      <div className="history-detail">
                        <div className="history-detail-label">Transaction ID</div>
                        <div className="history-detail-value">WD-{lead.id.split('-')[1]}-{Date.now().toString().slice(-6)}</div>
                      </div>
                      <div className="history-detail">
                        <div className="history-detail-label">Withdrawal Method</div>
                        <div className="history-detail-value">Bank Transfer</div>
                      </div>
                      <div className="history-detail">
                        <div className="history-detail-label">Processing Time</div>
                        <div className="history-detail-value">1-2 business days</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="empty-state">
                    <div className="empty-state-icon">💸</div>
                    <div className="empty-state-title">No Withdrawal History</div>
                    <div className="empty-state-description">This client hasn't made any withdrawals yet. Withdrawal requests will appear here once processed.</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Activity Modal */}
      {showActivityModal && (
        <div className="modal-overlay" onClick={() => setShowActivityModal(false)}>
          <div className="modal-content extra-large-modal">
            <div className="modal-header">
              <h3>📊 Client Activity - {lead.firstName} {lead.lastName}</h3>
              <button className="close-btn" onClick={() => setShowActivityModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="activity-container">
                <div className="activity-overview">
                  <div className="activity-card">
                    <div className="activity-icon">👁️</div>
                    <div className="activity-value">{lead.activityRecord?.pageViews || 0}</div>
                    <div className="activity-label">Page Views</div>
                  </div>
                  <div className="activity-card">
                    <div className="activity-icon">🔄</div>
                    <div className="activity-value">{lead.activityRecord?.sessions || 0}</div>
                    <div className="activity-label">Sessions</div>
                  </div>
                  <div className="activity-card">
                    <div className="activity-icon">📅</div>
                    <div className="activity-value">
                      {lead.activityRecord?.lastLogin ?
                        Math.floor((new Date() - new Date(lead.activityRecord.lastLogin)) / (1000 * 60 * 60 * 24)) : 0
                      }
                    </div>
                    <div className="activity-label">Days Since Login</div>
                  </div>
                  <div className="activity-card">
                    <div className="activity-icon">⚡</div>
                    <div className="activity-value">
                      {lead.activityRecord?.pageViews && lead.activityRecord?.sessions ?
                        Math.round(lead.activityRecord.pageViews / lead.activityRecord.sessions) : 0
                      }
                    </div>
                    <div className="activity-label">Avg Pages/Session</div>
                  </div>
                </div>

                <div className="activity-chart">
                  <h4>Activity Timeline</h4>
                  <div className="activity-timeline">
                    {lead.activityRecord ? (
                      <>
                        <div className="timeline-item">
                          <div className="timeline-icon">🔑</div>
                          <div className="timeline-content">
                            <div className="timeline-title">Last Login</div>
                            <div className="timeline-description">Client last accessed their account</div>
                            <div className="timeline-time">{new Date(lead.activityRecord.lastLogin).toLocaleDateString('en-US', {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}</div>
                          </div>
                        </div>
                        <div className="timeline-item">
                          <div className="timeline-icon">📊</div>
                          <div className="timeline-content">
                            <div className="timeline-title">Session Activity</div>
                            <div className="timeline-description">{lead.activityRecord.sessions} sessions recorded</div>
                            <div className="timeline-time">Total page views: {lead.activityRecord.pageViews}</div>
                          </div>
                        </div>
                        <div className="timeline-item">
                          <div className="timeline-icon">🎯</div>
                          <div className="timeline-content">
                            <div className="timeline-title">Engagement Metrics</div>
                            <div className="timeline-description">Client engagement and platform usage</div>
                            <div className="timeline-time">Average {Math.round(lead.activityRecord.pageViews / lead.activityRecord.sessions) || 0} pages per session</div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="timeline-item">
                        <div className="timeline-icon">📝</div>
                        <div className="timeline-content">
                          <div className="timeline-title">No Activity Recorded</div>
                          <div className="timeline-description">Activity data will appear here once the client starts using the platform</div>
                          <div className="timeline-time">Monitoring started: {new Date().toLocaleDateString()}</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="export-section">
                  <button className="export-btn" onClick={() => {
                    const data = lead.activityRecord ? [{
                      lastLogin: lead.activityRecord.lastLogin,
                      pageViews: lead.activityRecord.pageViews,
                      sessions: lead.activityRecord.sessions
                    }] : [];
                    const csv = 'Last Login,Page Views,Sessions\n' + data.map(d => `${d.lastLogin},${d.pageViews},${d.sessions}`).join('\n');
                    const blob = new Blob([csv], { type: 'text/csv' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `activity-report-${lead.firstName}-${lead.lastName}.csv`;
                    a.click();
                    showNotification('Activity report exported successfully');
                  }}>
                    📊 Export Report
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RolePage({ data, role, setLeadAssignment, assignOfficeManager, createOfficeWithManager, assignTeamLeader, createTeamLeader, createAgent, assignAgent, setData, setUserLoginState, updateLead, showNotification }) {
  const { userId } = useParams();
  const user = data.users.find((u) => u.id === userId);

  if (!user) {
    return <Navigate to="/admin" replace />;
  }
  if (user.role !== role) {
    return (
      <div className="app-shell">
        <header className="topbar">
          <div className="brand">Chain-IQ CRM</div>
          <div className="top-actions">Role mismatch</div>
        </header>
        <div className="body-grid">
          <aside className="sidebar">
            <h2>Dashboard</h2>
            <Link className="nav-link" to="">Home</Link>
          </aside>
          <main className="main-content">
            <div className="card"><h3>Access Denied</h3><p>Client role mismatch for this route.</p><Link className="link-item" to="">Back Home</Link></div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">Chain-IQ CRM</div>
        <div className="top-actions" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span>{user.name} ({user.role})</span>
          {role !== ROLE.SUPER_ADMIN && (
            <Link
              to="/admin/staff-login"
              style={{
                background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)',
                color: '#f87171', borderRadius: '6px', padding: '5px 12px',
                fontSize: '0.8rem', fontWeight: '600', textDecoration: 'none',
                whiteSpace: 'nowrap',
              }}
            >
              🚪 Logout
            </Link>
          )}
        </div>
      </header>

      <div className={`body-grid ${user.role === ROLE.AGENT ? 'agent-view' : ''} ${user.role === ROLE.TEAM_LEADER ? 'no-sidebar' : ''} ${user.role === ROLE.OFFICE_MANAGER ? 'no-sidebar' : ''} ${user.role === ROLE.SUPER_ADMIN ? 'no-sidebar' : ''}`}>
        {user.role === ROLE.SUPER_ADMIN && (
          <aside className="sidebar">
            <h2>Menu</h2>
            <Link className="nav-link" to="">Home</Link>
            <Link className="nav-link" to={`super-admin/${user.id}`}>Workspace</Link>

            <div className="sidebar-subhead">Office Managers</div>
            {data.users.filter((u) => u.role === ROLE.OFFICE_MANAGER).map((mgr) => (
              <Link key={mgr.id} className="nav-link" to={`office-manager/${mgr.id}`}>{mgr.name}</Link>
            ))}

            <div className="sidebar-note">
              <strong>Current</strong>
              <div>{user.name}</div>
              <div>Office: {getOfficeName(user.officeId, data.offices)}</div>
              <div>Team: {getTeamName(user.teamId, data.teams)}</div>
            </div>
          </aside>
        )}

        <main className="main-content">
          {role === ROLE.SUPER_ADMIN && <SuperAdminPanel data={data} setData={setData} assignOfficeManager={assignOfficeManager} createOfficeWithManager={createOfficeWithManager} createTeamLeader={createTeamLeader} createAgent={createAgent} setLeadAssignment={setLeadAssignment} setUserLoginState={setUserLoginState} showNotification={showNotification} />}
          {role === ROLE.OFFICE_MANAGER && <OfficeManagerPanel data={data} currentUser={user} assignTeamLeader={assignTeamLeader} createTeamLeader={createTeamLeader} createAgent={createAgent} setLeadAssignment={setLeadAssignment} setUserLoginState={setUserLoginState} showNotification={showNotification} />}
          {role === ROLE.TEAM_LEADER && <TeamLeaderPanel data={data} currentUser={user} setLeadAssignment={setLeadAssignment} setUserLoginState={setUserLoginState} showNotification={showNotification} />}
          {role === ROLE.AGENT && (
            <Routes>
              <Route path="" element={<AgentPanel data={data} currentUser={user} setData={setData} setUserLoginState={setUserLoginState} showNotification={showNotification} />} />
              <Route path="lead/:leadId" element={<AgentLeadDetail data={data} updateLead={updateLead} showNotification={showNotification} />} />
            </Routes>
          )}
        </main>
      </div>
    </div>
  );
}

function BackofficeLanding() {
  const navigate = useNavigate();
  return (
    <div style={{ minHeight: '100vh', background: '#0B0E11', color: '#EAECEF', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 32 }}>
      <div style={{ textAlign: 'center', marginBottom: 48 }}>
        <div style={{ fontSize: 36, fontWeight: 800, color: '#F0B90B', marginBottom: 8 }}>Chain-IQ</div>
        <div style={{ fontSize: 16, color: '#848E9C' }}>Backoffice Administration Portal</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20, width: '100%', maxWidth: 700 }}>
        <div
          onClick={() => navigate('/admin/super-admin/super1')}
          style={{ background: '#161A1E', border: '1px solid #2B3139', borderRadius: 12, padding: '28px 24px', cursor: 'pointer', transition: 'border-color 0.2s', textAlign: 'center' }}
          onMouseEnter={e => e.currentTarget.style.borderColor = '#F0B90B'}
          onMouseLeave={e => e.currentTarget.style.borderColor = '#2B3139'}
        >
          <div style={{ fontSize: 32, marginBottom: 12 }}>🏆</div>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>Super Admin</div>
          <div style={{ color: '#848E9C', fontSize: 13 }}>Full system control — offices, teams, leads</div>
        </div>
        <div
          onClick={() => navigate('/admin/staff-login')}
          style={{ background: '#161A1E', border: '1px solid #2B3139', borderRadius: 12, padding: '28px 24px', cursor: 'pointer', transition: 'border-color 0.2s', textAlign: 'center' }}
          onMouseEnter={e => e.currentTarget.style.borderColor = '#F0B90B'}
          onMouseLeave={e => e.currentTarget.style.borderColor = '#2B3139'}
        >
          <div style={{ fontSize: 32, marginBottom: 12 }}>👤</div>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>Staff Login</div>
          <div style={{ color: '#848E9C', fontSize: 13 }}>For Office Managers, Team Leaders & Agents</div>
        </div>
        <div
          onClick={() => { window.location.href = '/login'; }}
          style={{ background: '#161A1E', border: '1px solid #2B3139', borderRadius: 12, padding: '28px 24px', cursor: 'pointer', transition: 'border-color 0.2s', textAlign: 'center' }}
          onMouseEnter={e => e.currentTarget.style.borderColor = '#F0B90B'}
          onMouseLeave={e => e.currentTarget.style.borderColor = '#2B3139'}
        >
          <div style={{ fontSize: 32, marginBottom: 12 }}>🌐</div>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>Client Portal</div>
          <div style={{ color: '#848E9C', fontSize: 13 }}>Go to the trading platform for clients</div>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [data, setData] = useState(initialData);
  const [notification, setNotification] = useState('');
  const [appLoaded, setAppLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    console.log('[App] loaded', window.location.href);
    setAppLoaded(true);

    window.onerror = (message, source, lineno, colno, error) => {
      console.error('[App] Error:', message, source, lineno, colno, error);
      // don't force fatal UI; show message but allow app to continue via error boundary
      return true;
    };

    const loadBackendAdminData = async () => {
      try {
          const [offices, teams, leads, users] = await Promise.all([
            getOffices(),
            getTeams(),
            getLeads(),
            getUsers(),
          ]);
          setData((prev) => {
            // Only replace in-memory initialData when PHP has a substantial amount
            // of real data — i.e. the database has been properly seeded or filled
            // through admin operations. Thresholds match what initialData generates:
            // 4 offices, 20 teams, 165 users (super + managers + leaders + agents),
            // 16 000 leads.  Below these thresholds the PHP DB is treated as sparse
            // (newly created / seed-only) and initialData is kept intact.
            const hasRealOffices = offices.length >= 4;
            const hasRealTeams   = teams.length   >= 20;
            const hasRealUsers   = users.length   >= 100;
            const hasRealLeads   = leads.length   >= 1000;

            if (!hasRealOffices && !hasRealTeams && !hasRealLeads && !hasRealUsers) {
              // PHP DB is sparse — preserve all initialData intact so the Super Admin
              // always sees the full demo hierarchy of offices, teams, agents and leads.
              // PHP is still used for mutations (create/update/delete) — changes made
              // through the admin panel update in-memory state directly.
              return prev;
            }

            // PHP DB has substantial data — use it as the source of truth, but always
            // keep the Super Admin account which only exists in memory.
            const needsSuperAdmin = !users.some((u) => u.id === 'super1');
            const mergedUsers = needsSuperAdmin
              ? [
                  ...prev.users.filter((u) => u.id === 'super1'),
                  ...users,
                ]
              : users;
            return {
              ...prev,
              offices: hasRealOffices ? offices : prev.offices,
              teams:   hasRealTeams   ? teams   : prev.teams,
              leads:   hasRealLeads   ? leads.map((lead) => normalizeLeadAssignment(lead, mergedUsers, teams)) : prev.leads,
              users:   hasRealUsers   ? mergedUsers : prev.users,
            };
          });
      } catch (error) {
          console.error('[App] failed to load admin backend data', error);
      }
    };
    loadBackendAdminData();

    window.onunhandledrejection = (event) => {
      console.error('[App] Unhandled promise rejection:', event.reason);
      return true;
    };
  }, []);

  if (hasError) {
    return (
      <div style={{ padding: 30, color: '#fff', background: '#000', minHeight: '100vh' }}>
        <h1>Application error</h1>
        <p>Check console for details.</p>
      </div>
    );
  }

  if (!appLoaded) {
    return (
      <div style={{ padding: 30, color: '#fff', background: '#000', minHeight: '100vh' }}>
        <h1>Loading application...</h1>
      </div>
    );
  }

  const showNotification = (message) => {
    setNotification(message);
    setTimeout(() => setNotification(''), 3000);
  };

  const setLeadAssignment = ({ leadId, officeId, teamId, agentId }) => {
    const lead = data.leads.find((item) => item.id === leadId);
    if (!lead) {
      showNotification(`Lead ${leadId} not found`);
      return;
    }

    const agent = agentId ? data.users.find((u) => u.id === agentId) : null;
    if (agentId != null && !agent) {
      showNotification(`Agent ${agentId} not found`);
      return;
    }

    const targetTeam = agent ? agent.teamId : (teamId ?? lead.assignedToTeam);
    const targetOffice = agent ? agent.officeId : (officeId ?? (data.teams.find((t) => t.id === targetTeam)?.officeId) ?? lead.assignedToOffice);
    const targetAgent = agent ? agent.id : (agentId != null ? lead.assignedToAgent : (lead.assignedToTeam !== targetTeam ? null : lead.assignedToAgent));

    // Keep strong no-duplicates contracts in scope.
    // Office manager: same lead cannot exist across two teams in same office simultaneously (it must be moved).
    if (lead.assignedToOffice === targetOffice && lead.assignedToTeam && targetTeam && lead.assignedToTeam !== targetTeam && !agentId) {
      showNotification(`Lead ${lead.id} is being transferred from ${lead.assignedToTeam} to ${targetTeam} in ${targetOffice}. Duplicate assignment prevented.`);
    }

    // Team leader: same lead cannot be assigned to two agents in same team simultaneously (it must be moved).
    if (lead.assignedToTeam === targetTeam && lead.assignedToAgent && targetAgent && lead.assignedToAgent !== targetAgent) {
      showNotification(`Lead ${lead.id} is being transferred from ${lead.assignedToAgent} to ${targetAgent} in ${targetTeam}. Duplicate assignment prevented.`);
    }

    const payload = normalizeLeadAssignment({
      ...lead,
      assignedToOffice: targetOffice,
      assignedToTeam: targetTeam,
      assignedToAgent: agent ? agent.id : (agentId != null ? lead.assignedToAgent : (lead.assignedToTeam !== targetTeam ? null : lead.assignedToAgent)),
    }, data.users, data.teams);

    setData((prev) => ({
      ...prev,
      leads: prev.leads.map((item) =>
        item.id === leadId
          ? {
              ...item,
              assignedToOffice: payload.assignedToOffice,
              assignedToTeam: payload.assignedToTeam,
              assignedToAgent: payload.assignedToAgent,
            }
          : item
      ),
    }));

    updateLeadApi(leadId, payload).catch((error) => {
      console.error('[App] failed to persist lead assignment', error);
      showNotification('Could not persist lead assignment to backend.');
    });
  };

  const createOfficeWithManager = (newOfficeName, newManagerName, newManagerPassword) => {
    const id = Date.now().toString();
    const newOfficeId = `office-${id}`;
    const newManagerId = `office-${id}-mgr`;
    const newManager = {
      id: newManagerId,
      name: newManagerName,
      role: ROLE.OFFICE_MANAGER,
      officeId: newOfficeId,
      password: newManagerPassword,
      email: `${newManagerName.replace(/\s/g, '').toLowerCase()}@company.com`,
      loginLink: makeLoginLink(newManagerId, ROLE.OFFICE_MANAGER),
      isLoggedIn: false,
    };

    setData((prev) => ({
      ...prev,
      offices: [...prev.offices, { id: newOfficeId, name: newOfficeName, managerId: newManagerId }],
      users: [...prev.users, newManager],
    }));

    return newManager;
  };

  const assignOfficeManager = (officeId, managerId) => {
    setData((prev) => ({
      ...prev,
      offices: prev.offices.map((office) => (office.id === officeId ? { ...office, managerId } : office)),
      users: prev.users.map((u) => (u.id === managerId ? { ...u, officeId } : u)),
    }));
  };

  const assignTeamLeader = (teamId, leaderId) => {
    setData((prev) => ({
      ...prev,
      teams: prev.teams.map((team) => (team.id === teamId ? { ...team, leaderId } : team)),
      users: prev.users.map((u) =>
        u.id === leaderId
          ? { ...u, teamId, officeId: prev.teams.find((t) => t.id === teamId)?.officeId || u.officeId }
          : u
      ),
    }));
  };

  const createTeamLeader = (officeId, teamName, leaderName, leaderPassword, teamSize) => {
    const id = Date.now().toString();
    const newTeamId = `team-${id}`;
    const newLeaderId = `leader-${id}`;
    const newLeader = {
      id: newLeaderId,
      name: leaderName,
      role: ROLE.TEAM_LEADER,
      officeId,
      teamId: newTeamId,
      password: leaderPassword,
      email: `${leaderName.replace(/\s/g, '').toLowerCase()}@company.com`,
      loginLink: makeLoginLink(newLeaderId, ROLE.TEAM_LEADER),
      isLoggedIn: false,
    };
    setData((prev) => ({
      ...prev,
      teams: [...prev.teams, { id: newTeamId, name: teamName, officeId, leaderId: newLeaderId, maxSize: Number(teamSize) || 8 }],
      users: [...prev.users, newLeader],
    }));
    return newLeader;
  };

  const createAgent = (teamId, agentName, agentPassword) => {
    const team = data.teams.find((t) => t.id === teamId);
    if (!team) return null;
    const currentCount = getTeamAgentCount(teamId, data.users);
    if (currentCount >= (team.maxSize || 0)) return null;
    const newAgentId = `agent-${Date.now()}`;
    const newAgent = {
      id: newAgentId,
      name: agentName,
      role: ROLE.AGENT,
      officeId: team.officeId,
      teamId,
      password: agentPassword,
      email: `${agentName.replace(/\s/g, '').toLowerCase()}@company.com`,
      loginLink: makeLoginLink(newAgentId, ROLE.AGENT),
      isLoggedIn: false,
    };
    setData((prev) => ({
      ...prev,
      users: [...prev.users, newAgent],
    }));
    return newAgent;
  };

  const assignAgent = (agentId, teamId) => {
    setData((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === agentId
          ? { ...u, teamId, officeId: prev.teams.find((t) => t.id === teamId)?.officeId || u.officeId }
          : u
      ),
    }));
  };

  const setUserLoginState = (userId, isLoggedIn) => {
    setData((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, isLoggedIn } : u)),
    }));

    updateUser(userId, { isLoggedIn })
      .catch((error) => {
        console.error('[App] setUserLoginState failed:', error);
        showNotification('Could not persist user online status.');
      });
  };

  const updateLead = (leadId, updates) => {
    setData((prev) => ({
      ...prev,
      leads: prev.leads.map((lead) => {
        if (lead.id !== leadId) return lead;
        const nextHistory = (lead.commentHistory || []).slice();
        if (updates.comment) {
          nextHistory.push({ text: updates.comment, by: getUserName(lead.assignedToAgent, prev.users) || 'Unknown', date: updates.lastCommentDate || new Date().toISOString().slice(0, 10) });
        }
        return { ...lead, ...updates, commentHistory: nextHistory };
      }),
    }));

    updateLeadApi(leadId, updates).catch((error) => {
      console.error('[App] updateLead failed', error);
      showNotification('Failed to save lead update to backend.');
    });
  };

  return (
    <>
      {notification && (
        <div className="toast-notification" style={{ position: 'fixed', top: 16, right: 16, padding: 10, background: '#2d3748', color: '#fff', borderRadius: 4, zIndex: 1000 }}>
          {notification}
        </div>
      )}
      <ErrorBoundary>
        <Routes>
          <Route path="" element={<BackofficeLanding />} />
          <Route path="super-admin" element={<Navigate to="super-admin/super1" replace />} />
          <Route path="office-manager" element={<Navigate to="/admin/staff-login" replace />} />
          <Route path="team-leader" element={<Navigate to="/admin/staff-login" replace />} />
          <Route path="agent" element={<Navigate to="/admin/staff-login" replace />} />
          <Route path="staff-login" element={<StaffLogin data={data} />} />

          <Route path="super-admin/:userId" element={<RolePage role={ROLE.SUPER_ADMIN} data={data} setData={setData} setLeadAssignment={setLeadAssignment} assignOfficeManager={assignOfficeManager} createOfficeWithManager={createOfficeWithManager} setUserLoginState={setUserLoginState} showNotification={showNotification} />} />
          <Route path="office-manager/:userId" element={<RolePage role={ROLE.OFFICE_MANAGER} data={data} setData={setData} setLeadAssignment={setLeadAssignment} assignTeamLeader={assignTeamLeader} createTeamLeader={createTeamLeader} createAgent={createAgent} setUserLoginState={setUserLoginState} showNotification={showNotification} />} />
          <Route path="team-leader/:userId" element={<RolePage role={ROLE.TEAM_LEADER} data={data} setData={setData} setLeadAssignment={setLeadAssignment} assignAgent={assignAgent} setUserLoginState={setUserLoginState} showNotification={showNotification} />} />
          <Route path="agent/:userId/*" element={<RolePage role={ROLE.AGENT} data={data} setData={setData} setUserLoginState={setUserLoginState} updateLead={updateLead} showNotification={showNotification} />} />

          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </ErrorBoundary>
    </>
  );
}

export default App;
