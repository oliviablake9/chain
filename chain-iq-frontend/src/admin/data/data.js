import { v4 as uuidv4 } from 'uuid';

// --- Utility Functions ---
export const getAssetInfo = (assetTicker) => {
  const asset = cryptoData.find(a => a.ticker === assetTicker);
  return asset ? { name: asset.asset, logo: assetLogos[assetTicker] } : { name: assetTicker, logo: null };
};

export const formatAddress = (address) => {
  if (!address) return '';
  return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
};

export const generatePlaceholderAddress = (prefix = '0x', length = 40) => {
  const chars = 'abcdef0123456789';
  let result = prefix;
  for (let i = 0; i < length - prefix.length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// --- Data --- 

export const users = [
  {
    id: 'user-1',
    name: 'Alice Smith',
    email: 'alice.smith@example.com',
    phone: '+1 555-0101',
    status: 'active',
    leadStatus: 'Deposit',
    kycStatus: 'Verified',
    lastLogin: '2025-10-26 10:30 AM',
    password: 'password123',
    balances: { btc: 1.5, eth: 10, usd: 5000 },
    isOnline: true,
    kycNotes: 'Documents verified on 2025-10-20.',
    officeId: 'office-1',
    teamId: 'office-1-team-A',
    agentId: 'office-1-team-A-agent-1',
    registeredDate: '2025-09-15',
    lastContactedAt: '2025-10-25',
    country: 'United States',
    language: 'English',
    funnel: 'Inbound',
    affiliate: 'Affiliate A'
  },
  {
    id: 'user-2',
    name: 'Bob Johnson',
    email: 'bob.johnson@example.com',
    phone: '+1 555-0102',
    status: 'suspended',
    leadStatus: 'Call Back',
    kycStatus: 'Pending',
    lastLogin: '2025-10-25 02:15 PM',
    password: 'password123',
    balances: { btc: 0.2, eth: 2, usd: 1000 },
    isOnline: false,
    kycNotes: 'Waiting for proof of address.',
    officeId: 'office-1',
    teamId: 'office-1-team-B',
    agentId: 'office-1-team-B-agent-2',
    registeredDate: '2025-09-20',
    lastContactedAt: '2025-10-20',
    country: 'India',
    language: 'Hindi',
    funnel: 'Outbound',
    affiliate: 'Affiliate B'
  },
  {
    id: 'user-3',
    name: 'Charlie Brown',
    email: 'charlie.brown@example.com',
    phone: '+1 555-0103',
    status: 'active',
    leadStatus: 'No Answer',
    kycStatus: 'Rejected',
    lastLogin: '2025-10-26 09:00 AM',
    password: 'password123',
    balances: { btc: 0.8, eth: 5, usd: 2500 },
    isOnline: true,
    kycNotes: 'ID document expired.',
    officeId: 'office-2',
    teamId: 'office-2-team-A',
    agentId: 'office-2-team-A-agent-3'
  },
  {
    id: 'user-4',
    name: 'Diana Prince',
    email: 'diana.prince@example.com',
    phone: '+1 555-0104',
    status: 'active',
    leadStatus: 'In Line',
    kycStatus: 'Verified',
    lastLogin: '2025-10-26 11:45 AM',
    password: 'password123',
    balances: { btc: 3, eth: 15, usd: 10000 },
    isOnline: true,
    kycNotes: 'All documents verified.',
    officeId: 'office-2',
    teamId: 'office-2-team-C',
    agentId: 'office-2-team-C-agent-1'
  },
  {
    id: 'user-5',
    name: 'Eve Adams',
    email: 'eve.adams@example.com',
    phone: '+1 555-0105',
    status: 'blacklisted',
    leadStatus: 'Not Interested',
    lastLogin: '2025-10-24 06:00 PM',
    password: 'password123',
    balances: { btc: 0, eth: 0, usd: 0 },
    isOnline: false,
    kycNotes: 'Fraudulent activity detected.',
    registeredDate: '2025-09-10',
    lastContactedAt: '2025-10-15',
    country: 'Canada',
    language: 'French',
    funnel: 'Referral',
    affiliate: 'Affiliate C'
  },
  {
    id: 'user-6',
    name: 'Frank White',
    email: 'frank.white@example.com',
    phone: '+1 555-0106',
    status: 'active',
    leadStatus: 'Call Back',
    kycStatus: 'Pending',
    lastLogin: '2025-10-26 08:00 AM',
    password: 'password123',
    balances: { btc: 0.1, eth: 1, usd: 500 },
    isOnline: false,
    kycNotes: 'Proof of funds required.',
    officeId: 'office-3',
    teamId: 'office-3-team-B',
    agentId: 'office-3-team-B-agent-2'
  },
  {
    id: 'user-7',
    name: 'Grace Kelly',
    email: 'grace.kelly@example.com',
    phone: '+1 555-0107',
    status: 'active',
    leadStatus: 'Deposit',
    kycStatus: 'Verified',
    lastLogin: '2025-10-26 01:00 PM',
    password: 'password123',
    balances: { btc: 0.5, eth: 3, usd: 2000 },
    isOnline: true,
    kycNotes: 'Verified.',
    registeredDate: '2025-09-25',
    lastContactedAt: '2025-10-22',
    country: 'United Kingdom',
    language: 'English',
    funnel: 'Cold Call',
    affiliate: 'Affiliate D'
  },
  {
    id: 'user-8',
    name: 'Henry Ford',
    email: 'henry.ford@example.com',
    phone: '+1 555-0108',
    status: 'active',
    leadStatus: 'New',
    kycStatus: 'Not Submitted',
    lastLogin: '2025-10-25 07:30 PM',
    password: 'password123',
    balances: { btc: 0.05, eth: 0.5, usd: 200 },
    isOnline: false,
    kycNotes: 'Client has not initiated KYC process.',
    registeredDate: '2025-10-01',
    lastContactedAt: '2025-10-10',
    country: 'Australia',
    language: 'English',
    funnel: 'Inbound',
    affiliate: 'Affiliate A'
  },
  {
    id: 'user-9',
    name: 'Ivy Queen',
    email: 'ivy.queen@example.com',
    phone: '+1 555-0109',
    status: 'active',
    leadStatus: 'In Line',
    kycStatus: 'Verified',
    lastLogin: '2025-10-26 04:00 PM',
    password: 'password123',
    balances: { btc: 1.0, eth: 8, usd: 4000 },
    isOnline: true,
    kycNotes: 'Verified.',
    registeredDate: '2025-09-18',
    lastContactedAt: '2025-10-18',
    country: 'United States',
    language: 'English',
    funnel: 'Inbound',
    affiliate: 'Affiliate A'
  },
  {
    id: 'user-10',
    name: 'Jack King',
    email: 'jack.king@example.com',
    phone: '+1 555-0110',
    status: 'active',
    leadStatus: 'No Answer',
    kycStatus: 'Pending',
    lastLogin: '2025-10-26 09:30 AM',
    password: 'password123',
    balances: { btc: 0.3, eth: 2.5, usd: 1500 },
    isOnline: true,
    kycNotes: 'Address verification pending.',
    registeredDate: '2025-09-22',
    lastContactedAt: '2025-10-22',
    country: 'Canada',
    language: 'English',
    funnel: 'Referral',
    affiliate: 'Affiliate B'
  },
  {
    id: 'user-11',
    name: 'Karen Lee',
    email: 'karen.lee@example.com',
    phone: '+1 555-0111',
    status: 'active',
    leadStatus: 'Deposit',
    kycStatus: 'Verified',
    lastLogin: '2025-10-26 11:00 AM',
    password: 'password123',
    balances: { btc: 0.7, eth: 4, usd: 3000 },
    isOnline: true,
    kycNotes: 'Verified.',
    registeredDate: '2025-09-28',
    lastContactedAt: '2025-10-24',
    country: 'Australia',
    language: 'English',
    funnel: 'Cold Call',
    affiliate: 'Affiliate C'
  },
  {
    id: 'user-12',
    name: 'Liam Neeson',
    email: 'liam.neeson@example.com',
    phone: '+1 555-0112',
    status: 'suspended',
    leadStatus: 'Not Interested',
    kycStatus: 'Rejected',
    lastLogin: '2025-10-25 03:00 PM',
    password: 'password123',
    balances: { btc: 0, eth: 0, usd: 0 },
    isOnline: false,
    kycNotes: 'Suspicious activity, KYC rejected.',
    registeredDate: '2025-09-12',
    lastContactedAt: '2025-10-12',
    country: 'India',
    language: 'Hindi',
    funnel: 'Outbound',
    affiliate: 'Affiliate D'
  },
];

export const transactionData = [
  { id: uuidv4(), userId: 'user-1', type: 'deposit', amount: 0.5, currency: 'BTC', status: 'completed', date: new Date('2025-10-25T14:30:00Z') },
  { id: uuidv4(), userId: 'user-2', type: 'withdrawal', amount: 100, currency: 'USD', status: 'pending', date: new Date('2025-10-25T15:00:00Z') },
  { id: uuidv4(), userId: 'user-1', type: 'trade', amount: 2, currency: 'ETH', status: 'completed', date: new Date('2025-10-25T16:00:00Z') },
  { id: uuidv4(), userId: 'user-3', type: 'deposit', amount: 1000, currency: 'USD', status: 'completed', date: new Date('2025-10-24T10:00:00Z') },
  { id: uuidv4(), userId: 'user-4', type: 'withdrawal', amount: 0.1, currency: 'BTC', status: 'failed', date: new Date('2025-10-24T11:00:00Z') },
  { id: uuidv4(), userId: 'user-1', type: 'transfer', amount: 0.1, currency: 'ETH', status: 'completed', date: new Date('2025-10-26T09:00:00Z') },
  { id: uuidv4(), userId: 'user-5', type: 'deposit', amount: 500, currency: 'USD', status: 'pending', date: new Date('2025-10-26T10:00:00Z') },
  { id: uuidv4(), userId: 'user-2', type: 'trade', amount: 0.05, currency: 'BTC', status: 'completed', date: new Date('2025-10-26T11:00:00Z') },
  { id: uuidv4(), userId: 'user-3', type: 'withdrawal', amount: 50, currency: 'USD', status: 'completed', date: new Date('2025-10-26T12:00:00Z') },
  { id: uuidv4(), userId: 'user-4', type: 'deposit', amount: 1, currency: 'ETH', status: 'completed', date: new Date('2025-10-26T13:00:00Z') },
  { id: uuidv4(), userId: 'user-6', type: 'withdrawal', amount: 200, currency: 'USD', status: 'pending', date: new Date('2025-10-26T14:00:00Z') },
  { id: uuidv4(), userId: 'user-7', type: 'trade', amount: 0.2, currency: 'BTC', status: 'completed', date: new Date('2025-10-26T15:00:00Z') },
  { id: uuidv4(), userId: 'user-8', type: 'deposit', amount: 2000, currency: 'USD', status: 'completed', date: new Date('2025-10-26T16:00:00Z') },
  { id: uuidv4(), userId: 'user-9', type: 'withdrawal', amount: 0.01, currency: 'BTC', status: 'failed', date: new Date('2025-10-26T17:00:00Z') },
  { id: uuidv4(), userId: 'user-10', type: 'transfer', amount: 0.5, currency: 'ETH', status: 'completed', date: new Date('2025-10-26T18:00:00Z') },
];

export const activityLog = [
  { userId: 'user-1', type: 'login', details: 'logged in from 192.168.1.1', timestamp: new Date('2025-10-26T10:30:00Z') },
  { userId: 'user-2', type: 'failed-login', details: 'failed login attempt', timestamp: new Date('2025-10-25T02:14:00Z') },
  { userId: 'user-1', type: 'password-change', details: 'changed password', timestamp: new Date('2025-10-20T09:00:00Z') },
  { userId: 'user-3', type: 'login', details: 'logged in from 10.0.0.5', timestamp: new Date('2025-10-26T09:00:00Z') },
  { userId: 'user-4', type: 'login', details: 'logged in from 172.16.0.10', timestamp: new Date('2025-10-26T11:45:00Z') },
  { userId: 'user-6', type: 'login', details: 'logged in from 192.168.1.100', timestamp: new Date('2025-10-26T08:00:00Z') },
  { userId: 'user-7', type: 'login', details: 'logged in from 10.0.0.15', timestamp: new Date('2025-10-26T13:00:00Z') },
  { userId: 'user-9', type: 'login', details: 'logged in from 172.16.0.20', timestamp: new Date('2025-10-26T16:00:00Z') },
  { userId: 'user-10', type: 'login', details: 'logged in from 192.168.1.200', timestamp: new Date('2025-10-26T09:30:00Z') },
  { userId: 'user-11', type: 'login', details: 'logged in from 10.0.0.25', timestamp: new Date('2025-10-26T11:00:00Z') },
];

export const auditLog = [
  { admin: 'Admin', action: 'User Suspended', details: 'Suspended user Bob Johnson (user-2)', timestamp: new Date('2025-10-25T02:30:00Z') },
  { admin: 'Admin', action: 'KYC Verified', details: 'Verified KYC for Alice Smith (user-1)', timestamp: new Date('2025-10-20T11:00:00Z') },
  { admin: 'Admin', action: 'Platform Settings Update', details: 'Updated trading fees to 0.1%', timestamp: new Date('2025-10-24T14:00:00Z') },
];

export const cryptoData = [
  { id: 'crypto-1', asset: 'Bitcoin', ticker: 'BTC', price: 60000, change24h: 2.5, volume24h: 1000000000, marketCap: 1200000000000 },
  { id: 'crypto-2', asset: 'Ethereum', ticker: 'ETH', price: 2000, change24h: -1.2, volume24h: 500000000, marketCap: 240000000000 },
  { id: 'crypto-3', asset: 'Tether', ticker: 'USDT', price: 1.00, change24h: 0.0, volume24h: 70000000000, marketCap: 83000000000 },
  { id: 'crypto-4', asset: 'Binance Coin', ticker: 'BNB', price: 550, change24h: 1.8, volume24h: 2500000000, marketCap: 90000000000 },
  { id: 'crypto-5', asset: 'USD Coin', ticker: 'USDC', price: 1.00, change24h: 0.0, volume24h: 2500000000, marketCap: 55000000000 },
  { id: 'crypto-6', asset: 'Solana', ticker: 'SOL', price: 100, change24h: 4.2, volume24h: 1800000000, marketCap: 42000000000 },
  { id: 'crypto-7', asset: 'Ripple', ticker: 'XRP', price: 0.55, change24h: 0.8, volume24h: 100000000, marketCap: 52000000000 },
  { id: 'crypto-8', asset: 'Cardano', ticker: 'ADA', price: 0.30, change24h: -0.5, volume24h: 80000000, marketCap: 15000000000 },
  { id: 'crypto-9', asset: 'Dogecoin', ticker: 'DOGE', price: 0.062, change24h: 2.1, volume24h: 900000000, marketCap: 8800000000 },
  { id: 'crypto-10', asset: 'Polygon', ticker: 'MATIC', price: 0.90, change24h: 1.5, volume24h: 500000000, marketCap: 9000000000 },
  { id: 'crypto-11', asset: 'Polkadot', ticker: 'DOT', price: 6.20, change24h: 2.7, volume24h: 450000000, marketCap: 7000000000 },
  { id: 'crypto-12', asset: 'Avalanche', ticker: 'AVAX', price: 20, change24h: 3.4, volume24h: 650000000, marketCap: 11000000000 },
  { id: 'crypto-13', asset: 'Shiba Inu', ticker: 'SHIB', price: 0.000023, change24h: 1.2, volume24h: 250000000, marketCap: 12000000000 },
  { id: 'crypto-14', asset: 'Chainlink', ticker: 'LINK', price: 12, change24h: -0.8, volume24h: 300000000, marketCap: 6200000000 },
  { id: 'crypto-15', asset: 'Uniswap', ticker: 'UNI', price: 7.50, change24h: 0.5, volume24h: 220000000, marketCap: 5200000000 },
  { id: 'crypto-16', asset: 'Litecoin', ticker: 'LTC', price: 150, change24h: 3.1, volume24h: 50000000, marketCap: 10000000000 },
  { id: 'crypto-17', asset: 'Bitcoin Cash', ticker: 'BCH', price: 220, change24h: 1.0, volume24h: 400000000, marketCap: 4300000000 },
  { id: 'crypto-18', asset: 'Stellar', ticker: 'XLM', price: 0.12, change24h: 0.4, volume24h: 180000000, marketCap: 3000000000 },
  { id: 'crypto-19', asset: 'Filecoin', ticker: 'FIL', price: 5.20, change24h: 0.9, volume24h: 150000000, marketCap: 2900000000 },
  { id: 'crypto-20', asset: 'NEAR Protocol', ticker: 'NEAR', price: 4.80, change24h: 2.4, volume24h: 210000000, marketCap: 2400000000 },
];

export const cardData = [
  {
    id: 'card-1',
    userId: 'user-1',
    cardholderName: 'Alice Smith',
    cardNumber: '4111222233334444',
    expiry: '12/27',
    cvv: '123',
    type: 'platinum',
    balance: 1500.75,
    status: 'active',
    pin: '1234',
    isFrozen: false,
    limits: { daily: 1000, monthly: 5000, contactless: 100 },
  },
  {
    id: 'card-2',
    userId: 'user-3',
    cardholderName: 'Charlie Brown',
    cardNumber: '5111222233334444',
    expiry: '10/26',
    cvv: '456',
    type: 'gold',
    balance: 500.00,
    status: 'active',
    pin: '5678',
    isFrozen: false,
    limits: { daily: 500, monthly: 2000, contactless: 50 },
  },
  {
    id: 'card-3',
    userId: 'user-4',
    cardholderName: 'Diana Prince',
    cardNumber: '4444333322221111',
    expiry: '08/28',
    cvv: '789',
    type: 'premium',
    balance: 3000.00,
    status: 'active',
    pin: '9012',
    isFrozen: true,
    limits: { daily: 2000, monthly: 10000, contactless: 200 },
  },
];

export const cardRequestsData = [
  { id: 'req-1', userId: 'user-2', cardType: 'gold', status: 'pending', requestDate: '2025-10-20' },
  { id: 'req-2', userId: 'user-6', cardType: 'platinum', status: 'pending', requestDate: '2025-10-22' },
];

export const withdrawalData = [
  { id: 'w-1', userId: 'user-1', amount: 500, currency: 'USD', status: 'pending', date: '2025-10-26', method: 'Bank Transfer' },
  { id: 'w-2', userId: 'user-3', amount: 0.1, currency: 'BTC', status: 'completed', date: '2025-10-25', method: 'BTC Address' },
  { id: 'w-3', userId: 'user-4', amount: 1000, currency: 'USD', status: 'failed', date: '2025-10-24', method: 'Bank Transfer' },
];

export const userFees = {
  depositFee: 0.01, // 1%
  withdrawalFee: 0.02, // 2%
  tradingFee: 0.001, // 0.1%
  cardIssuanceFee: 10.00,
  cardMaintenanceFee: 2.50,
};

export const clientSpecificFees = {
  // Per-client fee overrides, keyed by userId
  // Example: 'user-1': { depositFee: 0.005, withdrawalFee: 0.015, ... }
  // If a fee is not specified for a client, global fees are used
  'user-1': { depositFee: 0.005, withdrawalFee: 0.015 }, // Example: Alice gets lower fees
  'user-2': { tradingFee: 0.0005 }, // Example: Bob gets lower trading fees
};

export const platformSettings = {
  platformName: 'Chain-IQ Admin',
  platformAbbreviation: 'CIQ',
  platformYear: '2026',
  platformPhone: '+1 (555) 123-4567',
  platformAddress: '123 Blockchain Street, Crypto City, CC 12345',
  supportEmail: 'support@chain-iq.com',
  heroHeader: 'Welcome to Chain-IQ',
  heroStatement: 'Your trusted partner in cryptocurrency management and financial services. Secure, reliable, and innovative solutions for the digital economy.',
  baseCurrency: 'USD',
  registrationEnabled: true,
  kycRequiredForWithdrawals: true,
  twoFactorAuthEnabled: true,
  sessionTimeoutMinutes: 30,
  maxFailedLoginAttempts: 5,
  // Default color scheme
  primaryColor: '#1f2937', // gray-800
  secondaryColor: '#374151', // gray-700
  accentColor: '#fbbf24', // yellow-400
  backgroundColor: '#111827', // gray-900
  textColor: '#f9fafb', // gray-50
};

export const displaySettings = {
  // Per-client display settings, keyed by userId
  // Example: 'user-1': { enableStackedView: true, stackedCardCount: '2', lockCardRequests: false, ... }
};

export const globalAddressData = [
  { id: 'global-btc-1', asset: 'BTC', name: 'Bitcoin', addresses: [generatePlaceholderAddress('bc1q', 42), generatePlaceholderAddress('bc1q', 42)], status: 'Active' },
  { id: 'global-eth-1', asset: 'ETH', name: 'Ethereum', addresses: [generatePlaceholderAddress('0x', 40)], status: 'Active' },
  { id: 'global-xrp-1', asset: 'XRP', name: 'Ripple', addresses: [generatePlaceholderAddress('r', 34)], status: 'Active' },
];

export const clientAddressData = [
  { id: 'client-btc-alice', client: 'Alice Smith', clientEmail: 'alice.smith@example.com', asset: 'BTC', addresses: [generatePlaceholderAddress('bc1q', 42)], status: 'Active', updated: '2025-10-20' },
  { id: 'client-eth-alice', client: 'Alice Smith', clientEmail: 'alice.smith@example.com', asset: 'ETH', addresses: [generatePlaceholderAddress('0x', 40)], status: 'Active', updated: '2025-10-20' },
  { id: 'client-btc-bob', client: 'Bob Johnson', clientEmail: 'bob.johnson@example.com', asset: 'BTC', addresses: [generatePlaceholderAddress('bc1q', 42)], status: 'Deprecated', updated: '2025-10-22' },
];

export const assetLogos = {
  BTC: 'https://cryptologos.cc/logos/bitcoin-btc-logo.png?v=026',
  ETH: 'https://cryptologos.cc/logos/ethereum-eth-logo.png?v=026',
  XRP: 'https://cryptologos.cc/logos/xrp-xrp-logo.png?v=026',
  LTC: 'https://cryptologos.cc/logos/litecoin-ltc-logo.png?v=026',
  ADA: 'https://cryptologos.cc/logos/cardano-ada-logo.png?v=026',
};

export const createLogAdminAction = (setAuditLog) => (admin, action, details) => {
  const newLog = { admin, action, details, timestamp: new Date() };
  setAuditLog(prevLogs => [newLog, ...prevLogs]);
};

export const getEffectiveFees = (userId, globalFees, clientSpecificFees) => {
  const clientFees = clientSpecificFees[userId] || {};
  return {
    depositFee: clientFees.depositFee !== undefined ? clientFees.depositFee : globalFees.depositFee,
    withdrawalFee: clientFees.withdrawalFee !== undefined ? clientFees.withdrawalFee : globalFees.withdrawalFee,
    tradingFee: clientFees.tradingFee !== undefined ? clientFees.tradingFee : globalFees.tradingFee,
    cardIssuanceFee: clientFees.cardIssuanceFee !== undefined ? clientFees.cardIssuanceFee : globalFees.cardIssuanceFee,
    cardMaintenanceFee: clientFees.cardMaintenanceFee !== undefined ? clientFees.cardMaintenanceFee : globalFees.cardMaintenanceFee,
  };
};

export const createLogActivity = (setActivityLog) => (userId, type, details) => {
  const newLog = { userId, type, details, timestamp: new Date() };
  setActivityLog(prevLogs => [newLog, ...prevLogs]);
};
