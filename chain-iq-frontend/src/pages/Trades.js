import React, { useContext, useEffect, useMemo, useState } from 'react';
import { DataContext } from '../contexts/DataContext';
import { formatCurrency } from '../utils';
import './Trades.css';

const generateOrderBook = (basePrice, count, side) => {
  return Array.from({ length: count }, (_, i) => {
    const offset = (i + 1) * (Math.random() * 2 + 0.5);
    const price = side === 'ask' ? basePrice + offset : basePrice - offset;
    const size = +(Math.random() * 2 + 0.01).toFixed(3);
    return { price: price.toFixed(2), size: size.toFixed(3) };
  });
};

const generateMarketTrades = (basePrice, count) => {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const offset = (Math.random() - 0.5) * 40;
    const price = (basePrice + offset).toFixed(2);
    const isBuy = Math.random() > 0.5;
    const size = +(Math.random() * 1.5 + 0.001).toFixed(3);
    const d = new Date(now - i * 3000);
    const time = d.toTimeString().slice(0, 8);
    return { price, size: size.toFixed(3), isBuy, time };
  });
};

const Trades = () => {
  const { cryptoDataState, transactionDataState, userSettingsState } = useContext(DataContext);
  const [orderType, setOrderType] = useState('Limit');
  const [price, setPrice] = useState('');
  const [size, setSize] = useState('');
  const [sliderValue, setSliderValue] = useState(0);
  const [activeBottomTab, setActiveBottomTab] = useState('Positions');
  const [activeChartTab, setActiveChartTab] = useState('Chart');
  const [activeOrderBookTab, setActiveOrderBookTab] = useState('Trades');
  const [leverage, setLeverage] = useState('20x');

  const selectedAsset = useMemo(() => {
    return cryptoDataState.find(a => a.ticker === 'BTC') || cryptoDataState[0] || { asset: 'Bitcoin', ticker: 'BTC', price: 75158.5 };
  }, [cryptoDataState]);

  const currentPrice = selectedAsset.price || 75158.5;

  const asks = useMemo(() => generateOrderBook(currentPrice, 12, 'ask'), [currentPrice]);
  const bids = useMemo(() => generateOrderBook(currentPrice, 12, 'bid'), [currentPrice]);
  const marketTrades = useMemo(() => generateMarketTrades(currentPrice, 20), [currentPrice]);

  const sliderPercents = [0, 25, 50, 75, 100];

  useEffect(() => {
    const createTradingView = () => {
      if (window.TradingView && document.getElementById('tradingview_chart')) {
        try {
          new window.TradingView.widget({
            autosize: true,
            symbol: 'BINANCE:BTCUSDT',
            interval: '15',
            theme: 'dark',
            style: '1',
            locale: 'en',
            container_id: 'tradingview_chart',
            withdateranges: false,
            hide_side_toolbar: false,
            allow_symbol_change: true,
            backgroundColor: 'rgba(11,14,17,1)',
            gridColor: 'rgba(43,49,57,0.6)',
            toolbar_bg: '#161A1E',
            save_image: false,
            hide_volume: false,
          });
        } catch (e) {}
      }
    };

    if (window.TradingView) {
      createTradingView();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/tv.js';
    script.async = true;
    script.onload = createTradingView;
    document.body.appendChild(script);
    return () => { try { document.body.removeChild(script); } catch(e) {} };
  }, []);

  const maxAskSize = Math.max(...asks.map(a => parseFloat(a.size)));
  const maxBidSize = Math.max(...bids.map(b => parseFloat(b.size)));

  return (
    <div className="bn-trades-page">

      <div className="bn-topbar">
        <div className="bn-pair-info">
          <img
            src="https://cryptologos.cc/logos/bitcoin-btc-logo.svg?v=023"
            alt="BTC"
            className="bn-pair-icon"
            onError={e => { e.currentTarget.style.display = 'none'; }}
          />
          <span className="bn-pair-name">BTCUSDT</span>
          <span className="bn-pair-type">Perp</span>
        </div>

        <div className="bn-price-block">
          <span className="bn-price-main text-green">{currentPrice.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
          <span className="bn-price-sub text-green">≈ {formatCurrency(currentPrice, userSettingsState.currency)}</span>
        </div>

        <div className="bn-stats-bar">
          <div className="bn-stat">
            <span className="bn-stat-label">Mark</span>
            <span className="bn-stat-value">{(currentPrice + 1.2).toFixed(1)}</span>
          </div>
          <div className="bn-stat">
            <span className="bn-stat-label">Index</span>
            <span className="bn-stat-value">{(currentPrice - 0.8).toFixed(1)}</span>
          </div>
          <div className="bn-stat">
            <span className="bn-stat-label">Funding (8h)</span>
            <span className="bn-stat-value text-green">0.00000%</span>
          </div>
          <div className="bn-stat">
            <span className="bn-stat-label">24h High</span>
            <span className="bn-stat-value">{(currentPrice * 1.006).toFixed(1)}</span>
          </div>
          <div className="bn-stat">
            <span className="bn-stat-label">24h Low</span>
            <span className="bn-stat-value">{(currentPrice * 0.982).toFixed(1)}</span>
          </div>
          <div className="bn-stat">
            <span className="bn-stat-label">24h Vol(BTC)</span>
            <span className="bn-stat-value">163,512,491</span>
          </div>
          <div className="bn-stat">
            <span className="bn-stat-label">24h Vol(USDT)</span>
            <span className="bn-stat-value">12,194,881,034</span>
          </div>
          <div className="bn-stat">
            <span className="bn-stat-label">Open Interest</span>
            <span className="bn-stat-value">0</span>
          </div>
        </div>
      </div>

      <div className="bn-main-layout">

        <div className="bn-left-panel">
          <div className="bn-panel bn-orderbook-panel">
            <div className="bn-panel-tabs">
              <button
                className={`bn-tab ${activeOrderBookTab === 'Trades' ? 'active' : ''}`}
                onClick={() => setActiveOrderBookTab('Trades')}
                type="button"
              >Trades</button>
              <button
                className={`bn-tab ${activeOrderBookTab === 'Book' ? 'active' : ''}`}
                onClick={() => setActiveOrderBookTab('Book')}
                type="button"
              >Order Book</button>
            </div>

            {activeOrderBookTab === 'Book' && (
              <div className="bn-ob-content">
                <div className="bn-ob-header">
                  <span>Price(USDT)</span>
                  <span>Size(BTC)</span>
                  <span>Sum(BTC)</span>
                </div>
                <div className="bn-ob-asks">
                  {[...asks].reverse().map((row, i) => {
                    const pct = (parseFloat(row.size) / maxAskSize) * 100;
                    return (
                      <div key={i} className="bn-ob-row ask-row" style={{ '--depth': `${pct}%` }}>
                        <span className="text-red">{parseFloat(row.price).toLocaleString('en-US', { minimumFractionDigits: 1 })}</span>
                        <span>{row.size}</span>
                        <span>{(parseFloat(row.price) * parseFloat(row.size)).toFixed(2)}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="bn-ob-mid">
                  <span className="text-green bn-mid-price">{currentPrice.toLocaleString('en-US', { minimumFractionDigits: 1 })}</span>
                  <span className="bn-mid-sub">Mark: {(currentPrice + 1.2).toFixed(1)}</span>
                </div>
                <div className="bn-ob-bids">
                  {bids.map((row, i) => {
                    const pct = (parseFloat(row.size) / maxBidSize) * 100;
                    return (
                      <div key={i} className="bn-ob-row bid-row" style={{ '--depth': `${pct}%` }}>
                        <span className="text-green">{parseFloat(row.price).toLocaleString('en-US', { minimumFractionDigits: 1 })}</span>
                        <span>{row.size}</span>
                        <span>{(parseFloat(row.price) * parseFloat(row.size)).toFixed(2)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeOrderBookTab === 'Trades' && (
              <div className="bn-ob-content">
                <div className="bn-ob-header">
                  <span>Price(USDT)</span>
                  <span>Amount(BTC)</span>
                  <span>Time</span>
                </div>
                <div className="bn-trades-list">
                  {marketTrades.map((t, i) => (
                    <div key={i} className="bn-trade-row">
                      <span className={t.isBuy ? 'text-green' : 'text-red'}>{parseFloat(t.price).toLocaleString('en-US', { minimumFractionDigits: 1 })}</span>
                      <span>{t.size}</span>
                      <span className="bn-muted">{t.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bn-center-panel">
          <div className="bn-panel bn-chart-panel">
            <div className="bn-chart-tabs-bar">
              {['Chart', 'Info', 'Trading Data'].map(tab => (
                <button
                  key={tab}
                  type="button"
                  className={`bn-chart-tab ${activeChartTab === tab ? 'active' : ''}`}
                  onClick={() => setActiveChartTab(tab)}
                >{tab}</button>
              ))}
              <div className="bn-chart-tabs-sep" />
              {['1s', '15m', '1H', '4H', '1D', '1W'].map(tf => (
                <button key={tf} type="button" className="bn-tf-btn">{tf}</button>
              ))}
            </div>
            <div id="tradingview_chart" className="bn-chart-container" />
          </div>

          <div className="bn-panel bn-bottom-positions-panel">
            <div className="bn-bottom-tabs">
              {['Positions(0)', 'Open Orders(0)', 'Order History', 'Trade History', 'Transaction History', 'Assets'].map(tab => (
                <button
                  key={tab}
                  type="button"
                  className={`bn-bottom-tab ${activeBottomTab === tab.replace(/\(.*\)/, '').trim() ? 'active' : ''}`}
                  onClick={() => setActiveBottomTab(tab.replace(/\(.*\)/, '').trim())}
                >{tab}</button>
              ))}
            </div>
            <div className="bn-positions-empty">
              <span className="bn-muted">No {activeBottomTab.toLowerCase()} to display</span>
            </div>
          </div>
        </div>

        <div className="bn-right-panel">
          <div className="bn-panel bn-order-form-panel">
            <div className="bn-leverage-bar">
              <button type="button" className="bn-leverage-btn">Cross</button>
              <button type="button" className="bn-leverage-btn bn-leverage-active">{leverage}</button>
              <button type="button" className="bn-leverage-btn">S</button>
            </div>

            <div className="bn-order-type-tabs">
              {['Limit', 'Market', 'Stop Limit'].map(t => (
                <button
                  key={t}
                  type="button"
                  className={`bn-ot-tab ${orderType === t ? 'active' : ''}`}
                  onClick={() => setOrderType(t)}
                >{t}</button>
              ))}
            </div>

            <div className="bn-form-section">
              <div className="bn-avail-row">
                <span className="bn-muted">Avbl</span>
                <span className="bn-muted">– USDT</span>
              </div>

              <div className="bn-input-wrap">
                <span className="bn-input-label">Price</span>
                <input
                  type="number"
                  className="bn-input"
                  value={price}
                  onChange={e => setPrice(e.target.value)}
                  placeholder="0.0"
                />
                <span className="bn-input-suffix">USDT</span>
                <button type="button" className="bn-bbo-btn">BBO</button>
              </div>

              <div className="bn-input-wrap">
                <span className="bn-input-label">Size</span>
                <input
                  type="number"
                  className="bn-input"
                  value={size}
                  onChange={e => setSize(e.target.value)}
                  placeholder="0.000"
                />
                <span className="bn-input-suffix">BTC</span>
              </div>

              <div className="bn-slider-wrap">
                <div className="bn-slider-track">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={sliderValue}
                    onChange={e => setSliderValue(Number(e.target.value))}
                    className="bn-slider"
                  />
                  <div className="bn-slider-dots">
                    {sliderPercents.map(p => (
                      <button
                        key={p}
                        type="button"
                        className={`bn-slider-dot ${sliderValue >= p ? 'active' : ''}`}
                        onClick={() => setSliderValue(p)}
                      >
                        <span className="bn-slider-pct">{p}%</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bn-action-btns">
                <button type="button" className="bn-buy-btn">Buy / Long</button>
                <button type="button" className="bn-sell-btn">Sell / Short</button>
              </div>

              <div className="bn-tp-sl-row">
                <label className="bn-checkbox-label">
                  <input type="checkbox" className="bn-checkbox" />
                  <span>TP/SL</span>
                </label>
                <label className="bn-checkbox-label">
                  <input type="checkbox" className="bn-checkbox" />
                  <span>Reduce Only</span>
                </label>
              </div>
            </div>
          </div>

          <div className="bn-panel bn-account-panel">
            <div className="bn-account-title">Account</div>
            <div className="bn-account-row">
              <span className="bn-muted">Margin Ratio</span>
              <span className="bn-account-val">
                <span className="bn-margin-dot" />
                0.00%
              </span>
            </div>
            <div className="bn-account-row">
              <span className="bn-muted">Maintenance Margin</span>
              <span className="bn-account-val">0.0000 USDT</span>
            </div>
            <div className="bn-account-row">
              <span className="bn-muted">Margin Balance</span>
              <span className="bn-account-val">0.0000 USDT</span>
            </div>
            <div className="bn-account-actions">
              <button type="button" className="bn-acct-btn">Transfer</button>
              <button type="button" className="bn-acct-btn">Buy Crypto</button>
              <button type="button" className="bn-acct-btn">Swap</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Trades;
