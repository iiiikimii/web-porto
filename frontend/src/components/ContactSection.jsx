import { useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Copy, Send } from 'lucide-react';
import { CV_DATA } from '../data/portfolioData.js';
import { Reveal } from './Reveal.jsx';

export function ContactSection({ apiBase }) {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [status, setStatus] = useState({ type: null, text: '' });
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(null);

  const copyValue = async (key, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus({ type: null, text: '' });

    try {
      const res = await fetch(`${apiBase}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Static mode');
      }
      const data = await res.json();
      if (!res.ok) {
        setStatus({ type: 'err', text: data.error || 'Could not send message.' });
      } else {
        setStatus({ type: 'ok', text: data.message });
        setForm({ name: '', email: '', subject: '', message: '' });
      }
    } catch {
      const mailto = `mailto:${CV_DATA.email}?subject=${encodeURIComponent(
        form.subject || `Portfolio Message from ${form.name}`,
      )}&body=${encodeURIComponent(`${form.message}\n\nFrom: ${form.name} (${form.email})`)}`;
      window.location.href = mailto;
      setStatus({
        type: 'ok',
        text: 'Opened your email client directly.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="section">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="section-index">05 / Contact</span>
            <h2 className="section-title">Get in Touch</h2>
            <p className="section-subtitle">
              Open to software engineering internships, full-stack projects, IoT builds, and
              technical project management roles.
            </p>
          </div>
        </div>

        <div className="contact-grid">
          <Reveal>
            <ul className="channel-list">
              <li className="channel-row">
                <div>
                  <div className="channel-label">Email</div>
                  <a href={`mailto:${CV_DATA.email}`} className="channel-value">
                    {CV_DATA.email}
                  </a>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => copyValue('email', CV_DATA.email)}
                  aria-label="Copy email address"
                >
                  {copied === 'email' ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                </button>
              </li>

              <li className="channel-row">
                <div>
                  <div className="channel-label">Phone / WhatsApp</div>
                  <a href={`tel:${CV_DATA.phone}`} className="channel-value">
                    {CV_DATA.phone}
                  </a>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => copyValue('phone', CV_DATA.phone)}
                  aria-label="Copy phone number"
                >
                  {copied === 'phone' ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                </button>
              </li>

              <li className="channel-row">
                <div>
                  <div className="channel-label">GitHub</div>
                  <a href={CV_DATA.githubUrl} target="_blank" rel="noreferrer" className="channel-value">
                    github.com/{CV_DATA.githubUsername} ↗
                  </a>
                </div>
              </li>

              <li className="channel-row">
                <div>
                  <div className="channel-label">Location</div>
                  <div className="channel-value">{CV_DATA.location}, Indonesia</div>
                </div>
              </li>
            </ul>
          </Reveal>

          <Reveal delay={60}>
            <form className="contact-form" onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="contact-name">Name</label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    minLength={2}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Alex Pratama"
                  />
                </div>
                <div className="field">
                  <label htmlFor="contact-email">Email</label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="alex@company.com"
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="contact-subject">Subject</label>
                <input
                  id="contact-subject"
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Project / Internship Opportunity"
                />
              </div>

              <div className="field">
                <label htmlFor="contact-message">Message</label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  minLength={10}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell me about your project or role…"
                />
                <div className="field-hint">
                  {form.message.length < 10
                    ? `${10 - form.message.length} more chars`
                    : `${form.message.length} chars`}
                </div>
              </div>

              {status.text && (
                <div className={`form-feedback ${status.type === 'ok' ? 'ok' : 'err'}`} role="status">
                  {status.type === 'ok' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                  <span>{status.text}</span>
                </div>
              )}

              <div>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <Send size={14} />
                  <span>{submitting ? 'Sending…' : 'Send Message'}</span>
                </button>
              </div>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
