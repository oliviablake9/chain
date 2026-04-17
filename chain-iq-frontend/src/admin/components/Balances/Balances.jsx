import React, { useState, useEffect, useContext } from 'react';
import { DataContext, NotificationContext } from '../../App';

const Balances = () => {
  const { users, setUsers, cryptoData, cardData, setCardData, logAdminAction } = useContext(DataContext);
  const showNotification = useContext(NotificationContext);

  const [cryptoUserSearch, setCryptoUserSearch] = useState('');
  const [cryptoSearchResults, setCryptoSearchResults] = useState([]);
  const [selectedCryptoUser, setSelectedCryptoUser] = useState(null);
  const [cryptoAsset, setCryptoAsset] = useState('');
  const [cryptoAmount, setCryptoAmount] = useState('');
  const [cryptoUnit, setCryptoUnit] = useState('crypto');

  const [cardUserSearch, setCardUserSearch] = useState('');
  const [cardSearchResults, setCardSearchResults] = useState([]);
  const [selectedCardUser, setSelectedCardUser] = useState(null);
  const [selectedCard, setSelectedCard] = useState('');
  const [cardBalanceAmount, setCardBalanceAmount] = useState('');

  const selectedCardUserCards = selectedCardUser ? cardData.filter(card => card.userId === selectedCardUser.id) : [];

  const searchUsers = (query) => {
    const normalizedQuery = query.trim().toLowerCase();
    if (normalizedQuery.length === 0) return [];
    return users.filter(user =>
      user.name?.toLowerCase().includes(normalizedQuery) ||
      user.email?.toLowerCase().includes(normalizedQuery) ||
      user.id?.toLowerCase().includes(normalizedQuery) ||
      user.phone?.toLowerCase().includes(normalizedQuery)
    );
  };

  useEffect(() => {
    setCryptoSearchResults(searchUsers(cryptoUserSearch));
  }, [cryptoUserSearch, users]);

  useEffect(() => {
    setCardSearchResults(searchUsers(cardUserSearch));
  }, [cardUserSearch, users]);

  useEffect(() => {
    if (selectedCardUser) {
      if (selectedCardUserCards.length > 0) {
        setSelectedCard(selectedCardUserCards[0].id); // Select the first card by default
      } else {
        setSelectedCard('');
      }
    } else {
      setSelectedCard('');
    }
  }, [selectedCardUser, selectedCardUserCards]);

  const handleCryptoUserSelect = (user) => {
    setSelectedCryptoUser(user);
    setCryptoUserSearch(user.name);
    setCryptoSearchResults([]);
  };

  const handleCardUserSelect = (user) => {
    setSelectedCardUser(user);
    setCardUserSearch(user.name);
    setCardSearchResults([]);
  };

  const handleSetCryptoBalance = (e) => {
    e.preventDefault();
    if (!selectedCryptoUser || !cryptoAsset || !cryptoAmount) {
      showNotification('Please fill all crypto balance fields.', 'error');
      return;
    }

    const assetInfo = cryptoData.find(asset => asset.id === cryptoAsset);
    if (!assetInfo) {
      showNotification('Invalid crypto asset selected.', 'error');
      return;
    }

    const amount = parseFloat(cryptoAmount);
    if (isNaN(amount)) {
      showNotification('Invalid amount.', 'error');
      return;
    }

    const cryptoValue = cryptoUnit === 'usd' ? amount / assetInfo.price : amount;

    setUsers(prevUsers => prevUsers.map(user => {
      if (user.id === selectedCryptoUser.id) {
        return {
          ...user,
          balances: {
            ...user.balances,
            [cryptoAsset]: cryptoValue,
          },
        };
      }
      return user;
    }));

    const equivalenceText = cryptoUnit === 'crypto'
      ? ` (~$${(cryptoValue * assetInfo.price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`
      : ` (~${cryptoValue.toFixed(6)} ${assetInfo.ticker})`;

    logAdminAction('Admin', 'Set Crypto Balance', `Set ${assetInfo.asset} balance for ${selectedCryptoUser.name} to ${cryptoAmount} ${cryptoUnit === 'crypto' ? assetInfo.ticker : 'USD'}${equivalenceText}`);
    showNotification(`Balance for ${assetInfo.asset} updated for ${selectedCryptoUser.name}.${equivalenceText}`, 'success');
    setCryptoAmount('');
  };

  const handleSetCardBalance = (e) => {
    e.preventDefault();
    if (!selectedCardUser || !selectedCard || !cardBalanceAmount) {
      showNotification('Please fill all card balance fields.', 'error');
      return;
    }

    const amount = parseFloat(cardBalanceAmount);
    if (isNaN(amount)) {
      showNotification('Invalid amount.', 'error');
      return;
    }

    setCardData(prevCardData => prevCardData.map(card => {
      if (card.id === selectedCard) {
        return { ...card, balance: amount };
      }
      return card;
    }));

    const cardInfo = cardData.find(card => card.id === selectedCard);
    logAdminAction('Admin', 'Set Card Balance', `Set balance for card **** ${cardInfo.cardNumber.slice(-4)} to ${amount}`);
    showNotification(`Balance for card ending in ${cardInfo.cardNumber.slice(-4)} updated.`, 'success');
    setCardBalanceAmount('');
  };

  const selectedAssetInfo = cryptoData.find(asset => asset.id === cryptoAsset);
  const calculatedSafeAmount = parseFloat(cryptoAmount);
  const cryptoEquivalent = selectedAssetInfo && !isNaN(calculatedSafeAmount) ?
    (cryptoUnit === 'crypto'
      ? (calculatedSafeAmount * selectedAssetInfo.price)
      : (calculatedSafeAmount / selectedAssetInfo.price))
    : null;
  const equivalentLabel = selectedAssetInfo ?
    (cryptoUnit === 'crypto'
      ? `Equivalent USD value: $${cryptoEquivalent?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : `Equivalent ${selectedAssetInfo.ticker}: ${cryptoEquivalent?.toFixed(6)} ${selectedAssetInfo.ticker}`)
    : 'Select an asset to preview equivalence.';

  return (
    <div id="balances-section" className="admin-section">
      <h2>💰 Balances Management</h2>
      <div style={{ marginBottom: '48px' }}>
        <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '16px', color: '#c0c5ce' }}>💳 Manage Crypto Balances</h3>
        <div className="admin-form-group">
          <label htmlFor="crypto-user-search" className="admin-form-label">🔍 Select Client (Search by name, email, phone, or client ID)</label>
          <div style={{ position: 'relative', marginBottom: '16px' }}>
            <input
              type="search"
              id="crypto-user-search"
              className="admin-input"
              placeholder="Search name, email, phone or ID..."
              autoComplete="off"
              value={cryptoUserSearch}
              onChange={(e) => setCryptoUserSearch(e.target.value)}
            />
            {(cryptoSearchResults.length > 0 || cryptoUserSearch.trim().length > 0) && (
              <div style={{ width: '100%', background: '#1b2a45', border: '1px solid #2d3e52', borderRadius: '6px', marginTop: '8px', maxHeight: '240px', overflowY: 'auto' }}>
                {cryptoSearchResults.length > 0 ? cryptoSearchResults.map(user => (
                  <div
                    key={user.id}
                    onClick={() => handleCryptoUserSelect(user)}
                    style={{ padding: '8px 12px', cursor: 'pointer', borderBottom: '1px solid #2d3e52', color: '#c0c5ce' }}
                    onMouseEnter={(e) => e.target.style.background = '#2d3e52'}
                    onMouseLeave={(e) => e.target.style.background = 'transparent'}
                  >
                    <div><strong>{user.name}</strong> <span style={{ opacity: 0.75 }}>({user.id})</span></div>
                    <div style={{ fontSize: '0.9rem', opacity: 0.8 }}>{user.email}{user.phone ? ` · ${user.phone}` : ''}</div>
                  </div>
                )) : (
                  <div style={{ padding: '12px', color: '#8c9cb5' }}>
                    No clients found for "{cryptoUserSearch.trim()}"
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <fieldset id="crypto-balance-fieldset" disabled={!selectedCryptoUser} style={{ opacity: !selectedCryptoUser ? 0.5 : 1 }}>
          <form id="crypto-balance-form" onSubmit={handleSetCryptoBalance}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px', marginBottom: '16px' }}>
              <div className="admin-form-group">
                <label htmlFor="crypto-asset-select" className="admin-form-label">🪙 Asset</label>
                <select
                  id="crypto-asset-select"
                  className="admin-input"
                  value={cryptoAsset}
                  onChange={(e) => setCryptoAsset(e.target.value)}
                >
                  <option value="">Select Asset</option>
                  {cryptoData.map(asset => (
                    <option key={asset.id} value={asset.id}>{asset.asset} ({asset.ticker})</option>
                  ))}
                </select>
              </div>
              <div className="admin-form-group">
                <label htmlFor="crypto-balance-amount" className="admin-form-label">💵 Amount</label>
                <input
                  type="number"
                  step="any"
                  id="crypto-balance-amount"
                  className="admin-input"
                  placeholder="e.g., 0.5"
                  required
                  value={cryptoAmount}
                  onChange={(e) => setCryptoAmount(e.target.value)}
                />
              </div>
              <div className="admin-form-group">
                <label htmlFor="crypto-balance-unit" className="admin-form-label">📊 Unit</label>
                <select
                  id="crypto-balance-unit"
                  className="admin-input"
                  value={cryptoUnit}
                  onChange={(e) => setCryptoUnit(e.target.value)}
                >
                  <option value="crypto">Crypto</option>
                  <option value="usd">USD</option>
                </select>
              </div>
            </div>
            <div style={{ marginBottom: '16px', fontSize: '0.95rem', color: '#b0c1d7' }}>
              {cryptoAmount.trim() && selectedAssetInfo ? equivalentLabel : 'Enter an amount and asset to see the equivalent value.'}
            </div>
            <button type="submit" className="btn-primary">Set Balance</button>
          </form>
        </fieldset>
      </div>
      <div>
        <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '16px', color: '#c0c5ce' }}>💳 Manage Card Balances</h3>
        <div className="admin-form-group">
          <label htmlFor="card-balance-user-search" className="admin-form-label">🔍 Select Client (Search by name, email, phone, or client ID)</label>
          <div style={{ position: 'relative', marginBottom: '16px' }}>
            <input
              type="search"
              id="card-balance-user-search"
              className="admin-input"
              placeholder="Search name, email, phone or ID..."
              autoComplete="off"
              value={cardUserSearch}
              onChange={(e) => setCardUserSearch(e.target.value)}
            />
            {(cardSearchResults.length > 0 || cardUserSearch.trim().length > 0) && (
              <div style={{ width: '100%', background: '#1b2a45', border: '1px solid #2d3e52', borderRadius: '6px', marginTop: '8px', maxHeight: '240px', overflowY: 'auto' }}>
                {cardSearchResults.length > 0 ? cardSearchResults.map(user => (
                  <div
                    key={user.id}
                    onClick={() => handleCardUserSelect(user)}
                    style={{ padding: '8px 12px', cursor: 'pointer', borderBottom: '1px solid #2d3e52', color: '#c0c5ce' }}
                    onMouseEnter={(e) => e.target.style.background = '#2d3e52'}
                    onMouseLeave={(e) => e.target.style.background = 'transparent'}
                  >
                    <div><strong>{user.name}</strong> <span style={{ opacity: 0.75 }}>({user.id})</span></div>
                    <div style={{ fontSize: '0.9rem', opacity: 0.8 }}>{user.email}{user.phone ? ` · ${user.phone}` : ''}</div>
                  </div>
                )) : (
                  <div style={{ padding: '12px', color: '#8c9cb5' }}>
                    No clients found for "{cardUserSearch.trim()}"
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        {selectedCardUser && (
          <div style={{ marginBottom: '16px', padding: '16px', background: '#131c2c', border: '1px solid #24324d', borderRadius: '10px' }}>
            <div style={{ fontWeight: 600, marginBottom: '10px', color: '#f3ba2f' }}>Issued cards for {selectedCardUser.name}</div>
            {selectedCardUserCards.length > 0 ? (
              <div style={{ display: 'grid', gap: '10px' }}>
                {selectedCardUserCards.map(card => (
                  <div key={card.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: '#0f1628', border: '1px solid #24324d', borderRadius: '8px' }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{card.type} Card</div>
                      <div style={{ fontSize: '0.9rem', color: '#9fb1d1' }}>**** **** **** {card.cardNumber.slice(-4)}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 600 }}>${card.balance.toFixed(2)}</div>
                      <div style={{ fontSize: '0.85rem', color: '#9fb1d1' }}>{card.isFrozen ? 'Frozen' : 'Active'}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: '#8c9cb5' }}>No cards are currently issued to this client. Issue a card from Card Management first.</div>
            )}
          </div>
        )}
        <fieldset id="card-balance-fieldset" disabled={!selectedCardUser} style={{ opacity: !selectedCardUser ? 0.5 : 1 }}>
          <form id="card-balance-form" onSubmit={handleSetCardBalance}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px', marginBottom: '16px' }}>
              <div className="admin-form-group">
                <label htmlFor="card-select" className="admin-form-label">🎫 Card</label>
                <select
                  id="card-select"
                  className="admin-input"
                  value={selectedCard}
                  onChange={(e) => setSelectedCard(e.target.value)}
                  disabled={!selectedCardUser || cardData.filter(card => card.userId === selectedCardUser.id).length === 0}
                >
                  {selectedCardUser && cardData.filter(card => card.userId === selectedCardUser.id).map(card => (
                    <option key={card.id} value={card.id}>{card.cardholderName} - **** {card.cardNumber.slice(-4)}</option>
                  ))}
                  {selectedCardUser && cardData.filter(card => card.userId === selectedCardUser.id).length === 0 && (
                    <option value="">No cards for this client</option>
                  )}
                </select>
              </div>
              <div className="admin-form-group">
                <label htmlFor="card-balance-amount" className="admin-form-label">💵 Balance (USD)</label>
                <input
                  type="number"
                  step="any"
                  id="card-balance-amount"
                  className="admin-input"
                  placeholder="e.g., 1000.00"
                  required
                  value={cardBalanceAmount}
                  onChange={(e) => setCardBalanceAmount(e.target.value)}
                />
              </div>
            </div>
            <button type="submit" className="btn-primary">Set Card Balance</button>
          </form>
        </fieldset>
      </div>
    </div>
  );
};

export default Balances;