import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import membershipService from './membershipService';
import Loading from '../../components/common/Loading';

const PAYMENT_METHODS = [
  { id: 'mpesa', name: 'M-Pesa', icon: '📱' },
  { id: 'card', name: 'Credit/Debit Card', icon: '💳' },
  { id: 'bank', name: 'Bank Transfer', icon: '🏦' },
];

const PaymentInitiation = () => {
  const [searchParams] = useSearchParams();
  const [paymentMethod, setPaymentMethod] = useState('mpesa');
  const [phoneNumber, setPhoneNumber] = useState('');
  const planId = searchParams.get('plan_id') || searchParams.get('plan');
  const [amount, setAmount] = useState(searchParams.get('amount') || '');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (paymentMethod === 'mpesa' && !phoneNumber) {
      setError('Phone number is required for M-Pesa payments.');
      return;
    }

    if (!amount) {
      setError('Amount is required.');
      return;
    }

    setProcessing(true);
    try {
      const paymentData = {
        plan_id: planId,
        amount,
        payment_method: paymentMethod,
        phone_number: phoneNumber,
      };
      await membershipService.initiatePayment(paymentData);
      setMessage('Payment initiated successfully. Please check your phone to complete the transaction.');
      setProcessing(false);
    } catch {
      setError('Payment initiation failed. Please try again.');
      setProcessing(false);
    }
  };

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: '32px' }}>
      <div className="page-header" style={{ marginBottom: '24px' }}>
        <Link to="/membership/status" className="btn btn-outline btn-sm" style={{ marginBottom: '16px', display: 'inline-block' }}>
          Back to Membership
        </Link>
        <span className="section-label">Membership</span>
        <h1>Complete Payment</h1>
        <p>Securely pay for your membership plan.</p>
      </div>

      {error && <div className="error-message">{error}</div>}
      {message && <div className="success-message">{message}</div>}

      {processing ? (
        <div className="card" style={{ padding: '48px 24px', textAlign: 'center' }}>
          <Loading text="Processing payment..." />
        </div>
      ) : (
        <div className="card" style={{ padding: '32px' }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="input-group">
              <label className="input-label">Payment Method <span className="required">*</span></label>
              <div style={{ display: 'flex', gap: '12px' }}>
                {PAYMENT_METHODS.map((method) => (
                  <label
                    key={method.id}
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', flex: 1 }}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      value={method.id}
                      checked={paymentMethod === method.id}
                      onChange={() => setPaymentMethod(method.id)}
                      style={{ accentColor: 'var(--primary)' }}
                    />
                    <span style={{ fontSize: '20px' }}>{method.icon}</span>
                    <span style={{ fontWeight: '500' }}>{method.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {paymentMethod === 'mpesa' && (
              <div className="input-group">
                <label className="input-label">Phone Number <span className="required">*</span></label>
                <input
                  type="tel"
                  name="phone_number"
                  className="input"
                  placeholder="e.g., 0712345678"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  required
                />
                <p style={{ color: 'var(--muted)', fontSize: '13px', marginTop: '6px' }}>
                  Safaricom M-Pesa PayBill will be used for this transaction.
                </p>
              </div>
            )}

            <div className="input-group">
              <label className="input-label">Amount (KES) <span className="required">*</span></label>
              <input
                type="number"
                name="amount"
                className="input"
                placeholder="e.g., 1500"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label className="input-label">Plan</label>
              <input
                type="text"
                className="input"
                value={planId ? `Plan ${planId}` : 'Membership Plan'}
                readOnly
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={processing}
              style={{ alignSelf: 'flex-start' }}
            >
              {processing ? 'Processing...' : 'Initiate Payment'}
            </button>
          </form>
        </div>
      )}

      <div style={{ maxWidth: '600px', margin: '40px auto 0', padding: '0 24px' }}>
        <div className="card" style={{ padding: '24px' }}>
          <h3 style={{ color: 'var(--text)', marginBottom: '16px' }}>Payment Information</h3>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            <li style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '12px', color: 'var(--text)' }}>
              <span style={{ color: 'var(--primary)', fontWeight: '600' }}>✓</span>
              Secure payment processing via M-Pesa API.
            </li>
            <li style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '12px', color: 'var(--text)' }}>
              <span style={{ color: 'var(--primary)', fontWeight: '600' }}>✓</span>
              Membership activated instantly upon successful payment.
            </li>
            <li style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '12px', color: 'var(--text)' }}>
              <span style={{ color: 'var(--primary)', fontWeight: '600' }}>✓</span>
              Payment receipt emailed to your registered email address.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default PaymentInitiation;
