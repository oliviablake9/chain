import React, { useContext, useState } from 'react';
import { CryptoTable, TransactionTable } from '../components/Tables';
import { formatCurrency } from '../utils';
import { DataContext } from '../contexts/DataContext';
import { DepositModal, WithdrawModal } from '../components/Modals';

const CryptoAssets = () => {
  const { cryptoDataState, transactionDataState, cardDataState, userSettingsState } = useContext(DataContext);
  const [activeModal, setActiveModal] = useState(null);

  const totalCryptoBalance = cryptoDataState.reduce((acc, asset) => acc + (asset.balance * asset.price), 0);
  const totalFiatBalance = cardDataState.reduce((acc, card) => acc + card.balance, 0);

  return (
    <div id="crypto-assets-page" className="page-content active">
        <div className="crypto-actions-grid">
            <div className="table-container p-6">
                <h3 className="text-xl font-bold mb-4">Wallet Actions</h3>
                <div className="balance-breakdown mb-4">
                    <div className="balance-breakdown-item">
                        <div className="breakdown-label"><i className="fas fa-coins text-accent-yellow"></i><span>Crypto Assets</span></div>
                        <div className="breakdown-value text-accent-yellow" id="crypto-page-crypto-balance" data-usd-value={totalCryptoBalance}>{formatCurrency(totalCryptoBalance, userSettingsState.currency)}</div>
                    </div>
                    <div className="balance-breakdown-item">
                        <div className="breakdown-label"><i className="fas fa-dollar-sign text-accent-green"></i><span>Fiat Balance</span></div>
                        <div className="breakdown-value text-accent-green" id="crypto-page-fiat-balance" data-usd-value={totalFiatBalance}>{formatCurrency(totalFiatBalance, userSettingsState.currency)}</div>
                    </div>
                </div>
                <div className="form-group">
                    <label htmlFor="crypto-page-asset-select" className="form-label">Select Asset for Details</label>
                    <select id="crypto-page-asset-select" className="form-select">
                        {cryptoDataState.map(asset => <option key={asset.id} value={asset.id}>{asset.asset}</option>)}
                    </select>
                </div>
                <div className="flex gap-4">
                    <button className="btn-action btn-deposit" id="crypto-page-deposit-btn" onClick={() => setActiveModal('deposit-modal')}>Deposit</button>
                    <button className="btn-action btn-withdraw" id="crypto-page-withdraw-btn" onClick={() => setActiveModal('withdraw-modal')}>Withdraw</button>
                </div>
            </div>
            <div className="table-container p-6">
                 <h3 className="text-xl font-bold mb-4">Convert Assets</h3>
                 <div className="convert-form-grid">
                    <div className="form-group mb-0">
                        <label htmlFor="convert-from-asset" className="form-label">From</label>
                        <select id="convert-from-asset" className="form-select">
                            {cryptoDataState.map(asset => <option key={asset.id} value={asset.id}>{asset.asset}</option>)}
                        </select>
                    </div>
                     <div className="form-group mb-0">
                        <label htmlFor="convert-to-asset" className="form-label">To</label>
                        <select id="convert-to-asset" className="form-select">
                            {cryptoDataState.map(asset => <option key={asset.id} value={asset.id}>{asset.asset}</option>)}
                        </select>
                    </div>
                 </div>
                 <div className="form-group mt-4">
                    <label htmlFor="convert-amount" className="form-label">Amount</label>
                    <input type="number" id="convert-amount" className="form-input" placeholder="0.00"/>
                 </div>
                 <div id="conversion-result" className="text-center text-lg font-semibold my-2"></div>
                 <button className="btn-action btn-convert w-full" id="convert-btn">Convert</button>
            </div>
        </div>
        <div id="crypto-assets-page-table-container">
            <CryptoTable data={cryptoDataState} />
        </div>
        <div id="crypto-assets-page-tx-table-container">
            <TransactionTable data={transactionDataState} />
        </div>
        <DepositModal activeModal={activeModal} setActiveModal={setActiveModal} cryptoData={cryptoDataState} />
        <WithdrawModal activeModal={activeModal} setActiveModal={setActiveModal} cryptoData={cryptoDataState} />
    </div>
  );
};

export default CryptoAssets;