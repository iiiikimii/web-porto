import { useState } from 'react';
import { Github, Mail, MapPin, Phone, Send } from 'lucide-react';
import { CV_DATA } from '../data/portfolioData.js';

export function ContactSection({ apiBase }) {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [status, setStatus] = useState({ type: null, text: '' });
  const [submitting, setSubmitting] = useState(false);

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
      // Static GitHub Pages fallback
      const mailto = `mailto:${CV_DATA.email}?subject=${encodeURIComponent(
        form.subject || `Portfolio Message from ${form.name}`,
      )}&body=${encodeURIComponent(`${form.message}\n\nFrom: ${form.name} (${form.email})`)}`;
      window.location.href = mailto;
      setStatus({
        type: 'ok',
        text: 'Backend unavailable in static mode — opened your email client directly.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="eyebrow">
              <Mail size={14} />
              <span>Contact</span>
            </span>
            <h2 className="section-title">Let&apos;s Build Something Together</h2>
            <p className="section-subtitle">
              Open to software engineering internships, full-stack projects, IoT collaborations,
              and project management roles.
            </p>
          </div>
        </div>

        <div className="contact-grid">
          <div className="card contact-info-card">
            <h3 style={{ fontSize: '1.2rem' }}>Direct Channels</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginTop: 6 }}>
              Reach me directly via email, phone, or GitHub.
            </p>

            <div className="contact-items">
              <a href={`mailto:${CV_DATA.email}`} className="contact-item">
                <Mail size={18} />
                <div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Email</div>
                  <div>{CV_DATA.email}</div>
                </div>
              </a>

              <a href={`tel:${CV_DATA.phone}`} className="contact-item">
                <Phone size={18} />
                <div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Phone</div>
                  <div>{CV_DATA.phone}</div>
                </div>
              </a>

              <a
                href={CV_DATA.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="contact-item"
              >
                <Github size={18} />
                <div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>GitHub</div>
                  <div>github.com/{CV_DATA.githubUsername}</div>
                </div>
              </a>

              <div className="contact-item">
                <MapPin size={18} />
                <div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Location</div>
                  <div>{CV_DATA.location}</div>
                </div>
              </div>
            </div>
          </div>

          <form className="card contact-form-card form-grid" onSubmit={handleSubmit}>
            <h3 style={{ fontSize: '1.2rem' }}>Send a Message</h3>
            <div className="form-row-2">
              <div className="field">
                <label htmlFor="contact-name">Your Name</label>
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
                placeholder="Software Engineering Opportunity / Project Collaboration"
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
            </div>

            {status.text && (
              <div className={`form-feedback ${status.type === 'ok' ? 'ok' : 'err'}`}>
                {status.text}
              </div>
            )}

            <div>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <Send size={16} />
                <span>{submitting ? 'Sending…' : 'Send Message'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
