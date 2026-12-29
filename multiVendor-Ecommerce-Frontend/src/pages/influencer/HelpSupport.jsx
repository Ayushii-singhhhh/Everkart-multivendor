// src/pages/influencer/HelpSupport.jsx
import React, { useState } from 'react';
import {
  HelpCircle,
  MessageSquare,
  Mail,
  Phone,
  FileQuestion,
  ChevronDown,
  ChevronUp,
  Search,
  Sparkles,
  ExternalLink,
  Send,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';

const FAQS = [
  {
    question: 'How is affiliate commission tracked and attributed?',
    answer: 'Every link you generate via the "Explore Products" or "My Links" section includes your unique creator tracking tag. When a follower clicks your link, a 30-day cookie is placed on their device. Any purchases made by that user within 30 days are automatically credited to your wallet.',
  },
  {
    question: 'What is the minimum withdrawal amount and payout timeline?',
    answer: 'The minimum withdrawal amount is ₹500. Once you request a withdrawal from "My Earnings", our finance team verifies your approved KYC and dispatches payments directly to your bank account via IMPS/NEFT within 24 to 48 banking hours.',
  },
  {
    question: 'How does product sample dispatch work for approved collaborations?',
    answer: 'When a brand/vendor accepts your collaboration proposal, they receive your verified shipping address. The vendor dispatches the sample product within 2-3 business days and attaches courier tracking directly to your Collabs dashboard.',
  },
  {
    question: 'What happens if a customer cancels or returns their order?',
    answer: 'If an order is returned within the 7-day return window, the pending commission for that specific order is reversed. Commissions that have already cleared the 7-day return window become "Available Balance" and cannot be reversed.',
  },
  {
    question: 'Can I promote products on YouTube Shorts and Facebook as well?',
    answer: 'Yes! You can add your affiliate link to Instagram Stories (Link sticker), Instagram Bio, YouTube Video Descriptions, YouTube Community Posts, and Facebook posts. All clicks and sales are consolidated in your dashboard in real-time.',
  },
];

export const HelpSupport = () => {
  const { toast } = useToast();
  const [openFaq, setOpenFaq] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [ticketForm, setTicketForm] = useState({
    subject: '',
    category: 'payout',
    message: '',
  });
  const [isSubmittingTicket, setIsSubmittingTicket] = useState(false);

  const handleTicketSubmit = (e) => {
    e.preventDefault();
    if (!ticketForm.subject || !ticketForm.message) {
      toast.warning('Please enter both subject and message');
      return;
    }
    setIsSubmittingTicket(true);
    setTimeout(() => {
      setIsSubmittingTicket(false);
      setTicketForm({ subject: '', category: 'payout', message: '' });
      toast.success('Support ticket #TKT-8291 created! Our Creator Success team will respond within 2 hours.');
    }, 700);
  };

  const filteredFaqs = FAQS.filter(
    (f) =>
      f.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-4 pb-12 font-sans max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-white rounded-2xl py-3 px-4 sm:px-6 border border-[#ECEEF5] shadow-xs space-y-2.5">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#FA2D48] animate-pulse" />
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#FA2D48]">
              Creator Care & Knowledge Hub
            </span>
          </div>
          <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight mt-0.5 leading-snug">
            Help & Creator Support
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium leading-normal">
            Get instant answers, learn growth tactics in Creator Academy, or chat directly with our Creator Success team.
          </p>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search FAQs, commission policies, sample delivery..."
            className="w-full pl-10 pr-4 py-2 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#FA2D48] focus:bg-white transition-all"
          />
        </div>
      </div>

      {/* 3 Quick Contact Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-[#ECEEF5] shadow-xs space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-[#FFF1F3] text-[#FA2D48] flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900">Live Creator Chat</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Connect with your dedicated Creator Success Manager. Active 9 AM - 9 PM IST.
            </p>
          </div>
          <button
            onClick={() => toast.info('Connecting you to Creator Success chat...')}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-rose-500/25 active:scale-[0.99] transition-all cursor-pointer"
          >
            <span>Start Live Chat</span>
          </button>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-[#ECEEF5] shadow-xs space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-rose-50 text-[#FA2D48] flex items-center justify-center">
              <Phone className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900">WhatsApp VIP Desk</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Urgent issues regarding sample product deliveries or brand approvals.
            </p>
          </div>
          <a
            href="https://wa.me/919876543210"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-rose-500/25 active:scale-[0.99] transition-all cursor-pointer"
          >
            <span>Chat on WhatsApp</span>
          </a>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-[#ECEEF5] shadow-xs space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900">Creator Academy</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Reel creation guides, copywriting templates, and ways to 3x your link CTR.
            </p>
          </div>
          <button
            onClick={() => toast.info('Creator Academy resources are loaded in your dashboard!')}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-50 to-rose-100/70 hover:from-rose-100 hover:to-rose-200/80 text-[#FA2D48] border border-rose-200/80 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs"
          >
            <span>Browse Guides</span>
          </button>
        </div>
      </div>

      {/* Main 2-Col: FAQs (7 cols) + Raise Ticket (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* FAQs */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-7 border border-[#ECEEF5] shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900">Frequently Asked Questions</h3>

          <div className="space-y-3">
            {filteredFaqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div
                  key={index}
                  className="rounded-2xl border border-[#ECEEF5] overflow-hidden transition-all"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? -1 : index)}
                    className="w-full p-4 text-left flex items-center justify-between gap-3 bg-white hover:bg-[#F8F9FD] transition-colors cursor-pointer"
                  >
                    <span className="text-xs font-bold text-slate-900 leading-snug">
                      {faq.question}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#FA2D48] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-1 text-xs text-slate-600 leading-relaxed border-t border-slate-100 bg-[#F8F9FD]">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Raise Ticket Form */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-7 border border-[#ECEEF5] shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Submit a Support Ticket</h3>
            <p className="text-xs text-slate-500">Average response time: 2 hours.</p>
          </div>

          <form onSubmit={handleTicketSubmit} className="space-y-3.5">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Issue Category</label>
              <select
                value={ticketForm.category}
                onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}
                className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
              >
                <option value="payout">Wallet & Payout Withdrawal</option>
                <option value="collab">Brand Collaboration & Sample Delivery</option>
                <option value="tracking">Link Tracking & Missing Sales</option>
                <option value="kyc">PAN & Bank KYC Verification</option>
                <option value="other">General Account Inquiry</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Subject</label>
              <input
                type="text"
                value={ticketForm.subject}
                onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                placeholder="e.g. Withdrawal pending for more than 24 hours"
                className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Detailed Message</label>
              <textarea
                rows="4"
                value={ticketForm.message}
                onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
                placeholder="Describe your issue with order IDs or transaction references if applicable..."
                className="w-full p-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FA2D48]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmittingTicket}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-rose-500/25 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmittingTicket ? (
                <span>Submitting Ticket...</span>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Ticket to Creator Care</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default HelpSupport;

