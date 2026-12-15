import React, { useState, useEffect } from 'react';
import { ThumbsUp, CheckCircle2, Bell, Sparkles, ArrowRight } from 'lucide-react';
import { useFarm } from '../../context/FarmContext';
import { API_BASE_URL } from '../../utils/api';

export const STORE_CATEGORIES = [
  { id: 'Chicken', name: 'Chicken', image: '/images/categories/cat_chicken.jpg', isProminent: true, isComingSoon: false },
  { id: 'Ready To Cook', name: 'Ready To Cook', image: '/images/categories/cat_readycook.jpg', isProminent: true, isComingSoon: false },
  { id: 'Mutton', name: 'Mutton', image: '/images/categories/cat_mutton.jpg', isProminent: false, isComingSoon: true },
  { id: 'Fish & Seafood', name: 'Fish & Seafood', image: '/images/categories/cat_seafood.jpg', isProminent: false, isComingSoon: true },
  { id: 'Biryani', name: 'Biryani', image: '/images/categories/cat_biryani.jpg', isProminent: false, isComingSoon: true },
  { id: 'Snacks', name: 'Snacks', image: '/images/categories/cat_snacks.jpg', isProminent: false, isComingSoon: true }
];

const FEEDBACK_STORAGE_KEY = 'tvf_category_feedback';

