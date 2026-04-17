import React, { useState, useContext } from 'react';
import { DataContext, NotificationContext } from '../../App';

const Settings = () => {
  const { 
    platformSettings, 
    setPlatformSettings, 
    userFees, 
    setUserFees, 
    clientSpecificFees, 
    setClientSpecificFees,
    users,
    logAdminAction 
  } = useContext(DataContext);
  const showNotification = useContext(NotificationContext);

  const [tempSettings, setTempSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('chainiq_platform_settings');
      return saved ? { ...platformSettings, ...JSON.parse(saved) } : platformSettings;
    } catch { return platformSettings; }
  });
  const [tempUserFees, setTempUserFees] = useState(() => {
    try {
      const saved = localStorage.getItem('chainiq_user_fees');
      return saved ? { ...userFees, ...JSON.parse(saved) } : userFees;
    } catch { return userFees; }
  });
  const [tempClientSpecificFees, setTempClientSpecificFees] = useState(() => {
    try {
      const saved = localStorage.getItem('chainiq_client_fees');
      return saved ? JSON.parse(saved) : clientSpecificFees;
    } catch { return clientSpecificFees; }
  });
  const [selectedClientId, setSelectedClientId] = useState('');
  const [showClientFees, setShowClientFees] = useState(false);

  // Get clients (users who are not staff)
  const clients = users.filter(user => 
    user.role !== 'Super Admin' && 
    user.role !== 'Office Manager' && 
    user.role !== 'Team Leader' && 
    user.role !== 'Agent'
  );

  const handleSettingChange = (e) => {
    const { name, value, type, checked } = e.target;
    setTempSettings(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleFeeChange = (e) => {
    const { name, value } = e.target;
    setTempUserFees(prev => ({
      ...prev,
      [name]: parseFloat(value)
    }));
  };

  const handleClientFeeChange = (e) => {
    const { name, value } = e.target;
    setTempClientSpecificFees(prev => ({
      ...prev,
      [selectedClientId]: {
        ...prev[selectedClientId],
        [name]: parseFloat(value)
      }
    }));
  };

  const handleClientSelection = (clientId) => {
    setSelectedClientId(clientId);
    if (clientId && !tempClientSpecificFees[clientId]) {
      // Initialize with empty object if client doesn't have custom fees
      setTempClientSpecificFees(prev => ({
        ...prev,
        [clientId]: {}
      }));
    }
  };

  const getEffectiveFee = (feeType, clientId = null) => {
    if (clientId && tempClientSpecificFees[clientId] && tempClientSpecificFees[clientId][feeType] !== undefined) {
      return tempClientSpecificFees[clientId][feeType];
    }
    return tempUserFees[feeType];
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    setPlatformSettings(tempSettings);
    setUserFees(tempUserFees);
    setClientSpecificFees(tempClientSpecificFees);
    try {
      localStorage.setItem('chainiq_platform_settings', JSON.stringify(tempSettings));
      localStorage.setItem('chainiq_user_fees', JSON.stringify(tempUserFees));
      localStorage.setItem('chainiq_client_fees', JSON.stringify(tempClientSpecificFees));
    } catch (err) {
      console.warn('Failed to persist settings to localStorage:', err);
    }
    logAdminAction('Admin', 'Update Platform Settings', 'Updated platform configuration, branding, global fees, and client-specific fees.');
    showNotification('Platform settings, branding, and fees updated and saved successfully.', 'success');
  };

  const handleRevertToDefaults = () => {
    const defaultColors = {
      primaryColor: '#1f2937',
      secondaryColor: '#374151',
      accentColor: '#fbbf24',
      backgroundColor: '#111827',
      textColor: '#f9fafb'
    };
    setTempSettings(prev => ({
      ...prev,
      ...defaultColors
    }));
    setPlatformSettings(prev => ({
      ...prev,
      ...defaultColors
    }));
    logAdminAction('Admin', 'Revert Color Settings', 'Reverted all colors to default theme');
    showNotification('All colors reverted to default theme successfully.', 'success');
  };

  const parseColor = (colorString) => {
    if (!colorString) return '#000000';
    
    // Remove spaces and convert to lowercase
    colorString = colorString.trim().toLowerCase();
    
    // If it's already a valid hex color, return it
    if (/^#[0-9a-f]{3,8}$/i.test(colorString)) {
      return colorString;
    }
    
    // Handle rgb/rgba format
    const rgbMatch = colorString.match(/^rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*[\d.]+)?\s*\)$/);
    if (rgbMatch) {
      const r = parseInt(rgbMatch[1]);
      const g = parseInt(rgbMatch[2]);
      const b = parseInt(rgbMatch[3]);
      return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    }
    
    // Handle hsl/hsla format
    const hslMatch = colorString.match(/^hsla?\s*\(\s*(\d+)\s*,\s*(\d+)%?\s*,\s*(\d+)%?(?:\s*,\s*[\d.]+)?\s*\)$/);
    if (hslMatch) {
      const h = parseInt(hslMatch[1]);
      const s = parseInt(hslMatch[2]);
      const l = parseInt(hslMatch[3]);
      
      // Convert HSL to RGB
      const c = (1 - Math.abs(2 * l/100 - 1)) * s/100;
      const x = c * (1 - Math.abs((h / 60) % 2 - 1));
      const m = l/100 - c/2;
      
      let r, g, b;
      if (0 <= h && h < 60) { r = c; g = x; b = 0; }
      else if (60 <= h && h < 120) { r = x; g = c; b = 0; }
      else if (120 <= h && h < 180) { r = 0; g = c; b = x; }
      else if (180 <= h && h < 240) { r = 0; g = x; b = c; }
      else if (240 <= h && h < 300) { r = x; g = 0; b = c; }
      else { r = c; g = 0; b = x; }
      
      r = Math.round((r + m) * 255);
      g = Math.round((g + m) * 255);
      b = Math.round((b + m) * 255);
      
      return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    }
    
    // Handle named colors (basic set)
    const namedColors = {
      'black': '#000000', 'white': '#ffffff', 'red': '#ff0000', 'green': '#008000', 'blue': '#0000ff',
      'yellow': '#ffff00', 'purple': '#800080', 'orange': '#ffa500', 'pink': '#ffc0cb', 'gray': '#808080',
      'grey': '#808080', 'brown': '#a52a2a', 'cyan': '#00ffff', 'magenta': '#ff00ff', 'lime': '#00ff00',
      'maroon': '#800000', 'navy': '#000080', 'olive': '#808000', 'silver': '#c0c0c0', 'teal': '#008080'
    };
    
    if (namedColors[colorString]) {
      return namedColors[colorString];
    }
    
    // If nothing matches, return the original string (might be a valid color already)
    return colorString;
  };

  const handleColorChange = (colorName, value) => {
    const parsedColor = parseColor(value);
    setTempSettings(prev => ({
      ...prev,
      [colorName]: parsedColor
    }));
  };

  const handleSaveColor = (colorName) => {
    const updated = { ...tempSettings };
    setPlatformSettings(prev => ({ ...prev, [colorName]: updated[colorName] }));
    try {
      const saved = localStorage.getItem('chainiq_platform_settings');
      const existing = saved ? JSON.parse(saved) : {};
      localStorage.setItem('chainiq_platform_settings', JSON.stringify({ ...existing, [colorName]: updated[colorName] }));
    } catch (err) { console.warn('Failed to persist color to localStorage:', err); }
    logAdminAction('Admin', 'Update Color Setting', `Updated ${colorName} to ${tempSettings[colorName]}`);
    showNotification(`${colorName.replace('Color', ' color')} updated successfully.`, 'success');
  };

  return (
    <div id="settings-section" className="admin-section">
      <h2>⚙️ Platform Settings & Configuration</h2>
      <p className="text-sm text-gray-400 mb-6">Configure global platform settings, security policies, and fee structures. Changes take effect immediately after saving.</p>
      
      <form onSubmit={handleSaveSettings}>
        {/* General Settings Card */}
        <div className="dashboard-card mb-6">
          <h3 className="text-lg font-semibold mb-4 text-yellow-400 flex items-center gap-2">
            📋 General Settings
          </h3>
          <p className="text-sm text-gray-400 mb-4">Basic platform configuration including branding and user registration controls.</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="admin-form-group mb-6">
              <label htmlFor="platform-name" className="admin-form-label">Platform Name</label>
              <input type="text" id="platform-name" name="platformName" className="admin-input" value={tempSettings.platformName} onChange={handleSettingChange} />
              <small className="text-xs text-gray-500">The name displayed throughout the platform interface.</small>
            </div>
            
            <div className="admin-form-group mb-6">
              <label htmlFor="base-currency" className="admin-form-label">Base Currency</label>
              <input type="text" id="base-currency" name="baseCurrency" className="admin-input" value={tempSettings.baseCurrency} onChange={handleSettingChange} />
              <small className="text-xs text-gray-500">Primary currency for transactions and displays (e.g., USD, EUR).</small>
            </div>
            
            <div className="admin-form-group mb-6">
              <label htmlFor="support-email" className="admin-form-label">Support Email</label>
              <input type="email" id="support-email" name="supportEmail" className="admin-input" value={tempSettings.supportEmail} onChange={handleSettingChange} />
              <small className="text-xs text-gray-500">Email address for user support inquiries.</small>
            </div>
            
            <div className="admin-form-group mb-6">
              <div className="flex items-center justify-between">
                <div>
                  <label htmlFor="registration-enabled" className="admin-form-label mb-1 block">✅ Registration Enabled</label>
                  <small className="text-xs text-gray-500">Allow new users to create accounts on the platform.</small>
                </div>
                <input type="checkbox" id="registration-enabled" name="registrationEnabled" checked={tempSettings.registrationEnabled} onChange={handleSettingChange} className="w-4 h-4 cursor-pointer" />
              </div>
            </div>
            
            <div className="admin-form-group mb-6 md:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <label htmlFor="kyc-required" className="admin-form-label mb-1 block">📋 KYC Required for Withdrawals</label>
                  <small className="text-xs text-gray-500">Require Know Your Customer verification before allowing fund withdrawals.</small>
                </div>
                <input type="checkbox" id="kyc-required" name="kycRequiredForWithdrawals" checked={tempSettings.kycRequiredForWithdrawals} onChange={handleSettingChange} className="w-4 h-4 cursor-pointer" />
              </div>
            </div>
          </div>
        </div>

        {/* Platform Branding & Appearance Card */}
        <div className="dashboard-card mb-6">
          <h3 className="text-lg font-semibold mb-4 text-yellow-400 flex items-center gap-2">
            🎨 Platform Branding & Appearance
          </h3>
          <p className="text-sm text-gray-400 mb-4">Customize platform branding, contact information, and visual appearance including colors and hero content.</p>

          {/* Platform Identity */}
          <div className="mb-6">
            <h4 className="text-md font-semibold mb-3 text-gray-300">🏢 Platform Identity</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="admin-form-group mb-6">
                <label htmlFor="platform-name-branding" className="admin-form-label">Platform Name</label>
                <input type="text" id="platform-name-branding" name="platformName" className="admin-input" value={tempSettings.platformName} onChange={handleSettingChange} />
                <small className="text-xs text-gray-500">Full platform name for branding and headers.</small>
              </div>

              <div className="admin-form-group mb-6">
                <label htmlFor="platform-abbreviation" className="admin-form-label">Platform Abbreviation</label>
                <input type="text" id="platform-abbreviation" name="platformAbbreviation" className="admin-input" value={tempSettings.platformAbbreviation} onChange={handleSettingChange} maxLength="5" />
                <small className="text-xs text-gray-500">Short abbreviation for icons, badges, and logos (max 5 chars).</small>
              </div>

              <div className="admin-form-group mb-6">
                <label htmlFor="platform-year" className="admin-form-label">Platform Year</label>
                <input type="text" id="platform-year" name="platformYear" className="admin-input" value={tempSettings.platformYear} onChange={handleSettingChange} />
                <small className="text-xs text-gray-500">Year for copyright notices and branding.</small>
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div className="mb-6">
            <h4 className="text-md font-semibold mb-3 text-gray-300">📞 Contact Information</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="admin-form-group mb-6">
                <label htmlFor="platform-phone" className="admin-form-label">Phone Number</label>
                <input type="tel" id="platform-phone" name="platformPhone" className="admin-input" value={tempSettings.platformPhone} onChange={handleSettingChange} />
                <small className="text-xs text-gray-500">Business phone number for customer support.</small>
              </div>

              <div className="admin-form-group mb-6">
                <label htmlFor="support-email-branding" className="admin-form-label">Support Email</label>
                <input type="email" id="support-email-branding" name="supportEmail" className="admin-input" value={tempSettings.supportEmail} onChange={handleSettingChange} />
                <small className="text-xs text-gray-500">Primary support email address.</small>
              </div>

              <div className="admin-form-group mb-6 md:col-span-2">
                <label htmlFor="platform-address" className="admin-form-label">Business Address</label>
                <textarea id="platform-address" name="platformAddress" className="admin-input" rows="3" value={tempSettings.platformAddress} onChange={handleSettingChange} />
                <small className="text-xs text-gray-500">Complete business address for legal and contact purposes.</small>
              </div>
            </div>
          </div>

          {/* Hero Content */}
          <div className="mb-6">
            <h4 className="text-md font-semibold mb-3 text-gray-300">🚀 Hero Content</h4>
            <div className="grid grid-cols-1 gap-6">
              <div className="admin-form-group mb-6">
                <label htmlFor="hero-header" className="admin-form-label">Hero Header</label>
                <input type="text" id="hero-header" name="heroHeader" className="admin-input" value={tempSettings.heroHeader} onChange={handleSettingChange} />
                <small className="text-xs text-gray-500">Main headline displayed on the landing page hero section.</small>
              </div>

              <div className="admin-form-group mb-6">
                <label htmlFor="hero-statement" className="admin-form-label">Hero Statement</label>
                <textarea id="hero-statement" name="heroStatement" className="admin-input" rows="4" value={tempSettings.heroStatement} onChange={handleSettingChange} />
                <small className="text-xs text-gray-500">Descriptive text below the hero header explaining the platform's value proposition.</small>
              </div>
            </div>
          </div>

          {/* Color Scheme */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-md font-semibold text-gray-300">🎨 Color Scheme</h4>
              <button type="button" onClick={handleRevertToDefaults} className="btn-small btn-secondary">
                🔄 Revert to Default Colors
              </button>
            </div>
            <p className="text-xs text-gray-500 mb-4">Customize the platform's color scheme. You can use color pickers, paste hex codes (#FF0000), RGB (rgb(255,0,0)), HSL (hsl(0,100%,50%)), or named colors (red, blue, etc.). Individual save buttons allow you to update colors immediately.</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="admin-form-group mb-6">
                <label htmlFor="primary-color" className="admin-form-label">Primary Color</label>
                <div className="flex gap-2 mb-2">
                  <input 
                    type="color" 
                    id="primary-color" 
                    className="w-12 h-10 border border-gray-600 rounded cursor-pointer" 
                    value={tempSettings.primaryColor} 
                    onChange={(e) => handleColorChange('primaryColor', e.target.value)} 
                  />
                  <input 
                    type="text" 
                    className="admin-input flex-1" 
                    value={tempSettings.primaryColor} 
                    onChange={(e) => handleColorChange('primaryColor', e.target.value)} 
                    placeholder="#000000, rgb(0,0,0), hsl(0,0%,0%), red, etc." 
                  />
                  <div 
                    className="w-10 h-10 border border-gray-600 rounded" 
                    style={{ backgroundColor: tempSettings.primaryColor }}
                    title={`Current: ${tempSettings.primaryColor}`}
                  ></div>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => handleSaveColor('primaryColor')} className="btn-small btn-primary flex-1">
                    💾 Save Primary
                  </button>
                </div>
                <small className="text-xs text-gray-500 block mt-1">Main brand color for headers and primary buttons.</small>
              </div>

              <div className="admin-form-group mb-6">
                <label htmlFor="secondary-color" className="admin-form-label">Secondary Color</label>
                <div className="flex gap-2 mb-2">
                  <input 
                    type="color" 
                    id="secondary-color" 
                    className="w-12 h-10 border border-gray-600 rounded cursor-pointer" 
                    value={tempSettings.secondaryColor} 
                    onChange={(e) => handleColorChange('secondaryColor', e.target.value)} 
                  />
                  <input 
                    type="text" 
                    className="admin-input flex-1" 
                    value={tempSettings.secondaryColor} 
                    onChange={(e) => handleColorChange('secondaryColor', e.target.value)} 
                    placeholder="#000000, rgb(0,0,0), hsl(0,0%,0%), red, etc." 
                  />
                  <div 
                    className="w-10 h-10 border border-gray-600 rounded" 
                    style={{ backgroundColor: tempSettings.secondaryColor }}
                    title={`Current: ${tempSettings.secondaryColor}`}
                  ></div>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => handleSaveColor('secondaryColor')} className="btn-small btn-primary flex-1">
                    💾 Save Secondary
                  </button>
                </div>
                <small className="text-xs text-gray-500 block mt-1">Secondary color for cards and secondary elements.</small>
              </div>

              <div className="admin-form-group mb-6">
                <label htmlFor="accent-color" className="admin-form-label">Accent Color</label>
                <div className="flex gap-2 mb-2">
                  <input 
                    type="color" 
                    id="accent-color" 
                    className="w-12 h-10 border border-gray-600 rounded cursor-pointer" 
                    value={tempSettings.accentColor} 
                    onChange={(e) => handleColorChange('accentColor', e.target.value)} 
                  />
                  <input 
                    type="text" 
                    className="admin-input flex-1" 
                    value={tempSettings.accentColor} 
                    onChange={(e) => handleColorChange('accentColor', e.target.value)} 
                    placeholder="#000000, rgb(0,0,0), hsl(0,0%,0%), red, etc." 
                  />
                  <div 
                    className="w-10 h-10 border border-gray-600 rounded" 
                    style={{ backgroundColor: tempSettings.accentColor }}
                    title={`Current: ${tempSettings.accentColor}`}
                  ></div>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => handleSaveColor('accentColor')} className="btn-small btn-primary flex-1">
                    💾 Save Accent
                  </button>
                </div>
                <small className="text-xs text-gray-500 block mt-1">Accent color for highlights and call-to-action elements.</small>
              </div>

              <div className="admin-form-group mb-6">
                <label htmlFor="background-color" className="admin-form-label">Background Color</label>
                <div className="flex gap-2 mb-2">
                  <input 
                    type="color" 
                    id="background-color" 
                    className="w-12 h-10 border border-gray-600 rounded cursor-pointer" 
                    value={tempSettings.backgroundColor} 
                    onChange={(e) => handleColorChange('backgroundColor', e.target.value)} 
                  />
                  <input 
                    type="text" 
                    className="admin-input flex-1" 
                    value={tempSettings.backgroundColor} 
                    onChange={(e) => handleColorChange('backgroundColor', e.target.value)} 
                    placeholder="#000000, rgb(0,0,0), hsl(0,0%,0%), red, etc." 
                  />
                  <div 
                    className="w-10 h-10 border border-gray-600 rounded" 
                    style={{ backgroundColor: tempSettings.backgroundColor }}
                    title={`Current: ${tempSettings.backgroundColor}`}
                  ></div>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => handleSaveColor('backgroundColor')} className="btn-small btn-primary flex-1">
                    💾 Save Background
                  </button>
                </div>
                <small className="text-xs text-gray-500 block mt-1">Main background color for the application.</small>
              </div>

              <div className="admin-form-group mb-6">
                <label htmlFor="text-color" className="admin-form-label">Text Color</label>
                <div className="flex gap-2 mb-2">
                  <input 
                    type="color" 
                    id="text-color" 
                    className="w-12 h-10 border border-gray-600 rounded cursor-pointer" 
                    value={tempSettings.textColor} 
                    onChange={(e) => handleColorChange('textColor', e.target.value)} 
                  />
                  <input 
                    type="text" 
                    className="admin-input flex-1" 
                    value={tempSettings.textColor} 
                    onChange={(e) => handleColorChange('textColor', e.target.value)} 
                    placeholder="#000000, rgb(0,0,0), hsl(0,0%,0%), red, etc." 
                  />
                  <div 
                    className="w-10 h-10 border border-gray-600 rounded" 
                    style={{ backgroundColor: tempSettings.textColor }}
                    title={`Current: ${tempSettings.textColor}`}
                  ></div>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => handleSaveColor('textColor')} className="btn-small btn-primary flex-1">
                    💾 Save Text
                  </button>
                </div>
                <small className="text-xs text-gray-500 block mt-1">Primary text color for readability.</small>
              </div>
            </div>
          </div>
        </div>

        {/* Security Settings Card */}
        <div className="dashboard-card mb-6">
          <h3 className="text-lg font-semibold mb-4 text-yellow-400 flex items-center gap-2">
            🔒 Security Settings
          </h3>
          <p className="text-sm text-gray-400 mb-4">Configure authentication and security policies to protect user accounts and platform integrity.</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="admin-form-group mb-6">
              <div className="flex items-center justify-between">
                <div>
                  <label htmlFor="2fa-enabled" className="admin-form-label mb-1 block">🔐 2FA Enforcement</label>
                  <small className="text-xs text-gray-500">Require two-factor authentication for all user logins.</small>
                </div>
                <input type="checkbox" id="2fa-enabled" name="twoFactorAuthEnabled" checked={tempSettings.twoFactorAuthEnabled} onChange={handleSettingChange} className="w-4 h-4 cursor-pointer" />
              </div>
            </div>
            
            <div className="admin-form-group mb-6">
              <label htmlFor="session-timeout" className="admin-form-label">⏱️ Session Timeout (minutes)</label>
              <input type="number" id="session-timeout" name="sessionTimeoutMinutes" className="admin-input" value={tempSettings.sessionTimeoutMinutes} onChange={handleSettingChange} />
              <small className="text-xs text-gray-500">Maximum time of inactivity before automatic logout.</small>
            </div>
            
            <div className="admin-form-group mb-6 md:col-span-2">
              <label htmlFor="failed-login-attempts" className="admin-form-label">🚫 Max Failed Login Attempts</label>
              <input type="number" id="failed-login-attempts" name="maxFailedLoginAttempts" className="admin-input" value={tempSettings.maxFailedLoginAttempts} onChange={handleSettingChange} />
              <small className="text-xs text-gray-500">Number of incorrect login attempts before account lockout.</small>
            </div>
          </div>
        </div>

        {/* User Fees Configuration Card */}
        <div className="dashboard-card mb-6">
          <h3 className="text-lg font-semibold mb-4 text-yellow-400 flex items-center gap-2">
            💰 User Fees Configuration
          </h3>
          <p className="text-sm text-gray-400 mb-4">Set percentage-based fees for various platform services and fixed fees for card-related operations.</p>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="admin-form-group mb-6">
              <label htmlFor="deposit-fee" className="admin-form-label">📥 Deposit Fee (%)</label>
              <input type="number" step="0.01" id="deposit-fee" name="depositFee" className="admin-input" value={tempUserFees.depositFee} onChange={handleFeeChange} />
              <small className="text-xs text-gray-500">Fee charged on fund deposits.</small>
            </div>
            
            <div className="admin-form-group mb-6">
              <label htmlFor="withdrawal-fee" className="admin-form-label">📤 Withdrawal Fee (%)</label>
              <input type="number" step="0.01" id="withdrawal-fee" name="withdrawalFee" className="admin-input" value={tempUserFees.withdrawalFee} onChange={handleFeeChange} />
              <small className="text-xs text-gray-500">Fee charged on fund withdrawals.</small>
            </div>
            
            <div className="admin-form-group mb-6">
              <label htmlFor="trading-fee" className="admin-form-label">🔄 Trading Fee (%)</label>
              <input type="number" step="0.01" id="trading-fee" name="tradingFee" className="admin-input" value={tempUserFees.tradingFee} onChange={handleFeeChange} />
              <small className="text-xs text-gray-500">Fee charged on trading transactions.</small>
            </div>
            
            <div className="admin-form-group mb-6">
              <label htmlFor="card-issuance-fee" className="admin-form-label">🎫 Card Issuance Fee (USD)</label>
              <input type="number" step="0.01" id="card-issuance-fee" name="cardIssuanceFee" className="admin-input" value={tempUserFees.cardIssuanceFee} onChange={handleFeeChange} />
              <small className="text-xs text-gray-500">One-time fee for issuing new cards.</small>
            </div>
            
            <div className="admin-form-group mb-6 sm:col-span-2 lg:col-span-4">
              <label htmlFor="card-maintenance-fee" className="admin-form-label">💳 Card Maintenance Fee (USD/month)</label>
              <input type="number" step="0.01" id="card-maintenance-fee" name="cardMaintenanceFee" className="admin-input" value={tempUserFees.cardMaintenanceFee} onChange={handleFeeChange} />
              <small className="text-xs text-gray-500">Monthly recurring fee for active card maintenance.</small>
            </div>
          </div>
        </div>

        {/* Client-Specific Fees Configuration Card */}
        <div className="dashboard-card mb-6">
          <h3 className="text-lg font-semibold mb-4 text-yellow-400 flex items-center gap-2">
            👤 Client-Specific Fees
          </h3>
          <p className="text-sm text-gray-400 mb-4">Override global fees for individual clients. Client-specific fees take precedence over global fees when set.</p>
          
          {/* Client Selection */}
          <div className="mb-4">
            <label htmlFor="client-select" className="admin-form-label">Select Client</label>
            <select 
              id="client-select" 
              className="admin-input" 
              value={selectedClientId} 
              onChange={(e) => handleClientSelection(e.target.value)}
            >
              <option value="">Choose a client...</option>
              {clients.map(client => (
                <option key={client.id} value={client.id}>
                  {client.name} ({client.email})
                  {tempClientSpecificFees[client.id] ? ' - Custom Fees' : ''}
                </option>
              ))}
            </select>
            <small className="text-xs text-gray-500">Select a client to view or modify their specific fees.</small>
          </div>

          {selectedClientId && (
            <div className="border-t border-gray-600 pt-4">
              <h4 className="text-md font-semibold mb-3 text-gray-300">
                Custom Fees for {clients.find(c => c.id === selectedClientId)?.name}
              </h4>
              <p className="text-xs text-gray-500 mb-4">
                Leave fields empty to use global fees. Only set values that should override the defaults.
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="admin-form-group mb-6">
                  <label htmlFor="client-deposit-fee" className="admin-form-label">📥 Deposit Fee (%)</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    id="client-deposit-fee" 
                    name="depositFee" 
                    className="admin-input" 
                    value={tempClientSpecificFees[selectedClientId]?.depositFee || ''} 
                    onChange={handleClientFeeChange}
                    placeholder={`Global: ${tempUserFees.depositFee}%`}
                  />
                  <small className="text-xs text-gray-500">
                    Effective: {getEffectiveFee('depositFee', selectedClientId)}%
                  </small>
                </div>
                
                <div className="admin-form-group mb-6">
                  <label htmlFor="client-withdrawal-fee" className="admin-form-label">📤 Withdrawal Fee (%)</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    id="client-withdrawal-fee" 
                    name="withdrawalFee" 
                    className="admin-input" 
                    value={tempClientSpecificFees[selectedClientId]?.withdrawalFee || ''} 
                    onChange={handleClientFeeChange}
                    placeholder={`Global: ${tempUserFees.withdrawalFee}%`}
                  />
                  <small className="text-xs text-gray-500">
                    Effective: {getEffectiveFee('withdrawalFee', selectedClientId)}%
                  </small>
                </div>
                
                <div className="admin-form-group mb-6">
                  <label htmlFor="client-trading-fee" className="admin-form-label">🔄 Trading Fee (%)</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    id="client-trading-fee" 
                    name="tradingFee" 
                    className="admin-input" 
                    value={tempClientSpecificFees[selectedClientId]?.tradingFee || ''} 
                    onChange={handleClientFeeChange}
                    placeholder={`Global: ${tempUserFees.tradingFee}%`}
                  />
                  <small className="text-xs text-gray-500">
                    Effective: {getEffectiveFee('tradingFee', selectedClientId)}%
                  </small>
                </div>
                
                <div className="admin-form-group mb-6">
                  <label htmlFor="client-card-issuance-fee" className="admin-form-label">🎫 Card Issuance Fee (USD)</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    id="client-card-issuance-fee" 
                    name="cardIssuanceFee" 
                    className="admin-input" 
                    value={tempClientSpecificFees[selectedClientId]?.cardIssuanceFee || ''} 
                    onChange={handleClientFeeChange}
                    placeholder={`Global: $${tempUserFees.cardIssuanceFee}`}
                  />
                  <small className="text-xs text-gray-500">
                    Effective: ${getEffectiveFee('cardIssuanceFee', selectedClientId)}
                  </small>
                </div>
                
                <div className="admin-form-group mb-6 sm:col-span-2 lg:col-span-4">
                  <label htmlFor="client-card-maintenance-fee" className="admin-form-label">💳 Card Maintenance Fee (USD/month)</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    id="client-card-maintenance-fee" 
                    name="cardMaintenanceFee" 
                    className="admin-input" 
                    value={tempClientSpecificFees[selectedClientId]?.cardMaintenanceFee || ''} 
                    onChange={handleClientFeeChange}
                    placeholder={`Global: $${tempUserFees.cardMaintenanceFee}`}
                  />
                  <small className="text-xs text-gray-500">
                    Effective: ${getEffectiveFee('cardMaintenanceFee', selectedClientId)}
                  </small>
                </div>
              </div>
            </div>
          )}

          {/* Summary of clients with custom fees */}
          {Object.keys(tempClientSpecificFees).length > 0 && (
            <div className="mt-4 p-3 bg-gray-700 rounded-lg">
              <h5 className="text-sm font-semibold text-gray-300 mb-2">Clients with Custom Fees:</h5>
              <div className="text-xs text-gray-400">
                {Object.keys(tempClientSpecificFees).map(clientId => {
                  const client = clients.find(c => c.id === clientId);
                  if (!client) return null;
                  const customFees = Object.keys(tempClientSpecificFees[clientId]).filter(key => 
                    tempClientSpecificFees[clientId][key] !== undefined && 
                    tempClientSpecificFees[clientId][key] !== ''
                  );
                  return (
                    <div key={clientId} className="mb-1">
                      {client.name}: {customFees.join(', ')}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Save Button */}
        <div className="flex justify-center">
          <button type="submit" className="btn-primary btn-lg px-8 py-3 text-lg font-semibold">
            💾 Save All Settings
          </button>
        </div>
      </form>
    </div>
  );
};

export default Settings;
