import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  Zap,
  ShieldCheck,
  Copy,
  Check,
  ExternalLink,
  Loader2,
  FlaskConical,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react';
import { CRYPTO_NETWORKS, SABOTAGE_EFFECTS } from '../constants/effects.js';
import { apiUrl } from '../utils/socket.js';

export default function PaymentModal({
  isOpen,
  tier,
  activeEffects,
  devSimulationEnabled,
  devMode,
  onClose,
  onStateUpdate,
}) {
  const [nickname, setNickname] = useState('');
  const [selectedEffect, setSelectedEffect] = useState('upside_down');
  const [selectedNetwork, setSelectedNetwork] = useState('TON');
  const [step, setStep] = useState('configure'); // 'configure' | 'checkout'
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const isNuke = tier === 'nuke';
  const amountUsd = isNuke ? 5 : 1;

  // Reset modal state whenever opened
  useEffect(() => {
    if (isOpen) {
      setStep('configure');
      setInvoice(null);
      setError('');
      setCopied(false);
      setLoading(false);
      setSimulating(false);
    }
  }, [isOpen, tier]);

  // Countdown timer for active crypto invoice
  useEffect(() => {
    if (!invoice?.expiresAt || step !== 'checkout') return undefined;
    const updateTimer = () => {
      const remaining = Math.max(0, Math.floor((new Date(invoice.expiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(remaining);
    };
    updateTimer();
    const id = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(id);
  }, [invoice, step]);

  // Poll order status while waiting on crypto confirmation (in case webhook arrives while tab reconnected)
  useEffect(() => {
    if (!isOpen || step !== 'checkout' || !invoice?.orderId) return undefined;
    const id = window.setInterval(async () => {
      try {
        const res = await fetch(apiUrl(`/api/payments/${encodeURIComponent(invoice.orderId)}`));
        if (!res.ok) return;
        const data = await res.json();
        if (data.status === 'paid') {
          onClose();
        }
      } catch {
        // Ignore transient network blips while polling
      }
    }, 3500);
    return () => window.clearInterval(id);
  }, [isOpen, step, invoice, onClose]);

  if (!isOpen) return null;

  const formatCountdown = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleCreateInvoice = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/payments/create-invoice'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tier,
          effectId: isNuke ? undefined : selectedEffect,
          nickname: nickname.trim() || undefined,
          network: selectedNetwork,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not create payment invoice.');
      }
      setInvoice(data);
      setStep('checkout');
    } catch (err) {
      setError(err.message || 'Network error creating invoice.');
    } finally {
      setLoading(false);
    }
  };

  const handleSimulatePayment = async (existingOrderId = null) => {
    setError('');
    setSimulating(true);
    try {
      const payload = existingOrderId
        ? { orderId: existingOrderId }
        : {
            tier,
            effectId: isNuke ? undefined : selectedEffect,
            nickname: nickname.trim() || undefined,
            network: selectedNetwork,
          };

      const res = await fetch(apiUrl('/api/payments/simulate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Simulation failed.');
      }
      if (data.state && onStateUpdate) {
        onStateUpdate(data.state);
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Could not simulate payment.');
    } finally {
      setSimulating(false);
    }
  };

  const handleCopyAddress = async () => {
    if (!invoice?.payAddress) return;
    try {
      await navigator.clipboard.writeText(invoice.payAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const canSimulate = devSimulationEnabled && devMode;

  return (
    <div
      data-no-quack="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={isNuke ? 'Nuke and Save payment' : 'Choose a sabotage effect'}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl bg-white border border-neutral-200 shadow-2xl text-neutral-900">
        {/* Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white/95 backdrop-blur border-b border-neutral-100">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('configure')}
                className="p-1 -ml-1 rounded-full hover:bg-neutral-100 text-neutral-500 hover:text-neutral-900"
                aria-label="Back to options"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="flex items-center gap-2">
              {isNuke ? (
                <ShieldCheck className="w-4 h-4 text-amber-600" />
              ) : (
                <Zap className="w-4 h-4 text-neutral-900" />
              )}
              <h2 className="text-sm font-semibold tracking-tight">
                {isNuke ? 'Nuke & Save ($5)' : 'Break This Website ($1)'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {step === 'configure' ? (
            <>
              {/* Nickname input */}
              <div>
                <label
                  htmlFor="btw-nickname"
                  className="block text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-500 mb-1.5"
                >
                  Nickname <span className="normal-case tracking-normal text-neutral-400">(optional, max 20 chars)</span>
                </label>
                <input
                  id="btw-nickname"
                  type="text"
                  maxLength={20}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder={isNuke ? 'e.g. Alex the Savior' : 'e.g. Agent Chaos'}
                  className="w-full h-10 px-3.5 rounded-xl border border-neutral-200 bg-neutral-50/70 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:bg-white focus:border-neutral-900 transition-colors"
                />
                <p className="mt-1 text-[11px] text-neutral-400">
                  Shown live to everyone. URLs and profanity are automatically filtered.
                </p>
              </div>

              {/* Effect picker for $1 sabotage */}
              {!isNuke ? (
                <div>
                  <span className="block text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-500 mb-2">
                    Choose ONE Sabotage Effect
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {SABOTAGE_EFFECTS.map((effect) => {
                      const activeCount = activeEffects?.[effect.id] || 0;
                      const isSelected = selectedEffect === effect.id;
                      return (
                        <button
                          key={effect.id}
                          type="button"
                          onClick={() => setSelectedEffect(effect.id)}
                          className={`text-left p-3 rounded-xl border transition-all ${
                            isSelected
                              ? 'border-neutral-900 bg-neutral-900 text-white shadow-sm'
                              : 'border-neutral-200 bg-white hover:border-neutral-400 text-neutral-900'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                              <span aria-hidden="true">{effect.emoji}</span>
                              <span>{effect.name}</span>
                            </span>
                            {activeCount > 0 && (
                              <span
                                className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                                  isSelected
                                    ? 'bg-white/20 text-white'
                                    : 'bg-neutral-100 text-neutral-600'
                                }`}
                              >
                                ×{activeCount}
                              </span>
                            )}
                          </div>
                          <p
                            className={`mt-1 text-[11px] leading-snug ${
                              isSelected ? 'text-neutral-300' : 'text-neutral-500'
                            }`}
                          >
                            {effect.tagline}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950">
                  <p className="font-medium">What happens when you press Nuke &amp; Save:</p>
                  <ul className="mt-2 space-y-1 text-xs text-amber-900/90 list-disc list-inside">
                    <li>Triggers a dramatic 3-second nuclear flash across every connected tab.</li>
                    <li>Wipes all active sabotages and resets the canvas to pristine #FAFAFA.</li>
                    <li>Crowns you as <strong>The Savior of the Website</strong> on the main banner &amp; leaderboard.</li>
                  </ul>
                </div>
              )}

              {/* Crypto network selector */}
              <div>
                <span className="block text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-500 mb-2">
                  Low-Fee Crypto Network
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {CRYPTO_NETWORKS.map((net) => {
                    const isSelected = selectedNetwork === net.id;
                    return (
                      <button
                        key={net.id}
                        type="button"
                        onClick={() => setSelectedNetwork(net.id)}
                        className={`p-2.5 rounded-xl border text-center transition-all ${
                          isSelected
                            ? 'border-neutral-900 bg-neutral-100 text-neutral-900 font-semibold'
                            : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400'
                        }`}
                      >
                        <div className="text-xs font-medium">{net.name}</div>
                        <div className="text-[10px] font-mono text-neutral-500 mt-0.5">
                          {net.feeHint}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Action buttons */}
              <div className="space-y-2.5 pt-1">
                {canSimulate && (
                  <button
                    type="button"
                    disabled={simulating || loading}
                    onClick={() => handleSimulatePayment(null)}
                    className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
                  >
                    {simulating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <FlaskConical className="w-4 h-4" />
                    )}
                    <span>
                      Dev Test: Simulate ${amountUsd} {isNuke ? 'Nuke & Save' : 'Sabotage'} Instantly
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={loading || simulating}
                  onClick={handleCreateInvoice}
                  className={`w-full h-11 rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 ${
                    canSimulate
                      ? 'bg-neutral-900 hover:bg-neutral-800 text-white'
                      : isNuke
                        ? 'bg-amber-500 hover:bg-amber-600 text-neutral-950'
                        : 'bg-neutral-900 hover:bg-neutral-800 text-white'
                  }`}
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Pay ${amountUsd} with {selectedNetwork} Crypto</span>
                </button>
              </div>
            </>
          ) : (
            /* Step 2: Crypto Invoice Checkout */
            invoice && (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs font-mono bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5">
                  <span className="text-neutral-600">
                    {invoice.effectName} • <strong className="text-neutral-900">{invoice.nickname}</strong>
                  </span>
                  <span className="text-neutral-500 tabular-nums">
                    {formatCountdown(secondsLeft)}
                  </span>
                </div>

                {/* QR Code & Amount */}
                <div className="flex flex-col items-center p-5 rounded-2xl border border-neutral-200 bg-[#FAFAFA]">
                  <div className="p-3 bg-white rounded-xl border border-neutral-200 shadow-sm">
                    <QRCodeSVG value={invoice.qrData || invoice.payAddress} size={156} />
                  </div>
                  <div className="mt-3 text-lg font-mono font-semibold text-neutral-900 tabular-nums">
                    {invoice.payAmount} {invoice.payCurrency}
                  </div>
                  {invoice.isDemoAddress && (
                    <span className="mt-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-mono">
                      Demo Invoice ({invoice.provider} mode)
                    </span>
                  )}
                </div>

                {/* Copyable Deposit Address */}
                <div>
                  <span className="block text-[10px] font-mono uppercase tracking-[0.14em] text-neutral-500 mb-1">
                    Deposit Address ({invoice.network})
                  </span>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 truncate px-3 py-2 rounded-lg bg-neutral-100 border border-neutral-200 text-xs font-mono text-neutral-800">
                      {invoice.payAddress}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyAddress}
                      className="h-9 px-3 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 inline-flex items-center gap-1.5 text-xs font-medium shrink-0"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                {/* Hosted Payment Link (OxaPay / Cryptomus) */}
                {invoice.paymentUrl && (
                  <a
                    href={invoice.paymentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full h-10 rounded-xl border border-neutral-300 bg-white hover:bg-neutral-50 text-sm font-medium inline-flex items-center justify-center gap-2"
                  >
                    <span>Open Hosted Checkout</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                {/* Waiting status */}
                <div className="flex items-center justify-center gap-2 text-xs font-mono text-neutral-500 py-1">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-neutral-400" />
                  <span>Waiting for webhook confirmation (/api/webhooks/crypto)...</span>
                </div>

                {/* Dev simulate webhook confirmation */}
                {canSimulate && (
                  <button
                    type="button"
                    disabled={simulating}
                    onClick={() => handleSimulatePayment(invoice.orderId)}
                    className="w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-mono font-medium inline-flex items-center justify-center gap-2"
                  >
                    {simulating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FlaskConical className="w-3.5 h-3.5" />
                    )}
                    <span>Dev Test: Simulate Webhook Paid</span>
                  </button>
                )}

                <p className="text-[10px] font-mono text-center text-neutral-400">
                  Order ID: {invoice.orderId}
                </p>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
