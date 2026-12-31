export function EmptyFridgeIllustration() {
  return (
    <svg viewBox="0 0 280 210" className="empty-illustration" role="img" aria-label="Un frigorifero aperto con qualche alimento">
      <circle cx="140" cy="108" r="96" fill="#F1E8D9" />
      <ellipse cx="140" cy="194" rx="86" ry="8" fill="#DCD3C3" opacity="0.7" />
      <rect x="78" y="28" width="130" height="160" rx="20" fill="#FFFDF8" stroke="#183F33" strokeWidth="5" />
      <line x1="80" y1="98" x2="206" y2="98" stroke="#183F33" strokeWidth="4" />
      <rect x="88" y="42" width="36" height="8" rx="4" fill="#E1D8C8" />
      <rect x="88" y="111" width="36" height="8" rx="4" fill="#E1D8C8" />
      <rect x="88" y="152" width="58" height="8" rx="4" fill="#E1D8C8" />
      <rect x="199" y="36" width="26" height="144" rx="11" fill="#F4C95D" stroke="#183F33" strokeWidth="5" />
      <rect x="211" y="50" width="5" height="28" rx="2.5" fill="#183F33" />
      <text x="140" y="86" textAnchor="middle" fontSize="26">🥛</text>
      <text x="170" y="88" textAnchor="middle" fontSize="19">🍎</text>
      <text x="135" y="143" textAnchor="middle" fontSize="24">🥕</text>
      <text x="166" y="145" textAnchor="middle" fontSize="20">🧀</text>
      <path d="M54 56c-8-12-2-23 11-26 2 13-2 22-11 26Z" fill="#9FB77A" />
      <path d="M54 56c-10-3-17-11-17-23 12 2 19 11 17 23Z" fill="#C6D79A" />
      <circle cx="226" cy="30" r="7" fill="#EF6A3A" />
    </svg>
  );
}

export function ReceiptIllustration() {
  return (
    <div className="receipt-illustration" aria-hidden="true">
      <div className="scan-corner scan-corner-tl" />
      <div className="scan-corner scan-corner-tr" />
      <div className="scan-corner scan-corner-bl" />
      <div className="scan-corner scan-corner-br" />
      <div className="receipt-paper">
        <p className="receipt-shop">TUPPI MARKET</p>
        <p className="receipt-sub">Scontrino dimostrativo</p>
        <div className="receipt-row"><span>Latte</span><span>1,29</span></div>
        <div className="receipt-row"><span>Uova</span><span>2,49</span></div>
        <div className="receipt-row"><span>Spinaci</span><span>1,79</span></div>
        <div className="receipt-row"><span>Pasta</span><span>0,99</span></div>
        <div className="receipt-row"><span>Pomodori</span><span>2,40</span></div>
        <div className="receipt-row receipt-total"><span>TOTALE</span><span>8,96</span></div>
        <div className="receipt-barcode" />
      </div>
      <span className="receipt-spark receipt-spark-one">✦</span>
      <span className="receipt-spark receipt-spark-two">✦</span>
    </div>
  );
}