const readFeedbackStore = () => {
  try {
    const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const writeFeedbackStore = (data) => {
  try {
    localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
};

export const CategoryComingSoon = ({ category, onBrowseChicken }) => {
  const { showToast } = useFarm();
  const [contactInput, setContactInput] = useState('');
  const [hasVoted, setHasVoted] = useState(false);
  const [hasSubscribed, setHasSubscribed] = useState(false);

  useEffect(() => {
    const store = readFeedbackStore();
    const entry = store[category];
    setHasVoted(Boolean(entry?.voted));
    setHasSubscribed(Boolean(entry?.contact));
    setContactInput(entry?.contact || '');
  }, [category]);

  const sendFeedbackToBackend = async (payload) => {
    try {
      await fetch(`${API_BASE_URL}/store/category-feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch {
      // Keep localStorage state if backend is offline
    }
  };

  const handleInstantVote = () => {
    const store = readFeedbackStore();
    const prev = store[category] || { votes: 0 };
    store[category] = {
      ...prev,
      voted: true,
      votes: (prev.votes || 0) + (prev.voted ? 0 : 1),
      updatedAt: new Date().toISOString()
    };
    writeFeedbackStore(store);
    setHasVoted(true);
    sendFeedbackToBackend({ category, voted: true });
    if (showToast) {
      showToast(`Vote recorded for ${category}! Thanks for your feedback.`, 'success');
    }
  };

  const handleNotifySubmit = (e) => {
    e.preventDefault();
    const trimmed = contactInput.trim();
    if (!trimmed) {
      if (showToast) {
        showToast('Please enter your WhatsApp number or Email.', 'warning');
      }
      return;
    }

    const store = readFeedbackStore();
    const prev = store[category] || { votes: 0 };
    store[category] = {
      ...prev,
      voted: true,
      votes: (prev.votes || 0) + (prev.voted ? 0 : 1),
      contact: trimmed,
      updatedAt: new Date().toISOString()
    };
    writeFeedbackStore(store);
    setHasVoted(true);
    setHasSubscribed(true);
    sendFeedbackToBackend({ category, voted: true, contact: trimmed });
    if (showToast) {
      showToast(`You're on the ${category} VIP list! 15% OFF coupon unlocked for launch day.`, 'success');
    }
  };

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '16px',
        padding: 'clamp(1.25rem, 2.5vw, 1.75rem) clamp(1.25rem, 3vw, 2rem)',
        border: '1px solid #EAEAEA',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
        marginTop: '0.5rem',
        marginBottom: '4.5rem',
        maxWidth: '720px',
        marginLeft: 'auto',
        marginRight: 'auto',
        textAlign: 'center'
      }}
    >
      {/* Coming Soon Pill */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          backgroundColor: '#FFF1F3',
          color: '#D11243',
          padding: '4px 12px',
          borderRadius: '999px',
          fontSize: '0.7rem',
          fontWeight: 700,
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
          marginBottom: '0.65rem'
        }}
      >
        <Sparkles size={13} />
        <span>Coming Soon</span>
      </div>

      {/* Headline */}
      <h2
        style={{
          fontFamily: 'var(--font-heading)',
          color: '#111827',
          fontSize: 'clamp(1.35rem, 2.5vw, 1.75rem)',
          fontWeight: 700,
          marginBottom: '0.4rem',
          lineHeight: 1.25
        }}
      >
        Farm-Fresh {category} is Coming Soon!
      </h2>
      <p
        style={{
          color: '#4B5563',
          fontSize: '0.875rem',
          maxWidth: '560px',
          margin: '0 auto 1.15rem',
          lineHeight: 1.5
        }}
      >
        We&apos;re currently sourcing the freshest, highest-quality {category} to meet our strict hygiene and cold-chain standards.
      </p>

      {/* Demand Tracker & Lead Capture Box */}
      <div
        style={{
          backgroundColor: '#F9FAFB',
          border: '1px solid #E5E7EB',
          borderRadius: '12px',
          padding: '1.1rem 1.25rem',
          marginBottom: '1.1rem'
        }}
      >
        <h3
          style={{
            color: '#111827',
            fontSize: '1rem',
            fontWeight: 700,
            marginBottom: '0.3rem'
          }}
        >
          Want us to launch {category} faster?
        </h3>
        <p
          style={{
            color: '#4B5563',
            fontSize: '0.8125rem',
            marginBottom: '0.9rem',
            lineHeight: 1.45
          }}
        >
          Tap below to cast your vote and get an <strong style={{ color: '#111827' }}>exclusive 15% OFF coupon</strong> on your first {category} order the day we go live!
        </p>

        {/* Button 1: Instant Vote */}
        <div style={{ marginBottom: '0.85rem' }}>
          <button
            type="button"
            onClick={handleInstantVote}
            disabled={hasVoted}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              backgroundColor: hasVoted ? '#10B981' : '#FFFFFF',
              color: hasVoted ? '#FFFFFF' : '#D11243',
              border: hasVoted ? '1.5px solid #10B981' : '1.5px solid #D11243',
              padding: '0.7rem 1.4rem',
              borderRadius: '8px',
              fontSize: '0.875rem',
              fontWeight: 700,
              cursor: hasVoted ? 'default' : 'pointer',
              boxShadow: hasVoted ? '0 2px 8px rgba(16, 185, 129, 0.25)' : '0 2px 6px rgba(209, 18, 67, 0.1)',
              transition: 'all 0.2s ease'
            }}
          >
            {hasVoted ? <CheckCircle2 size={17} /> : <ThumbsUp size={17} />}
            <span>{hasVoted ? 'Vote Recorded! Thanks for letting us know' : 'Count Me In! I Want This'}</span>
          </button>
        </div>

        {/* Optional Lead Capture Input */}
        <form
          onSubmit={handleNotifySubmit}
          style={{
            display: 'flex',
            gap: '0.6rem',
            maxWidth: '520px',
            margin: '0 auto',
            flexWrap: 'wrap',
            justifyContent: 'center'
          }}
        >
          <input
            type="text"
            value={contactInput}
            onChange={(e) => setContactInput(e.target.value)}
            placeholder="Enter WhatsApp Number or Email"
            aria-label="Enter WhatsApp Number or Email"
            style={{
              flex: '1 1 220px',
              height: '42px',
              padding: '0 0.875rem',
              borderRadius: '8px',
              border: '1px solid #D1D5DB',
              fontSize: '0.875rem',
              backgroundColor: '#FFFFFF',
              color: '#111827',
              outline: 'none'
            }}
          />
          <button
            type="submit"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              height: '42px',
              padding: '0 1.15rem',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: hasSubscribed ? '#10B981' : '#111827',
              color: '#FFFFFF',
              fontSize: '0.8125rem',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            <Bell size={15} />
            <span>{hasSubscribed ? 'Saved! 15% Off Unlocked' : 'Notify Me & Unlock 15% Off'}</span>
          </button>
        </form>
      </div>

      {/* Redirect Section (Keep the sale alive) */}
      <div
        style={{
          backgroundColor: '#FFF1F3',
          border: '1px solid #FBCFE8',
          borderRadius: '12px',
          padding: '1rem 1.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.85rem',
          textAlign: 'left'
        }}
      >
        <div style={{ flex: '1 1 260px' }}>
          <h4
            style={{
              color: '#111827',
              fontSize: '0.9375rem',
              fontWeight: 700,
              marginBottom: '0.2rem'
            }}
          >
            Craving something fresh today?
          </h4>
          <p
            style={{
              color: '#4B5563',
              fontSize: '0.8125rem',
              margin: 0
            }}
          >
            Our signature antibiotic-free, farm-fresh chicken is ready for express delivery right now.
          </p>
        </div>
        <button
          type="button"
          onClick={onBrowseChicken}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: '#D11243',
            color: '#FFFFFF',
            border: 'none',
            padding: '0.65rem 1.25rem',
            borderRadius: '8px',
            fontSize: '0.8125rem',
            fontWeight: 700,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            boxShadow: '0 2px 8px rgba(209, 18, 67, 0.3)'
          }}
        >
          <span>Browse Fresh Chicken Cuts</span>
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
};
