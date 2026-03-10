import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setFormField, setHcps, resetForm } from './store/interactionSlice';
import { addMessage, setTyping } from './store/chatSlice';
import { Send, Zap, Search, Plus, Sparkles } from 'lucide-react';
import axios from 'axios';

const API_BASE = 'http://localhost:8000';

const LogInteractionScreen = () => {
  const [chatInput, setChatInput] = useState('');
  const [materialsShared, setMaterialsShared] = useState([]);
  const [samplesDistributed, setSamplesDistributed] = useState([]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(new Date().toTimeString().slice(0, 5));
  const [attendees, setAttendees] = useState('');
  const dispatch = useDispatch();
  const { form, hcps } = useSelector((state) => state.interaction);
  const { messages, isTyping } = useSelector((state) => state.chat);
  const chatEndRef = useRef(null);

  useEffect(() => {
    axios.get(`${API_BASE}/hcps`).then((res) => {
      dispatch(setHcps(res.data));
    }).catch(err => console.error("Failed to fetch HCPs", err));
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleFormChange = (e) => {
    dispatch(setFormField({ field: e.target.name, value: e.target.value }));
  };

  const submitForm = async () => {
    try {
      await axios.post(`${API_BASE}/interactions`, form);
      alert('Interaction logged successfully!');
      dispatch(resetForm());
    } catch (err) {
      alert('Error logging interaction: ' + err.message);
    }
  };

  const sendChatMessage = async () => {
    if (!chatInput.trim()) return;

    const userMsg = { role: 'user', content: chatInput };
    dispatch(addMessage(userMsg));
    setChatInput('');
    dispatch(setTyping(true));

    try {
      const history = messages.slice(-5);
      const res = await axios.post(`${API_BASE}/chat`, { text: chatInput, history });
      dispatch(addMessage({ role: 'assistant', content: res.data.response }));
    } catch (err) {
      dispatch(addMessage({ role: 'assistant', content: "Sorry, I encountered an error connecting to the AI service." }));
    } finally {
      dispatch(setTyping(false));
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendChatMessage();
    }
  };

  const suggestedFollowups = [
    '+ Schedule follow-up meeting in 2 weeks',
    '+ Send OncoBoost Phase II PDF',
    '+ Add Dr. Sharma to advisory board invite list',
  ];

  return (
    <div className="page-container">
      <h1 className="page-title">Log HCP Interaction</h1>

      <div className="main-layout">
        {/* ---- LEFT: Interaction Details Form ---- */}
        <div className="form-panel">
          <div className="panel-section">
            <h2 className="section-title">Interaction Details</h2>

            {/* Row: HCP Name + Interaction Type */}
            <div className="form-row two-col">
              <div className="form-group">
                <label className="form-label">HCP Name</label>
                <div className="input-with-icon">
                  <select
                    name="hcp_id"
                    className="form-control"
                    value={form.hcp_id}
                    onChange={handleFormChange}
                  >
                    <option value="">Search or select HCP...</option>
                    {hcps.map(h => (
                      <option key={h.id} value={h.id}>{h.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Interaction Type</label>
                <select
                  name="type"
                  className="form-control"
                  value={form.type}
                  onChange={handleFormChange}
                >
                  <option>Meeting</option>
                  <option>Face-to-Face</option>
                  <option>Virtual Meeting</option>
                  <option>Phone Call</option>
                  <option>Email Follow-up</option>
                </select>
              </div>
            </div>

            {/* Row: Date + Time */}
            <div className="form-row two-col">
              <div className="form-group">
                <label className="form-label">Date</label>
                <input
                  type="date"
                  className="form-control"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Time</label>
                <input
                  type="time"
                  className="form-control"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </div>
            </div>

            {/* Attendees */}
            <div className="form-group">
              <label className="form-label">Attendees</label>
              <input
                type="text"
                className="form-control"
                placeholder="Enter names or search..."
                value={attendees}
                onChange={(e) => setAttendees(e.target.value)}
              />
            </div>

            {/* Topics Discussed */}
            <div className="form-group">
              <label className="form-label">Topics Discussed</label>
              <textarea
                name="topic"
                className="form-control textarea"
                rows="3"
                placeholder="Enter key discussion points..."
                value={form.topic}
                onChange={handleFormChange}
              ></textarea>
            </div>

            {/* Voice Note Button */}
            <button className="voice-note-btn">
              <Sparkles size={14} />
              Summarize from Voice Note (Requires Consent)
            </button>
          </div>

          {/* Materials Shared / Samples */}
          <div className="panel-section">
            <h2 className="section-title">Materials Shared / Samples Distributed</h2>

            <div className="materials-row">
              <div className="materials-col">
                <span className="materials-label">Materials Shared</span>
                <span className="materials-empty">No materials added.</span>
              </div>
              <button className="action-btn">
                <Search size={14} /> Search/Add
              </button>
            </div>

            <div className="divider"></div>

            <div className="materials-row">
              <div className="materials-col">
                <span className="materials-label">Samples Distributed</span>
                <span className="materials-empty">No samples added.</span>
              </div>
              <button className="action-btn">
                <Plus size={14} /> Add Sample
              </button>
            </div>
          </div>

          {/* Sentiment */}
          <div className="panel-section">
            <h2 className="section-title">Observed/Inferred HCP Sentiment</h2>
            <div className="sentiment-group">
              {[
                { label: 'Positive', emoji: '😊' },
                { label: 'Neutral', emoji: '😐' },
                { label: 'Negative', emoji: '😟' },
              ].map(s => (
                <label key={s.label} className="sentiment-option">
                  <input
                    type="radio"
                    name="sentiment_radio"
                    checked={form.sentiment === s.label}
                    onChange={() => dispatch(setFormField({ field: 'sentiment', value: s.label }))}
                  />
                  <span className={`sentiment-chip ${form.sentiment === s.label ? 'active' : ''}`}>
                    {s.emoji} {s.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Outcomes */}
          <div className="panel-section">
            <h2 className="section-title">Outcomes</h2>
            <textarea
              name="key_takeaways"
              className="form-control textarea"
              rows="2"
              placeholder="Key outcomes or agreements..."
              value={form.key_takeaways}
              onChange={handleFormChange}
            ></textarea>
          </div>

          {/* Follow-up Actions */}
          <div className="panel-section">
            <h2 className="section-title">Follow-up Actions</h2>
            <textarea
              name="next_steps"
              className="form-control textarea"
              rows="2"
              placeholder="Enter next steps or tasks..."
              value={form.next_steps}
              onChange={handleFormChange}
            ></textarea>

            <div className="ai-suggestions">
              <span className="ai-suggestions-title">AI Suggested Follow-ups:</span>
              {suggestedFollowups.map((item, i) => (
                <button key={i} className="suggestion-link">{item}</button>
              ))}
            </div>
          </div>
        </div>

        {/* ---- RIGHT: AI Assistant Chat Panel ---- */}
        <div className="chat-panel">
          <div className="chat-panel-header">
            <div className="chat-header-icon">🤖</div>
            <div>
              <h3 className="chat-header-title">AI Assistant</h3>
              <p className="chat-header-subtitle">Log interaction via chat</p>
            </div>
          </div>

          <div className="chat-messages">
            {messages.map((m, i) => (
              <div key={i} className={`chat-bubble ${m.role}`}>
                {m.content}
              </div>
            ))}
            {isTyping && (
              <div className="chat-bubble assistant typing">
                <span className="dot"></span>
                <span className="dot"></span>
                <span className="dot"></span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="chat-input-bar">
            <input
              type="text"
              className="chat-input"
              placeholder="Describe interaction..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button className="chat-send-btn" onClick={sendChatMessage}>
              <Zap size={16} /> Log
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LogInteractionScreen;
