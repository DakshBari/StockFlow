import React, { useState } from 'react';
import { useStockFlow } from '../../store/StockFlowContext';
import { Modal } from '../ui/Modal';
import { HeroSection } from './HeroSection';
import { LandingFeaturesAndShowcases } from './LandingFeaturesAndShowcases';
import { LandingNavbar } from './LandingNavbar';
import { LandingWorkflowsAndFooter } from './LandingWorkflowsAndFooter';

export function LandingPage() {
  const { openRoleSelection, addToast } = useStockFlow();
  const [legalModal, setLegalModal] = useState<'contact' | 'privacy' | 'terms' | null>(null);
  const [contactMsg, setContactMsg] = useState('');
  const [contactEmail, setContactEmail] = useState('');

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactEmail.trim()) return;
    setLegalModal(null);
    setContactEmail('');
    setContactMsg('');
    addToast({
      type: 'success',
      title: 'Inquiry sent (simulated)',
      description: 'Thank you — in a live deployment, our Melbourne team would follow up shortly.',
    });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <LandingNavbar onOpenLogin={() => openRoleSelection('dashboard')} />

      <main>
        <HeroSection />
        <LandingFeaturesAndShowcases />
        <LandingWorkflowsAndFooter onOpenLegal={(kind) => setLegalModal(kind)} />
      </main>

      {/* Simulated Contact / Privacy / Terms Modal */}
      <Modal
        open={legalModal !== null}
        onClose={() => setLegalModal(null)}
        title={
          legalModal === 'contact'
            ? 'Contact StockFlow'
            : legalModal === 'privacy'
            ? 'Privacy Policy (Demo Notice)'
            : 'Terms of Service (Demo Notice)'
        }
        size="sm"
      >
        {legalModal === 'contact' ? (
          <form onSubmit={handleContactSubmit} className="space-y-3.5 text-xs">
            <p className="text-slate-600 leading-relaxed">
              Send a simulated enquiry or launch the interactive demo directly to test all StockFlow workflows.
            </p>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Work Email *</label>
              <input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="you@company.com.au"
                className="w-full px-3 py-2 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Message</label>
              <textarea
                rows={3}
                value={contactMsg}
                onChange={(e) => setContactMsg(e.target.value)}
                placeholder="Tell us about your warehouses or manufacturing workflow..."
                className="w-full px-3 py-2 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-3.5 py-2 border border-slate-200 rounded-md text-slate-700"
              >
                Close
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-medium"
              >
                Send Message
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
            <p>
              This environment is an interactive frontend demonstration of StockFlow. All inventory figures, suppliers, purchase orders, and user accounts shown inside the demo are simulated in your browser using <code className="font-mono">localStorage</code>.
            </p>
            <p>
              No external servers or third-party data transmissions occur during this product demonstration.
            </p>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-md font-medium"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
