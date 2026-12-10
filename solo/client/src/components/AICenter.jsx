
import { useEffect, useMemo, useState } from 'react';
import './ai-center.css';

// ============================================
// API CONFIGURATION
// ============================================

const API_BASE = (
  import.meta.env.VITE_API_URL || 'http://localhost:4000'
).replace(/\/+$/, '');

const request = async (path, method = 'GET', body) => {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Login token missing. Please login again.');
  }

  // Ensure path starts with /
  const cleanPath = path.startsWith('/') ? path : `/${path}`;

  const response = await fetch(`${API_BASE}/api${cleanPath}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    throw new Error('Session expired or token invalid. Please login again.');
  }

  if (!response.ok) {
    throw new Error(
      data.error ||
      data.message ||
      `Request failed (${response.status})`
    );
  }

  return data;
};

// ============================================
// DASHBOARD CONTEXT
// ============================================

function snapshotFromDashboard(d) {
  return {
    level: d?.level?.level || 1,
    xp: d?.xp || 0,
    streak: d?.streak || 0,

    levelProgress: d?.level
      ? {
          into: d.level.into,
          next: d.level.next,
        }
      : undefined,

    attr: Array.isArray(d?.attr) ? d.attr : [],

    quests: Array.isArray(d?.quests)
      ? d.quests.slice(0, 12).map((q) => ({
          title: q.title,
          difficulty: q.difficulty,
          status: q.status,
          xp: q.xp,
          minutes: q.minutes,
        }))
      : [],
  };
}

// ============================================
// AI CENTER COMPONENT
// ============================================

export default function AICenter({
  d,
  say = () => {},
  onRefresh = () => {},
}) {
  const [tab, setTab] = useState('Mentor');

  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');

  const [busy, setBusy] = useState(false);

  const [goal, setGoal] = useState('');
  const [availableMinutes, setAvailableMinutes] = useState(60);

  const [suggestions, setSuggestions] = useState([]);
  const [analysis, setAnalysis] = useState(null);

  const context = useMemo(
    () => snapshotFromDashboard(d),
    [d]
  );

  // ============================================
  // LOAD AI CHAT HISTORY
  // ============================================

  useEffect(() => {
    let active = true;

    const loadHistory = async () => {
      try {
        const data = await request('/ai/history');

        if (!active) return;

        const history = Array.isArray(data)
          ? data
          : Array.isArray(data?.messages)
            ? data.messages
            : [];

        setMessages(history);
      } catch (error) {
        if (active) {
          say('AI ERROR', error.message);
        }
      }
    };

    loadHistory();

    return () => {
      active = false;
    };
  }, []);

  // ============================================
  // SEND MESSAGE TO AI MENTOR
  // ============================================

  const sendMessage = async (event) => {
    event?.preventDefault();

    const cleanMessage = message.trim();

    if (busy) return;

    if (
      cleanMessage.length < 1 ||
      cleanMessage.length > 2000
    ) {
      say('AI', 'Message must contain 1–2000 characters.');
      return;
    }

    setBusy(true);

    setMessages((old) => [
      ...old,
      {
        role: 'user',
        text: cleanMessage,
      },
    ]);

    setMessage('');

    try {
      const result = await request('/ai/chat', 'POST', {
        message: cleanMessage,
        context,
      });

      if (!result.answer) {
        throw new Error('AI returned an empty response.');
      }

      setMessages((old) => [
        ...old,
        {
          role: 'model',
          text: result.answer,
        },
      ]);
    } catch (error) {
      setMessage(cleanMessage);
      say('AI ERROR', error.message);
    } finally {
      setBusy(false);
    }
  };

  // ============================================
  // GENERATE AI QUESTS
  // ============================================

  const generateQuests = async () => {
    if (busy) return;

    if (!goal.trim()) {
      say('AI', 'Please enter your goal for today.');
      return;
    }

    setBusy(true);

    try {
      const result = await request('/ai/quests', 'POST', {
        goal: goal.trim(),
        availableMinutes,
        context,
      });

      const generatedQuests = Array.isArray(result.quests)
        ? result.quests
        : [];

      setSuggestions(generatedQuests);

      if (!generatedQuests.length) {
        say('AI', 'No quest suggestions returned. Try again.');
      }
    } catch (error) {
      say('AI ERROR', error.message);
    } finally {
      setBusy(false);
    }
  };

  // ============================================
  // ADD GENERATED QUEST TO EXISTING SYSTEM
  // ============================================

  const addQuest = async (quest) => {
    try {
      await request('/quests', 'POST', {
        title: quest.title,
        difficulty: quest.difficulty,
        attr: quest.attr,
        minutes: quest.minutes,
        criteria: quest.description,
        deadline: new Date(
          Date.now() + 86400000
        ).toISOString(),
      });

      setSuggestions((old) =>
        old.filter((item) => item !== quest)
      );

      say(
        'SYSTEM',
        'Quest added. XP will be awarded only by your existing completion rules.'
      );

      // Refresh existing dashboard data
      onRefresh();
    } catch (error) {
      say('QUEST ERROR', error.message);
    }
  };

  // ============================================
  // AI PERFORMANCE ANALYSIS
  // ============================================

  const analyze = async () => {
    if (busy) return;

    setBusy(true);

    try {
      const result = await request('/ai/analyze', 'POST', {
        context,
      });

      setAnalysis(result);
    } catch (error) {
      say('AI ERROR', error.message);
    } finally {
      setBusy(false);
    }
  };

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
        {[
          'Mentor',
          'Quest Generator',
          'Performance',
        ].map((item) => (
          <button
            key={item}
            type="button"
            className={tab === item ? 'active' : ''}
            onClick={() => setTab(item)}
          >
            {item}
          </button>
        ))}
      </nav>

      {/* ======================================
          AI MENTOR
      ====================================== */}

      {tab === 'Mentor' && (
        <div className="ai-panel">

          <div className="ai-chat-list">

            {!messages.length && (
              <div className="ai-empty">
                <b>Welcome to SOLO AI.</b>

                <span>
                  Ask about your study plan, coding practice,
                  project priorities or daily routine.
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
                key={`${index}-${item.createdAt || ''}`}
              >
                <small>
                  {item.role === 'user'
                    ? 'YOU'
                    : 'SOLO AI'}
                </small>

                <p>{item.text}</p>
              </div>
            ))}

            {busy && (
              <div className="ai-thinking">
                SOLO AI is thinking…
              </div>
            )}
          </div>

          {/* CHAT INPUT */}

          <form
            className="ai-composer"
            onSubmit={sendMessage}
          >
            <input
              value={message}
              onChange={(event) =>
                setMessage(event.target.value)
              }
              placeholder="Ask your AI mentor..."
              maxLength={2000}
              minLength={1}
              disabled={busy}
            />

            <button
              disabled={busy || !message.trim()}
              type="submit"
            >
              {busy ? 'Sending…' : 'Send'}
            </button>
          </form>
        </div>
      )}

      {/* ======================================
          QUEST GENERATOR
      ====================================== */}

      {tab === 'Quest Generator' && (
        <div className="ai-panel">

          <h3>Generate personalized quests</h3>

          <label>
            Your goal for today

            <input
              value={goal}
              onChange={(event) =>
                setGoal(event.target.value)
              }
              placeholder="e.g. Improve DSA and build my React project"
            />
          </label>

          <label>
            Available time

            <select
              value={availableMinutes}
              onChange={(event) =>
                setAvailableMinutes(
                  Number(event.target.value)
                )
              }
            >
              <option value={30}>30 minutes</option>
              <option value={60}>1 hour</option>
              <option value={90}>1.5 hours</option>
              <option value={120}>2 hours</option>
              <option value={180}>3 hours</option>
            </select>
          </label>

          <button
            type="button"
            disabled={busy}
            onClick={generateQuests}
          >
            {busy ? 'Generating…' : 'Generate quests'}
          </button>

          {/* GENERATED QUESTS */}

          <div className="ai-suggestion-list">
            {suggestions.map((quest, index) => (
              <article
                className="ai-suggestion"
                key={`${quest.title}-${index}`}
              >
                <div className="ai-suggestion-title">
                  <h4>{quest.title}</h4>

                  <span>
                    {quest.xp} suggested XP
                  </span>
                </div>

                <p>{quest.description}</p>

                <small>
                  {quest.difficulty} · {quest.minutes} min ·
                  Attribute #{Number(quest.attr) + 1}
                </small>

                <p className="ai-reason">
                  {quest.reason}
                </p>

                <button
                  type="button"
                  onClick={() => addQuest(quest)}
                >
                  Add to my quests
                </button>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ======================================
          PERFORMANCE ANALYSIS
      ====================================== */}

      {tab === 'Performance' && (
        <div className="ai-panel">

          <h3>Progress analysis</h3>

          <p>
            Gemini reviews the dashboard snapshot currently
            available to your account.
          </p>

          <button
            type="button"
            disabled={busy}
            onClick={analyze}
          >
            {busy
              ? 'Analyzing…'
              : 'Analyze my progress'}
          </button>

          {analysis && (
            <div className="ai-analysis">

              <h4>Summary</h4>

              <p>{analysis.summary}</p>

              {[
                ['Strengths', analysis.strengths],
                ['Areas to improve', analysis.improvements],
                ['Suggested next actions', analysis.nextActions],
              ].map(([heading, items]) => (
                <div key={heading}>
                  <h4>{heading}</h4>

                  <ul>
                    {(Array.isArray(items) ? items : []).map(
                      (item, index) => (
                        <li key={index}>{item}</li>
                      )
                    )}
                  </ul>
                </div>
              ))}

              <h4>
                Character evolution suggestion
              </h4>

              <p>
                {analysis.characterRecommendation}
              </p>
            </div>
          )}
        </div>
      )}

      {/* FOOTER */}

      <footer className="ai-footnote">
        AI suggestions can be imperfect. Review quests before
        adding them. Your existing backend controls XP, levels
        and penalties.
      </footer>

    </section>
  );
}
