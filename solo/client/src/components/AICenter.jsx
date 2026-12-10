
import { useEffect, useMemo, useState } from 'react';
import './ai-center.css';

// ============================================
// API CONFIGURATION
// ============================================

const API_BASE = (
  import.meta.env.VITE_API_URL || 'http://localhost:4000'
).replace(/\/+$/, '');

async function request(path, method = 'GET', body) {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Login session missing. Please login again.');
  }

  const cleanPath = path.startsWith('/')
    ? path
    : `/${path}`;

  let response;

  try {
    response = await fetch(`${API_BASE}/api${cleanPath}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: body !== undefined
        ? JSON.stringify(body)
        : undefined,
    });
  } catch (error) {
    throw new Error(
      'Cannot connect to SOLO SYSTEM backend. Check your internet or backend URL.'
    );
  }

  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    throw new Error(
      'Authentication failed. Please logout and login again.'
    );
  }

  if (response.status === 429) {
    throw new Error(
      data.error || 'AI request limit reached. Try again later.'
    );
  }

  if (!response.ok) {
    throw new Error(
      data.error ||
      data.message ||
      `Server error: ${response.status}`
    );
  }

  return data;
}

// ============================================
// DASHBOARD CONTEXT
// ============================================

function getDashboardContext(d) {
  return {
    level: d?.level?.level ?? 1,
    xp: d?.xp ?? 0,
    streak: d?.streak ?? 0,

    levelProgress: d?.level
      ? {
          into: d.level.into,
          next: d.level.next,
          progress: d.level.progress,
        }
      : null,

    attr: Array.isArray(d?.attr)
      ? d.attr
      : [],

    quests: Array.isArray(d?.quests)
      ? d.quests.slice(0, 12).map((quest) => ({
          title: quest.title,
          difficulty: quest.difficulty,
          status: quest.status,
          minutes: quest.minutes,
        }))
      : [],
  };
}

// ============================================
// MESSAGE NORMALIZER
// ============================================

function normalizeMessage(item) {
  return {
    role: item?.role === 'user'
      ? 'user'
      : 'model',

    text: String(item?.text || ''),
  };
}

// ============================================
// MAIN COMPONENT
// ============================================

export default function AICenter({
  d,
  say = () => {},
  onRefresh = () => {},
}) {
  const [tab, setTab] = useState('Mentor');

  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');

  const [goal, setGoal] = useState('');
  const [availableMinutes, setAvailableMinutes] = useState(60);

  const [suggestions, setSuggestions] = useState([]);
  const [analysis, setAnalysis] = useState(null);

  const [busy, setBusy] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState('');

  const context = useMemo(
    () => getDashboardContext(d),
    [d]
  );

  // ============================================
  // LOAD CHAT HISTORY
  // ============================================

  useEffect(() => {
    let active = true;

    async function loadHistory() {
      setHistoryLoading(true);

      try {
        const data = await request('/ai/history');

        if (!active) return;

        const history = Array.isArray(data?.messages)
          ? data.messages
          : [];

        setMessages(history.map(normalizeMessage));
        setError('');
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setHistoryLoading(false);
        }
      }
    }

    loadHistory();

    return () => {
      active = false;
    };
  }, []);

  // ============================================
  // SEND CHAT MESSAGE
  // ============================================

  async function sendMessage(event) {
    event?.preventDefault();

    const cleanMessage = message.trim();

    if (!cleanMessage || busy) return;

    if (cleanMessage.length > 2000) {
      setError('Message cannot exceed 2000 characters.');
      return;
    }

    setBusy(true);
    setError('');
    setMessage('');

    setMessages((previous) => [
      ...previous,
      {
        role: 'user',
        text: cleanMessage,
      },
    ]);

    try {
      const data = await request('/ai/chat', 'POST', {
        message: cleanMessage,
        context,
      });

      if (!data?.answer) {
        throw new Error('AI returned an empty response.');
      }

      setMessages((previous) => [
        ...previous,
        {
          role: 'model',
          text: data.answer,
        },
      ]);
    } catch (err) {
      setError(err.message);

      // Keep user's message available for retry.
      setMessage(cleanMessage);
    } finally {
      setBusy(false);
    }
  }

  // ============================================
  // GENERATE QUESTS
  // ============================================

  async function generateQuests() {
    if (busy) return;

    if (!goal.trim()) {
      setError('Please enter your goal first.');
      return;
    }

    setBusy(true);
    setError('');
    setSuggestions([]);

    try {
      const data = await request('/ai/quests', 'POST', {
        goal: goal.trim(),
        availableMinutes,
        context,
      });

      const quests = Array.isArray(data?.quests)
        ? data.quests
        : [];

      setSuggestions(quests);

      if (!quests.length) {
        setError('No quests generated. Please try again.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // ============================================
  // ADD QUEST TO EXISTING QUEST SYSTEM
  // ============================================

  async function addQuest(quest) {
    if (busy) return;

    setBusy(true);
    setError('');

    try {
      await request('/quests', 'POST', {
        title: quest.title,
        description: quest.description,
        difficulty: quest.difficulty,
        attr: quest.attr,
        minutes: quest.minutes,
        deadline: new Date(
          Date.now() + 24 * 60 * 60 * 1000
        ).toISOString(),
      });

      setSuggestions((previous) =>
        previous.filter((item) => item !== quest)
      );

      say('SYSTEM', 'Quest added successfully.');

      await onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // ============================================
  // PERFORMANCE ANALYSIS
  // ============================================

  async function analyzePerformance() {
    if (busy) return;

    setBusy(true);
    setError('');
    setAnalysis(null);

    try {
      const data = await request('/ai/analyze', 'POST', {
        context,
      });

      setAnalysis(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // ============================================
  // UI
  // ============================================

  return (
    <section className="ai-center">

      {/* HEADER */}

      <header className="ai-header">
        <div>
          <span className="ai-kicker">
            SOLO SYSTEM / INTELLIGENCE
          </span>

          <h2>AI SYSTEM CORE</h2>

          <p>
            Your AI mentor, quest planner and progress analyst.
          </p>
        </div>

        <div className="ai-orb" aria-hidden="true">
          AI
        </div>
      </header>

      {/* TABS */}

      <nav className="ai-tabs">
        {['Mentor', 'Quest Generator', 'Performance'].map(
          (item) => (
            <button
              key={item}
              type="button"
              className={tab === item ? 'active' : ''}
              onClick={() => {
                setTab(item);
                setError('');
              }}
            >
              {item}
            </button>
          )
        )}
      </nav>

      {/* ERROR */}

      {error && (
        <div className="ai-error" role="alert">
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      {/* ========================================
          MENTOR
      ======================================== */}

      {tab === 'Mentor' && (
        <div className="ai-panel">

          <div className="ai-chat-list">

            {historyLoading && (
              <div className="ai-thinking">
                Loading chat history...
              </div>
            )}

            {!historyLoading && messages.length === 0 && (
              <div className="ai-empty">
                <b>Welcome to SOLO AI.</b>

                <span>
                  Ask me about DSA, programming, projects,
                  study planning or productivity.
                </span>
              </div>
            )}

            {messages.map((item, index) => (
              <div
                className={`ai-message ${
                  item.role === 'user'
                    ? 'user'
                    : 'assistant'
                }`}
                key={index}
              >
                <small>
                  {item.role === 'user' ? 'YOU' : 'SOLO AI'}
                </small>

                <p>{item.text}</p>
              </div>
            ))}

            {busy && (
              <div className="ai-thinking">
                SOLO AI is thinking...
              </div>
            )}
          </div>

          <form
            className="ai-composer"
            onSubmit={sendMessage}
          >
            <input
              type="text"
              value={message}
              onChange={(event) =>
                setMessage(event.target.value)
              }
              placeholder="Ask your AI mentor..."
              maxLength={2000}
              disabled={busy}
            />

            <button
              type="submit"
              disabled={busy || !message.trim()}
            >
              {busy ? 'Sending...' : 'Send'}
            </button>
          </form>
        </div>
      )}

      {/* ========================================
          QUEST GENERATOR
      ======================================== */}

      {tab === 'Quest Generator' && (
        <div className="ai-panel">

          <h3>AI Quest Generator</h3>

          <p>
            Generate realistic quests based on your daily goals.
          </p>

          <label>
            Your goal

            <input
              type="text"
              value={goal}
              onChange={(event) =>
                setGoal(event.target.value)
              }
              placeholder="Example: Learn DSA and React"
              maxLength={300}
            />
          </label>

          <label>
            Available time

            <select
              value={availableMinutes}
              onChange={(event) =>
                setAvailableMinutes(Number(event.target.value))
              }
            >
              <option value={30}>30 minutes</option>
              <option value={60}>1 hour</option>
              <option value={90}>1.5 hours</option>
              <option value={120}>2 hours</option>
              <option value={180}>3 hours</option>
              <option value={240}>4 hours</option>
            </select>
          </label>

          <button
            type="button"
            onClick={generateQuests}
            disabled={busy}
          >
            {busy ? 'Generating...' : 'Generate quests'}
          </button>

          <div className="ai-suggestion-list">
            {suggestions.map((quest, index) => (
              <article
                className="ai-suggestion"
                key={`${quest.title}-${index}`}
              >
                <div className="ai-suggestion-title">
                  <h4>{quest.title}</h4>

                  <span>{quest.xp} suggested XP</span>
                </div>

                <p>{quest.description}</p>

                <small>
                  {quest.difficulty} · {quest.minutes} minutes
                </small>

                <p className="ai-reason">
                  {quest.reason}
                </p>

                <button
                  type="button"
                  onClick={() => addQuest(quest)}
                  disabled={busy}
                >
                  Add to my quests
                </button>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ========================================
          PERFORMANCE
      ======================================== */}

      {tab === 'Performance' && (
        <div className="ai-panel">

          <h3>AI Performance Analysis</h3>

          <p>
            Get insights based on your current SOLO SYSTEM
            dashboard data.
          </p>

          <button
            type="button"
            onClick={analyzePerformance}
            disabled={busy}
          >
            {busy ? 'Analyzing...' : 'Analyze my progress'}
          </button>

          {analysis && (
            <div className="ai-analysis">

              <h4>Summary</h4>
              <p>{analysis.summary}</p>

              <h4>Strengths</h4>
              <ul>
                {(analysis.strengths || []).map(
                  (item, index) => (
                    <li key={index}>{item}</li>
                  )
                )}
              </ul>

              <h4>Areas to improve</h4>
              <ul>
                {(analysis.improvements || []).map(
                  (item, index) => (
                    <li key={index}>{item}</li>
                  )
                )}
              </ul>

              <h4>Next actions</h4>
              <ul>
                {(analysis.nextActions || []).map(
                  (item, index) => (
                    <li key={index}>{item}</li>
                  )
                )}
              </ul>

              <h4>Character recommendation</h4>
              <p>{analysis.characterRecommendation}</p>

            </div>
          )}
        </div>
      )}

      {/* FOOTER */}

      <footer className="ai-footnote">
        AI suggestions are recommendations only. Your existing
        backend controls quests, XP, levels and rewards.
      </footer>

    </section>
  );
}
